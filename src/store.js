import { CAMPUSES, SEED_LISTINGS, INITIAL_USERS } from './seedData.js';
import { supabase } from './supabase.js';

const STORAGE_KEYS = {
  CAMPUS: 'campusflow_campus',
  HOSTEL: 'campusflow_hostel',
  USER: 'campusflow_user',
  LISTINGS: 'campusflow_listings',
  FAVORITES: 'campusflow_favorites',
  PINGS: 'campusflow_pings',
  REGISTERED_USERS: 'registered_users'
};

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';
const DEFAULT_LISTING_IMG = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80';

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Local storage write notice for ${key}:`, err.message);
  }
}

async function hashPassword(password) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
      return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  return password;
}

function getTimestampScore(item) {
  if (!item || !item.created_at) return 0;
  // Seed items use human strings ("2 hours ago"); real posted ads use ISO strings
  if (typeof item.created_at === 'string' && !/^\d{4}-\d{2}-\d{2}/.test(item.created_at)) {
    return 0;
  }
  const parsed = Date.parse(item.created_at);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function toDbListingPayload(item) {
  return {
    id: item.id,
    user_id: item.user_id,
    title: item.title,
    description: item.description,
    price: Number(item.price) || 0,
    price_label: item.price_label,
    category: item.category,
    condition: item.condition || 'Good',
    campus: item.campus,
    hostel: item.hostel,
    city: item.city,
    image_url: item.image_url,
    featured: Boolean(item.featured),
    listing_kind: item.listing_kind || 'marketplace',
    extra: item.extra || {},
    seller_label: item.seller_label,
    verified: Boolean(item.verified),
    created_at: item.created_at
  };
}

export class CampusStore {
  constructor() {
    this.listeners = new Set();
    this.cloudStatus = 'checking'; // 'checking' | 'connected' | 'offline'
    this.cloudError = '';
    this._lastSyncAt = 0;

    // Load persisted campus or default to R.V.R. & J.C. College of Engineering (#1 campus)
    const savedCampusId = localStorage.getItem(STORAGE_KEYS.CAMPUS);
    const defaultCampus = CAMPUSES.find(c => c.id === 'rvr-jc') || CAMPUSES[0];
    this.selectedCampus = (savedCampusId && CAMPUSES.find(c => c.id === savedCampusId)) || defaultCampus;
    localStorage.setItem(STORAGE_KEYS.CAMPUS, this.selectedCampus.id);

    this.selectedHostel = localStorage.getItem(STORAGE_KEYS.HOSTEL) || 'All Hostels';

    this.currentUser = safeReadJson(STORAGE_KEYS.USER, null);
    if (this.currentUser && this.currentUser.email) {
      this.currentUser.name = this.currentUser.email;
    }

    let parsedListings = safeReadJson(STORAGE_KEYS.LISTINGS, []);
    if (!Array.isArray(parsedListings) || parsedListings.length === 0) {
      parsedListings = [...SEED_LISTINGS];
    } else {
      const existingIds = new Set(parsedListings.map(l => l.id));
      SEED_LISTINGS.forEach(item => {
        if (!existingIds.has(item.id)) {
          parsedListings.push(item);
        }
      });
    }

    this.listings = parsedListings;
    safeWriteJson(STORAGE_KEYS.LISTINGS, this.listings);

    this.favorites = safeReadJson(STORAGE_KEYS.FAVORITES, []);
    this.pings = safeReadJson(STORAGE_KEYS.PINGS, []);

    this.syncWithSupabase();

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('focus', () => {
        if (Date.now() - this._lastSyncAt > 15000) {
          this.syncWithSupabase();
        }
      });
    }
  }

  async syncWithSupabase() {
    this._lastSyncAt = Date.now();
    try {
      const { data: dbListings, error } = await supabase
        .from('listings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        this.cloudStatus = 'offline';
        this.cloudError = error.message || 'Cloud database error while loading listings.';
        this.notify();
        return false;
      }

      if (Array.isArray(dbListings)) {
        this.cloudStatus = 'connected';
        this.cloudError = '';

        // Retry uploading any locally created ads not yet present in cloud DB
        const dbIds = new Set(dbListings.map(l => l.id));
        const localUnsyncedAds = this.listings.filter(l => l.id && l.id.startsWith('ad_') && !dbIds.has(l.id));
        if (localUnsyncedAds.length > 0) {
          for (const ad of localUnsyncedAds) {
            try {
              const { error: retryErr } = await supabase.from('listings').insert([toDbListingPayload(ad)]);
              if (!retryErr) {
                delete ad._localOnly;
                delete ad._syncError;
                dbListings.unshift(ad);
                dbIds.add(ad.id);
              }
            } catch (e) {}
          }
        }

        if (dbListings.length > 0) {
          // Keep cloud ads + any remaining unsynced local ads + seed fallback items
          const merged = [...dbListings];
          localUnsyncedAds.forEach(ad => {
            if (!dbIds.has(ad.id)) {
              merged.unshift(ad);
              dbIds.add(ad.id);
            }
          });
          SEED_LISTINGS.forEach(item => {
            if (!dbIds.has(item.id)) {
              merged.push(item);
              dbIds.add(item.id);
            }
          });

          this.listings = merged;
          safeWriteJson(STORAGE_KEYS.LISTINGS, merged);
          this.notify();
        } else {
          const { seedSupabaseData } = await import('./seedDatabase.js');
          await seedSupabaseData();
          const { data: seeded } = await supabase
            .from('listings')
            .select('*')
            .order('created_at', { ascending: false });
          if (seeded && seeded.length > 0) {
            this.listings = seeded;
            safeWriteJson(STORAGE_KEYS.LISTINGS, seeded);
            this.notify();
          }
        }
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Supabase sync notice:', err);
      this.cloudStatus = 'offline';
      this.cloudError = err?.message || 'Cannot reach cloud database (check Supabase project status).';
      this.notify();
      return false;
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn());
  }

  setCampus(campusId) {
    const campus = CAMPUSES.find(c => c.id === campusId);
    if (campus) {
      this.selectedCampus = campus;
      this.selectedHostel = 'All Hostels';
      localStorage.setItem(STORAGE_KEYS.CAMPUS, campusId);
      localStorage.setItem(STORAGE_KEYS.HOSTEL, 'All Hostels');
      this.notify();
      this.syncWithSupabase();
    }
  }

  setHostel(hostelName) {
    this.selectedHostel = hostelName;
    localStorage.setItem(STORAGE_KEYS.HOSTEL, hostelName);
    this.notify();
  }

  async sendEmailOtp(email) {
    try {
      const normalizedEmail = (email || '').toLowerCase().trim();
      const res = await fetch('/api/send-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to send OTP email.' };
      }

      this.pendingOtp = {
        email: normalizedEmail,
        token: data.token,
        expiresAt: data.expiresAt
      };

      return { success: true, simulated: data.simulated };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async verifyEmailOtp(email, otpCode) {
    try {
      const normalizedEmail = (email || '').toLowerCase().trim();
      const payload = {
        email: normalizedEmail,
        otp: (otpCode || '').trim()
      };

      if (this.pendingOtp && this.pendingOtp.email === normalizedEmail) {
        payload.token = this.pendingOtp.token;
        payload.expiresAt = this.pendingOtp.expiresAt;
      }

      const res = await fetch('/api/verify-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Invalid 6-digit OTP code.' };
      }

      this.pendingOtp = null;
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  _saveUserSession(user) {
    const regUsers = safeReadJson(STORAGE_KEYS.REGISTERED_USERS, []);
    const filtered = regUsers.filter(u => u.email !== user.email);
    filtered.push(user);
    safeWriteJson(STORAGE_KEYS.REGISTERED_USERS, filtered);

    this.currentUser = user;
    safeWriteJson(STORAGE_KEYS.USER, user);
    this.notify();
  }

  async signup(name, email, password, collegeName, rollNo) {
    try {
      const normalizedEmail = email.toLowerCase().trim();
      const passHash = await hashPassword(password);

      const user = {
        id: 'usr_' + Date.now(),
        name: normalizedEmail,
        email: normalizedEmail,
        college_name: collegeName || this.selectedCampus.fullName,
        roll_no: rollNo || 'REG-' + Math.floor(100000 + Math.random() * 900000),
        hostel: this.selectedCampus.hostels[0],
        campus: this.selectedCampus.id,
        year: 'Verified Student',
        avatar: DEFAULT_AVATAR,
        verified: true,
        password
      };

      try {
        await supabase.from('profiles').upsert([{
          id: user.id,
          name: user.name,
          email: normalizedEmail,
          college_name: user.college_name,
          roll_no: user.roll_no,
          hostel: user.hostel,
          campus: user.campus,
          year: 'Verified Student',
          avatar: JSON.stringify({ url: user.avatar, pass: passHash }),
          verified: true
        }]);
      } catch (err) {
        console.warn('Supabase cloud profile save notice:', err);
      }

      this._saveUserSession(user);
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async login(email, password) {
    try {
      const normalizedEmail = email.toLowerCase().trim();
      const inputPassHash = await hashPassword(password);

      // 1. Check locally saved users first
      const regUsers = safeReadJson(STORAGE_KEYS.REGISTERED_USERS, []);
      const registeredUser = regUsers.find(u => u.email === normalizedEmail);

      if (registeredUser) {
        if (registeredUser.password && registeredUser.password !== password) {
          return { success: false, error: 'Wrong email or password. Please check your password or reset it.' };
        }
        registeredUser.name = registeredUser.email;
        this.currentUser = registeredUser;
        safeWriteJson(STORAGE_KEYS.USER, registeredUser);
        this.notify();
        return { success: true, user: registeredUser };
      }

      // 2. Check Supabase Cloud Profiles Table for cross-device login
      try {
        const { data: cloudProfiles, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', normalizedEmail);

        if (!error && cloudProfiles && cloudProfiles.length > 0) {
          const p = cloudProfiles[0];
          let passMatch = false;

          try {
            const meta = JSON.parse(p.avatar || '{}');
            if (meta.pass === inputPassHash || meta.pass === password) {
              passMatch = true;
            }
          } catch (e) {}

          if (!passMatch) {
            return { success: false, error: 'Wrong password entered. Please try again.' };
          }

          const restoredUser = {
            id: p.id,
            name: p.email || normalizedEmail,
            email: p.email || normalizedEmail,
            college_name: p.college_name || this.selectedCampus.fullName,
            roll_no: p.roll_no || 'REG-STUDENT',
            hostel: p.hostel || this.selectedCampus.hostels[0],
            campus: p.campus || this.selectedCampus.id,
            year: 'Verified Student',
            avatar: DEFAULT_AVATAR,
            verified: true,
            password
          };

          this._saveUserSession(restoredUser);
          return { success: true, user: restoredUser };
        }
      } catch (err) {
        console.warn('Supabase cloud profile check notice:', err);
      }

      // 3. Check preset demo users
      const demoUser = INITIAL_USERS.find(u => u.email.toLowerCase() === normalizedEmail);
      if (demoUser) {
        if (password !== 'password123') {
          return { success: false, error: 'Wrong email or password. Please try again.' };
        }
        const sessionUser = { ...demoUser, name: demoUser.email };
        this.currentUser = sessionUser;
        safeWriteJson(STORAGE_KEYS.USER, sessionUser);
        this.notify();
        return { success: true, user: sessionUser };
      }

      return {
        success: false,
        error: 'Wrong email or password. Account not found. Please sign up first.'
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async loginWithGoogle(emailInput) {
    try {
      const googleEmail = (emailInput || 'pulianil72@gmail.com').toLowerCase().trim();

      const googleUser = {
        id: 'google_usr_' + Date.now(),
        name: googleEmail,
        email: googleEmail,
        college_name: this.selectedCampus.fullName,
        roll_no: 'REG-GOOGLE-VERIFIED',
        hostel: this.selectedCampus.hostels[0],
        student_type: 'Day Scholar',
        campus: this.selectedCampus.id,
        year: 'Verified Student',
        avatar: DEFAULT_AVATAR,
        verified: true,
        auth_provider: 'google'
      };

      try {
        await supabase.from('profiles').upsert([{
          id: googleUser.id,
          name: googleEmail,
          email: googleEmail,
          college_name: googleUser.college_name,
          roll_no: googleUser.roll_no,
          hostel: googleUser.hostel,
          campus: googleUser.campus,
          year: 'Verified Student',
          avatar: JSON.stringify({ url: googleUser.avatar, auth: 'google' }),
          verified: true
        }]);
      } catch (err) {
        console.warn('Google profile cloud save notice:', err);
      }

      this._saveUserSession(googleUser);
      return { success: true, user: googleUser };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async resetPassword(email, newPassword) {
    try {
      const normalizedEmail = email.toLowerCase().trim();
      const passHash = await hashPassword(newPassword);

      try {
        const { data: cloudProfiles, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', normalizedEmail);

        if (!error && cloudProfiles && cloudProfiles.length > 0) {
          let currentMeta = {};
          try {
            currentMeta = JSON.parse(cloudProfiles[0].avatar || '{}');
          } catch (e) {}

          currentMeta.pass = passHash;
          await supabase
            .from('profiles')
            .update({ avatar: JSON.stringify(currentMeta) })
            .eq('email', normalizedEmail);
        } else {
          await supabase.from('profiles').upsert([{
            id: 'usr_' + Date.now(),
            name: normalizedEmail,
            email: normalizedEmail,
            college_name: this.selectedCampus.fullName,
            roll_no: 'REG-VERIFIED',
            hostel: this.selectedCampus.hostels[0],
            campus: this.selectedCampus.id,
            year: 'Verified Student',
            avatar: JSON.stringify({ url: DEFAULT_AVATAR, pass: passHash }),
            verified: true
          }]);
        }
      } catch (err) {
        console.warn('Supabase password reset profile update notice:', err);
      }

      const regUsers = safeReadJson(STORAGE_KEYS.REGISTERED_USERS, []);
      const existing = regUsers.find(u => u.email === normalizedEmail);
      if (existing) {
        existing.password = newPassword;
        existing.name = normalizedEmail;
      } else {
        regUsers.push({
          id: 'usr_' + Date.now(),
          name: normalizedEmail,
          email: normalizedEmail,
          college_name: this.selectedCampus.fullName,
          roll_no: 'REG-VERIFIED',
          hostel: this.selectedCampus.hostels[0],
          campus: this.selectedCampus.id,
          year: 'Verified Student',
          avatar: DEFAULT_AVATAR,
          verified: true,
          password: newPassword
        });
      }
      safeWriteJson(STORAGE_KEYS.REGISTERED_USERS, regUsers);

      if (this.currentUser && this.currentUser.email === normalizedEmail) {
        this.currentUser.password = newPassword;
        this.currentUser.name = normalizedEmail;
        safeWriteJson(STORAGE_KEYS.USER, this.currentUser);
      }

      this.notify();
      return { success: true, message: 'Password updated successfully in database!' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async logout() {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Signout notice:', e);
    }
    this.currentUser = null;
    localStorage.removeItem(STORAGE_KEYS.USER);
    this.notify();
  }

  toggleFavorite(listingId) {
    if (!this.currentUser) return false;
    const index = this.favorites.indexOf(listingId);
    if (index >= 0) {
      this.favorites.splice(index, 1);
    } else {
      this.favorites.push(listingId);
    }
    safeWriteJson(STORAGE_KEYS.FAVORITES, this.favorites);
    this.notify();
    return true;
  }

  isFavorite(listingId) {
    return this.favorites.includes(listingId);
  }

  async sendPing(listingId, note) {
    if (!this.currentUser) return null;
    const ping = {
      id: 'png_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      listing_id: listingId,
      from_user_name: this.currentUser.email || this.currentUser.name,
      from_hostel: this.currentUser.hostel || 'Hostel',
      note,
      created_at: new Date().toISOString()
    };

    this.pings.push(ping);
    safeWriteJson(STORAGE_KEYS.PINGS, this.pings);

    try {
      await supabase.from('pings').insert([{
        listing_id: ping.listing_id,
        from_user_name: ping.from_user_name,
        from_hostel: ping.from_hostel,
        note: ping.note,
        created_at: ping.created_at
      }]);
    } catch (e) {
      console.warn('Ping save warning:', e);
    }

    this.notify();
    return ping;
  }

  async addListing(newListingData) {
    if (!this.currentUser) return null;

    const targetCampusId = newListingData.campus || this.selectedCampus.id;
    const targetCampus = CAMPUSES.find(c => c.id === targetCampusId);
    const targetCity = targetCampusId === 'all-campuses'
      ? 'All Campuses'
      : (targetCampus?.city || this.selectedCampus.city);
    const targetCollegeLabel = targetCampusId === 'all-campuses'
      ? 'All Campuses'
      : (this.currentUser.college_name || targetCampus?.name || this.selectedCampus.name);

    const uniqueId = 'ad_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    const newListing = {
      id: uniqueId,
      user_id: this.currentUser.id,
      title: newListingData.title,
      description: newListingData.description,
      price: Number(newListingData.price) || 0,
      price_label: newListingData.price_label || (Number(newListingData.price) > 0 ? `₹ ${newListingData.price}` : 'Free'),
      category: newListingData.category,
      condition: newListingData.condition || 'Good',
      campus: targetCampusId,
      hostel: newListingData.hostel || targetCampus?.hostels?.[0] || this.selectedCampus.hostels[0],
      city: targetCity,
      image_url: newListingData.image_url || DEFAULT_LISTING_IMG,
      featured: Boolean(newListingData.featured),
      listing_kind: newListingData.listing_kind || 'marketplace',
      extra: newListingData.extra || {},
      seller_label: `${this.currentUser.email || this.currentUser.name} (Verified Student • ${targetCollegeLabel})`,
      verified: this.currentUser.verified || false,
      created_at: new Date().toISOString()
    };

    if (targetCampus && targetCampus.id !== this.selectedCampus.id) {
      this.selectedCampus = targetCampus;
      localStorage.setItem(STORAGE_KEYS.CAMPUS, targetCampus.id);
    }

    let syncError = '';
    try {
      const { error } = await supabase.from('listings').insert([toDbListingPayload(newListing)]);
      if (error) {
        syncError = error.message || 'Database rejected listing insert.';
        console.error('Supabase listing insert error:', error);
      } else {
        this.cloudStatus = 'connected';
        this.cloudError = '';
      }
    } catch (err) {
      syncError = err?.message || 'Could not connect to cloud database.';
      console.error('Supabase post error:', err);
    }

    if (syncError) {
      newListing._localOnly = true;
      newListing._syncError = syncError;
      this.cloudStatus = 'offline';
      this.cloudError = syncError;
    }

    this.listings.unshift(newListing);
    safeWriteJson(STORAGE_KEYS.LISTINGS, this.listings);
    this.notify();

    return newListing;
  }

  async deleteListing(listingId) {
    if (!this.currentUser) return false;
    this.listings = this.listings.filter(l => l.id !== listingId);
    safeWriteJson(STORAGE_KEYS.LISTINGS, this.listings);
    this.notify();

    try {
      await supabase.from('listings').delete().eq('id', listingId);
    } catch (e) {
      console.warn('Delete error:', e);
    }
    return true;
  }

  getListingsForCampus(filters = {}) {
    let result = this.listings.filter(l => l.campus === this.selectedCampus.id || l.campus === 'all-campuses');

    if (result.length === 0) {
      result = SEED_LISTINGS.filter(l => l.campus === this.selectedCampus.id);
    }

    if (filters.featuredOnly) {
      result = result.filter(l => l.featured);
    }

    if (this.selectedHostel && this.selectedHostel !== 'All Hostels') {
      result = result.filter(l => l.hostel === this.selectedHostel);
    }

    if (filters.category && filters.category !== 'all') {
      result = result.filter(l => l.category === filters.category);
    }

    if (filters.kind && filters.kind !== 'all') {
      result = result.filter(l => l.listing_kind === filters.kind);
    }

    if (filters.condition && filters.condition !== 'all') {
      result = result.filter(l => l.condition === filters.condition);
    }

    if (filters.hostel && filters.hostel !== 'all') {
      result = result.filter(l => l.hostel === filters.hostel);
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      result = result.filter(l => Number(l.price) >= Number(filters.minPrice));
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      result = result.filter(l => Number(l.price) <= Number(filters.maxPrice));
    }

    if (filters.query) {
      const q = filters.query.toLowerCase();
      result = result.filter(l =>
        (l.title || '').toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q) ||
        (l.category || '').toLowerCase().includes(q) ||
        (l.hostel || '').toLowerCase().includes(q)
      );
    }

    if (filters.sort === 'price-low') {
      result.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (filters.sort === 'price-high') {
      result.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    } else if (filters.sort === 'fresh') {
      // Strictly newest ads first (real posted ads appear #1 ahead of seed ads)
      result.sort((a, b) => getTimestampScore(b) - getTimestampScore(a));
    } else {
      // Default ('newest'): real posted ads first, then featured items, preserving recent order
      result.sort((a, b) => {
        const diff = getTimestampScore(b) - getTimestampScore(a);
        if (diff !== 0) return diff;
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      });
    }

    return result;
  }
}

export const store = new CampusStore();
