import { supabase } from './supabase.js';
import { CAMPUSES, SEED_LISTINGS } from './seedData.js';

/**
 * Seeds initial campuses and listings into Supabase if tables are empty.
 */
export async function seedSupabaseData() {
  const formattedCampuses = CAMPUSES.map((c, idx) => ({
    id: c.id,
    name: c.name,
    full_name: c.fullName,
    city: c.city,
    hostels: c.hostels,
    is_default: idx === 0
  }));

  const { error: campusErr } = await supabase.from('campuses').upsert(formattedCampuses);
  if (campusErr) console.error('Error seeding campuses:', campusErr);

  const now = new Date().toISOString();
  const formattedListings = SEED_LISTINGS.map(l => ({
    id: l.id,
    title: l.title,
    description: l.description,
    price: l.price,
    price_label: l.price_label,
    category: l.category,
    condition: l.condition,
    hostel: l.hostel,
    campus: l.campus,
    image_url: l.image_url,
    featured: Boolean(l.featured),
    listing_kind: l.listing_kind || 'marketplace',
    extra: l.extra || {},
    seller_label: l.seller_label,
    verified: Boolean(l.verified),
    user_id: l.user_id,
    created_at: now
  }));

  const { error: listingErr } = await supabase.from('listings').upsert(formattedListings);
  if (listingErr) console.error('Error seeding listings:', listingErr);
}
