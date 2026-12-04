import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { CategoryStrip } from './components/CategoryStrip.js';
import { Footer } from './components/Footer.js';
import { MobileNav } from './components/MobileNav.js';
import { AuthModal } from './components/AuthModal.js';

import { HomePage } from './pages/HomePage.js';
import { ListingDetailPage } from './pages/ListingDetailPage.js';
import { PostAdPage } from './pages/PostAdPage.js';
import { MyAdsPage } from './pages/MyAdsPage.js';
import { AdminDashboardPage } from './pages/AdminDashboardPage.js';

import { fetchCurrentUser, logoutUser } from './store.js';

const e = React.createElement;

export const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [route, setRoute] = useState('home'); // 'home' | 'detail' | 'post' | 'my-ads' | 'admin'
  const [returnRoute, setReturnRoute] = useState('home');
  const [selectedCampus, setSelectedCampus] = useState('all');
  const [selectedHostel, setSelectedHostel] = useState('all');
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedListing, setSelectedListing] = useState(null);
  const [editingListing, setEditingListing] = useState(null);
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

  useEffect(() => {
    let mounted = true;
    fetchCurrentUser()
      .then(user => {
        if (!mounted) return;
        setCurrentUser(user);
        if (user?.role === 'SUPER_ADMIN' && window.location.pathname === '/admin') {
          setRoute('admin');
        }
      })
      .finally(() => {
        if (mounted) setAuthReady(true);
      });
    return () => { mounted = false; };
  }, []);

  const navigate = target => {
    // Strictly guard protected routes
    if (target === 'admin') {
      if (currentUser?.role !== 'SUPER_ADMIN') {
        setRoute('home');
        if (!currentUser) setAuthModal({ open: true, mode: 'login' });
        return;
      }
    }
    if (target === 'post' || target === 'my-ads') {
      if (!currentUser) {
        setAuthModal({ open: true, mode: 'login' });
        return;
      }
    }
    if (target !== 'post') {
      setEditingListing(null);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuth = (mode = 'login') => {
    setAuthModal({ open: true, mode });
  };

  const handleLoginSuccess = (user, redirectTo) => {
    setCurrentUser(user);
    setAuthModal({ open: false, mode: 'login' });
    // Requirement: Super Admin redirects directly to Admin Dashboard; normal students redirect to Home Page
    if (user?.role === 'SUPER_ADMIN' || redirectTo === 'admin') {
      setRoute('admin');
    } else {
      setRoute('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setEditingListing(null);
    setSelectedListing(null);
    setRoute('home');
  };

  const handleSelectListing = item => {
    setReturnRoute(route === 'admin' || route === 'my-ads' ? route : 'home');
    setSelectedListing(item);
    setRoute('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditListing = item => {
    if (!currentUser) {
      setAuthModal({ open: true, mode: 'login' });
      return;
    }
    setEditingListing(item);
    setRoute('post');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    if (!authReady) {
      return e('div', { className: 'max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-400' }, 'Loading...');
    }

    if (route === 'admin') {
      return e(AdminDashboardPage, {
        currentUser,
        onLogout: handleLogout,
        onSelectListing: handleSelectListing,
        onNavigateHome: () => navigate('home')
      });
    }

    if (route === 'detail' && selectedListing) {
      return e(ListingDetailPage, {
        listingId: selectedListing.id,
        initialListing: selectedListing,
        currentUser,
        onBack: () => navigate(returnRoute || 'home'),
        onEditListing: handleEditListing,
        onOpenAuth: handleOpenAuth
      });
    }

    if (route === 'post') {
      return e(PostAdPage, {
        currentUser,
        editingListing,
        onOpenAuth: handleOpenAuth,
        onSaved: saved => {
          setEditingListing(null);
          setSelectedListing(saved);
          setRoute('detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onCancel: () => navigate('home')
      });
    }

    if (route === 'my-ads') {
      return e(MyAdsPage, {
        currentUser,
        onUserUpdated: setCurrentUser,
        onSelectListing: handleSelectListing,
        onEditListing: handleEditListing,
        onNavigate: navigate
      });
    }

    return e(HomePage, {
      selectedCampus,
      onCampusChange: setSelectedCampus,
      selectedHostel,
      onHostelChange: setSelectedHostel,
      activeCategory,
      onSelectCategory: setActiveCategory,
      searchQuery,
      onSearchChange: setSearchQuery,
      onNavigate: navigate,
      onSelectListing: handleSelectListing
    });
  };

  return e('div', { className: 'min-h-screen flex flex-col bg-[#060911] text-slate-100' },
    e(Header, {
      selectedCampus,
      onCampusChange: setSelectedCampus,
      selectedHostel,
      onHostelChange: setSelectedHostel,
      searchQuery,
      onSearchChange: setSearchQuery,
      onSearchSubmit: () => navigate('home'),
      onNavigate: navigate,
      currentUser,
      onOpenAuth: handleOpenAuth,
      onLogout: handleLogout
    }),

    route === 'home' ? e(CategoryStrip, {
      activeCategory,
      onSelectCategory: cat => {
        setActiveCategory(cat);
        navigate('home');
      }
    }) : null,

    e('main', { className: 'flex-1' }, renderPage()),

    e(Footer, {
      onNavigate: navigate,
      onSelectCategory: cat => {
        setActiveCategory(cat);
        navigate('home');
      },
      currentUser,
      onOpenAuth: handleOpenAuth
    }),

    e(MobileNav, {
      currentRoute: route,
      onNavigate: navigate,
      currentUser,
      onOpenAuth: handleOpenAuth,
      onLogout: handleLogout
    }),

    e(AuthModal, {
      isOpen: authModal.open,
      initialMode: authModal.mode,
      onClose: () => setAuthModal({ open: false, mode: 'login' }),
      onLoginSuccess: handleLoginSuccess
    })
  );
};
