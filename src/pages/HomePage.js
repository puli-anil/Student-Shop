import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { CAMPUSES, CATEGORIES } from '../seedData.js';
import { fetchListings } from '../store.js';
import { formatTimeAgo, FALLBACK_LISTING_IMAGE, handleListingImageError } from '../utils/formatters.js';

const e = React.createElement;

export const HomePage = ({
  currentUser,
  inboxData = { unreadCount: 0, items: [] },
  onOpenThread,
  selectedCampus,
  onCampusChange,
  selectedHostel,
  onHostelChange,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onNavigate,
  onSelectListing
}) => {
  const [showAllInbox, setShowAllInbox] = useState(false);
  const [condition, setCondition] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [page, setPage] = useState(1);
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [selectedCampus, selectedHostel, activeCategory, searchQuery, condition, minPrice, maxPrice, sortBy]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchListings({
        page,
        limit: 12,
        campus: selectedCampus,
        hostel: selectedHostel,
        category: activeCategory,
        search: searchQuery,
        condition,
        minPrice: minPrice.trim(),
        maxPrice: maxPrice.trim(),
        sort: sortBy
      });
      setListings(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Unable to load advertisements right now.');
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [page, selectedCampus, selectedHostel, activeCategory, searchQuery, condition, minPrice, maxPrice, sortBy]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const activeCampusObj = CAMPUSES.find(c => c.id === selectedCampus);
  const campusHostels = activeCampusObj ? activeCampusObj.hostels : [...new Set(CAMPUSES.flatMap(c => c.hostels))];
  const activeCategoryObj = CATEGORIES.find(c => c.id === activeCategory);
  const hasFilters = selectedCampus !== 'all' || selectedHostel !== 'all' || activeCategory !== 'all' || Boolean(searchQuery) || condition !== 'all' || Boolean(minPrice) || Boolean(maxPrice);

  const clearAllFilters = () => {
    onCampusChange('all');
    onHostelChange('all');
    onSelectCategory('all');
    onSearchChange('');
    setCondition('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
  };

  const scrollToFeed = () => {
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quickHighlights = [
    {
      id: 'roommates',
      title: 'Roommate Finder',
      subtitle: 'Hostel room swaps & PG flatmates near campus',
      icon: 'Users',
      gradient: 'from-[#121A38] via-[#0D1429] to-[#060911]',
      borderColor: 'border-[#0052FF]/40 hover:border-[#3874FF]',
      badgeColor: 'bg-[#0052FF]/25 border border-[#0052FF] text-blue-300',
      iconColor: 'text-[#3874FF]',
      badge: 'Roommates'
    },
    {
      id: 'lost-found',
      title: 'Lost & Found',
      subtitle: 'ID cards, keys, earbud cases & drafter lids',
      icon: 'Search',
      gradient: 'from-[#1E1428] via-[#120D1A] to-[#060911]',
      borderColor: 'border-purple-600/35 hover:border-[#CCFF00]',
      badgeColor: 'bg-purple-900/30 border border-purple-500/50 text-purple-300',
      iconColor: 'text-purple-400',
      badge: 'Campus Lost/Found'
    },
    {
      id: 'tutoring-services',
      title: 'Peer Services',
      subtitle: 'Maths tutoring, CAD help & mini project guidance',
      icon: 'GraduationCap',
      gradient: 'from-[#0C2024] via-[#09161A] to-[#060911]',
      borderColor: 'border-teal-500/35 hover:border-[#0052FF]',
      badgeColor: 'bg-teal-900/30 border border-teal-500/50 text-teal-300',
      iconColor: 'text-teal-400',
      badge: 'Services & Skills'
    },
    {
      id: 'calci-drafters',
      title: 'Calci & Drafters',
      subtitle: 'Classwiz fx-991EX & Omega mini drafters',
      icon: 'Calculator',
      gradient: 'from-[#1B200A] via-[#111606] to-[#060911]',
      borderColor: 'border-[#CCFF00]/40 hover:border-[#CCFF00]',
      badgeColor: 'bg-[#CCFF00]/20 border border-[#CCFF00]/60 text-[#CCFF00]',
      iconColor: 'text-[#CCFF00]',
      badge: 'Hostel Essentials'
    }
  ];

  const selectClass = 'w-full bg-[#060911] border border-[#1A2640] text-white rounded-xl px-3 py-2 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all cursor-pointer';
  const optionClass = 'bg-[#0C1220] text-white';

  const inboxItems = inboxData?.items || [];
  const unreadTotal = inboxData?.unreadCount || 0;
  const visibleThreads = unreadTotal > 0 && !showAllInbox
    ? inboxItems.filter(t => t.unreadCount > 0).slice(0, 4)
    : inboxItems.slice(0, 4);

  return e('div', { className: 'page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-10 pb-10' },

    // LIVE SELLER / BUYER HOME NOTIFICATION PANEL (Visible when logged in with inquiries/replies)
    currentUser && inboxItems.length > 0 ? e('section', {
      className: `rounded-2xl border p-4 sm:p-5 shadow-xl transition-all ${
        unreadTotal > 0
          ? 'bg-gradient-to-r from-[#0C1428] via-[#0C1220] to-[#121A0A] border-[#CCFF00]/60 glow-cobalt'
          : 'bg-[#0C1220] border-[#1A2640]'
      }`
    },
      e('div', { className: 'flex items-center justify-between gap-3 flex-wrap' },
        e('div', { className: 'flex items-center gap-2.5' },
          e('div', {
            className: `w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              unreadTotal > 0 ? 'bg-[#CCFF00] text-[#060911]' : 'bg-[#0052FF]/20 text-blue-300 border border-[#0052FF]/40'
            }`
          }, e(Icon, { name: 'MessageCircle', className: 'w-5 h-5' })),
          e('div', null,
            e('h2', { className: 'font-display font-bold text-sm sm:text-base text-white flex items-center gap-2' },
              unreadTotal > 0 ? 'New Buyer & Seller Messages' : 'Your Active Private Ad Chats',
              unreadTotal > 0 ? e('span', {
                className: 'px-2 py-0.5 rounded-full bg-[#CCFF00] text-[#060911] text-[10px] font-black uppercase'
              }, `${unreadTotal} NEW`) : null
            ),
            e('p', { className: 'text-xs text-slate-400' },
              unreadTotal > 0
                ? 'Click Reply to answer privately on the posted ad. Chats auto-delete after 24 hours.'
                : `${inboxItems.length} active private ${inboxItems.length === 1 ? 'conversation' : 'conversations'} (auto-deletes after 24h).`
            )
          )
        ),

        e('button', {
          type: 'button',
          onClick: () => setShowAllInbox(v => !v),
          className: 'text-xs font-bold text-[#CCFF00] hover:underline px-2 py-1'
        }, unreadTotal > 0 ? (showAllInbox ? 'Unread Only' : 'Show All Recent') : (showAllInbox ? 'Hide Chats' : 'View Messages'))
      ),

      (unreadTotal > 0 || showAllInbox) ? e('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3 mt-4' },
        visibleThreads.map(thread =>
          e('div', {
            key: `${thread.listingId}_${thread.buyerId}`,
            onClick: () => onOpenThread && onOpenThread(thread),
            role: 'button',
            tabIndex: 0,
            onKeyDown: ev => { if (ev.key === 'Enter' || ev.key === ' ') onOpenThread && onOpenThread(thread); },
            className: `flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:border-[#0052FF] ${
              thread.unreadCount > 0 ? 'bg-[#060911] border-[#CCFF00]/45' : 'bg-[#060911]/80 border-[#1A2640]'
            }`
          },
            e('div', { className: 'flex items-center gap-3 min-w-0 flex-1' },
              e('img', {
                src: thread.listingImage || FALLBACK_LISTING_IMAGE,
                alt: thread.listingTitle,
                onError: handleListingImageError,
                className: 'w-12 h-12 rounded-lg object-cover border border-[#1A2640] shrink-0'
              }),
              e('div', { className: 'min-w-0 flex-1' },
                e('div', { className: 'flex items-center gap-2' },
                  e('span', { className: 'text-xs font-bold text-white truncate' },
                    `${thread.isSeller ? 'Buyer' : 'Seller'}: ${thread.otherName}`
                  ),
                  thread.unreadCount > 0 ? e('span', {
                    className: 'px-1.5 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[9px] font-black shrink-0'
                  }, `${thread.unreadCount} NEW`) : null,
                  e('span', { className: 'text-[10px] text-slate-500 ml-auto shrink-0' }, formatTimeAgo(thread.lastAt))
                ),
                e('div', { className: 'text-[11px] font-semibold text-blue-300 truncate' }, thread.listingTitle),
                e('div', { className: 'text-xs text-slate-300 truncate mt-0.5' }, `"${thread.lastMessage}"`)
              )
            ),

            e('span', {
              className: 'px-3 py-1.5 rounded-lg bg-[#0052FF] text-white text-[11px] font-bold shrink-0'
            }, 'Reply →')
          )
        )
      ) : null
    ) : null,

    // HERO BANNER
    e('section', { className: 'relative rounded-3xl bg-gradient-to-b from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] overflow-hidden p-6 sm:p-11 shadow-2xl text-white' },
      e('div', { className: 'absolute -top-32 -right-32 w-96 h-96 bg-[#0052FF]/25 rounded-full blur-[100px] pointer-events-none animate-float' }),
      e('div', { className: 'absolute -bottom-24 -left-24 w-80 h-80 bg-[#CCFF00]/15 rounded-full blur-[90px] pointer-events-none animate-float-delayed' }),
      e('div', { className: 'absolute top-1/2 left-1/3 w-64 h-64 bg-[#3874FF]/15 rounded-full blur-[80px] pointer-events-none animate-pulse-cobalt' }),

      e('div', { className: 'relative z-10 max-w-3xl space-y-5' },
        e('div', { className: 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0052FF]/20 border border-[#0052FF]/60 text-blue-300 text-xs font-bold tracking-wide' },
          e('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse glow-acid' }),
          e('span', null, `STUDENT SHOP • ${activeCampusObj ? activeCampusObj.name.toUpperCase() : 'CAMPUS MARKETPLACE'}`)
        ),

        e('h1', { className: 'font-display font-black text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.08]' },
          'Student Shop: ',
          e('span', { className: 'gradient-text-animated' }, activeCampusObj ? `${activeCampusObj.shortCode} campus.` : 'your campus marketplace.')
        ),

        e('p', { className: 'text-slate-300 text-sm sm:text-base font-normal max-w-2xl leading-relaxed' },
          'Student Shop is the verified campus marketplace for Day Scholars, Hostellers & PGs. Buy and sell calculators, textbooks, lab coats, bicycles, laptops, and hostel essentials safely on campus.'
        ),

        e('div', { className: 'pt-2 flex flex-wrap items-center gap-3.5' },
          e('button', {
            type: 'button',
            onClick: scrollToFeed,
            className: 'bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-7 py-3.5 rounded-2xl font-black text-xs sm:text-sm shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 flex items-center gap-2 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-wide shimmer-btn'
          },
            e('span', null, 'Explore Campus Marketplace'),
            e(Icon, { name: 'ArrowRight', className: 'w-4 h-4' })
          ),

          e('button', {
            type: 'button',
            onClick: () => onNavigate('post'),
            className: 'bg-[#0C1220] hover:bg-[#111A2E] border border-[#0052FF] hover:border-[#3874FF] text-white px-6 py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-md hover:-translate-y-0.5'
          },
            e(Icon, { name: 'PlusCircle', className: 'w-4 h-4 text-[#CCFF00]' }),
            e('span', null, 'Post Free Ad (Instant OTP)')
          )
        ),

        // Trust Strip
        e('div', { className: 'pt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#1A2640]/80' },
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-[#CCFF00]' }, `${total}+`),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Active Listings')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-blue-400' }, '100%'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Verified Students')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-white' }, '0 min'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Campus Meetup')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-[#CCFF00]' }, '₹0 Fees'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Direct Cash / UPI')
          )
        )
      )
    ),

    // 4 STUDENT LIFE HUB FILTER CARDS
    e('section', { className: 'space-y-4' },
      e('div', { className: 'flex items-center justify-between' },
        e('div', null,
          e('h2', { className: 'font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2' },
            e('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#0052FF] animate-ping' }),
            'Student Life Portals'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-0.5' }, `Quick-filter campus categories across ${activeCampusObj ? activeCampusObj.name : 'all colleges'}`)
        ),
        e('span', { className: 'text-xs font-bold text-[#CCFF00] uppercase tracking-wider hidden sm:inline' }, '4 Active Portals')
      ),

      e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' },
        quickHighlights.map(card =>
          e('div', {
            key: card.id,
            onClick: () => {
              onSelectCategory(card.id);
              scrollToFeed();
            },
            className: `relative bg-gradient-to-br ${card.gradient} border ${card.borderColor} p-5 rounded-2xl cursor-pointer hover:-translate-y-2 hover:shadow-[0_15px_35px_-5px_rgba(0,82,255,0.45)] transition-all duration-300 flex flex-col justify-between h-44 group shadow-lg`
          },
            e('div', { className: 'flex items-start justify-between' },
              e('span', { className: `text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${card.badgeColor}` }, card.badge),
              e('div', { className: `w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center ${card.iconColor} group-hover:scale-110 transition-transform duration-200` },
                e(Icon, { name: card.icon, className: 'w-5 h-5' })
              )
            ),
            e('div', null,
              e('h3', { className: 'font-display font-bold text-lg text-white group-hover:text-[#CCFF00] transition-colors leading-snug' }, card.title),
              e('p', { className: 'text-xs text-slate-300 mt-1 line-clamp-2 leading-relaxed' }, card.subtitle)
            ),
            e('div', { className: 'text-[11px] font-bold text-[#CCFF00] flex items-center gap-1 group-hover:translate-x-1.5 transition-transform duration-200' },
              e('span', null, 'Explore Hub'),
              e('span', null, '→')
            )
          )
        )
      )
    ),

    // EXPLORE CAMPUS CATEGORIES GRID
    e('section', { className: 'bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-4 shadow-xl' },
      e('div', { className: 'flex items-center justify-between' },
        e('div', null,
          e('h2', { className: 'font-display font-black text-xl text-white flex items-center gap-2' },
            e('span', { className: 'w-2 h-2 rounded-full bg-[#CCFF00]' }),
            'Explore Campus Categories'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-0.5' }, 'Curated classifieds for student essentials')
        ),
        e('span', { className: 'text-xs text-blue-400 font-semibold' }, `${CATEGORIES.length} Categories`)
      ),

      e('div', { className: 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3' },
        CATEGORIES.map(cat =>
          e('button', {
            key: cat.id,
            type: 'button',
            onClick: () => {
              onSelectCategory(cat.id);
              scrollToFeed();
            },
            className: `p-3.5 rounded-xl text-center flex flex-col items-center gap-2.5 group transition-all duration-200 hover:-translate-y-1 cursor-pointer shadow-xs border ${
              activeCategory === cat.id
                ? 'bg-[#0052FF]/20 border-[#CCFF00]'
                : 'bg-[#060911] hover:bg-[#0052FF]/10 border-[#1A2640] hover:border-[#CCFF00]'
            }`
          },
            e('div', {
              className: 'w-10 h-10 rounded-xl bg-[#0052FF]/20 border border-[#0052FF]/40 text-[#CCFF00] flex items-center justify-center group-hover:bg-[#0052FF] group-hover:text-white transition-all shadow-inner group-hover:scale-110'
            },
              e(Icon, { name: cat.icon, className: 'w-5 h-5' })
            ),
            e('span', { className: 'text-xs font-semibold text-slate-300 group-hover:text-white transition-colors truncate max-w-full' }, cat.name)
          )
        )
      )
    ),

    // BROWSE CAMPUS LISTINGS WITH PRICE RANGE, CONDITION & LOCATION SIDEBAR
    e('section', { ref: feedRef, className: 'space-y-6 scroll-mt-24' },
      // Browse Top Bar
      e('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0C1220] border border-[#1A2640] p-5 rounded-2xl shadow-xl relative overflow-hidden' },
        e('div', { className: 'absolute -top-12 -right-12 w-36 h-36 bg-[#0052FF]/15 rounded-full blur-2xl pointer-events-none' }),
        e('div', { className: 'relative z-10' },
          e('h2', { className: 'font-display font-black text-2xl text-white flex items-center gap-2' },
            e('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse' }),
            searchQuery
              ? `Search results for "${searchQuery}"`
              : activeCategoryObj
                ? activeCategoryObj.name
                : 'Browse Campus Listings'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-1' },
            'Showing ', e('strong', { className: 'text-[#CCFF00]' }, total), ' active ads in ',
            e('strong', { className: 'text-blue-400' }, activeCampusObj ? activeCampusObj.name : 'All Colleges')
          )
        ),

        e('div', { className: 'flex items-center gap-2 self-end sm:self-auto relative z-10' },
          e('button', {
            type: 'button',
            onClick: () => setShowMobileFilters(v => !v),
            className: 'md:hidden flex items-center gap-1.5 bg-[#060911] border border-[#1A2640] hover:border-[#0052FF] text-white px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer'
          },
            e(Icon, { name: 'SlidersHorizontal', className: 'w-4 h-4 text-[#CCFF00]' }),
            e('span', null, 'Filters')
          ),

          e('div', { className: 'flex items-center gap-1.5 bg-[#060911] border border-[#1A2640] px-3 py-2 rounded-xl text-xs' },
            e('span', { className: 'text-slate-400 font-medium' }, 'Sort:'),
            e('select', {
              value: sortBy,
              onChange: ev => setSortBy(ev.target.value),
              className: 'bg-transparent font-bold text-[#CCFF00] focus:outline-none cursor-pointer'
            },
              e('option', { value: 'newest', className: optionClass }, 'Featured & Newest'),
              e('option', { value: 'price-low', className: optionClass }, 'Price: Low to High'),
              e('option', { value: 'price-high', className: optionClass }, 'Price: High to Low')
            )
          )
        )
      ),

      // 4-Col Split: Filter Sidebar + Listings Grid
      e('div', { className: 'grid grid-cols-1 md:grid-cols-4 gap-6' },
        // Sidebar Filters (Category, College, Campus Spot, Condition, Price Range)
        e('aside', {
          className: `md:block space-y-5 ${showMobileFilters ? 'block' : 'hidden'} bg-[#0C1220] border border-[#1A2640] p-5 rounded-2xl shadow-xl h-fit`
        },
          e('div', { className: 'flex items-center justify-between pb-3 border-b border-[#1A2640]' },
            e('div', { className: 'flex items-center gap-2 font-display font-bold text-base text-white' },
              e(Icon, { name: 'Filter', className: 'w-4 h-4 text-[#3874FF]' }),
              e('span', null, 'Filter Listings')
            ),
            hasFilters ? e('button', {
              type: 'button',
              onClick: clearAllFilters,
              className: 'text-[11px] text-[#CCFF00] hover:underline font-bold cursor-pointer'
            }, 'Reset All') : null
          ),

          e('div', { className: 'space-y-2' },
            e('label', { className: 'block text-xs font-bold text-slate-300 uppercase tracking-wider' }, 'Category'),
            e('select', {
              value: activeCategory,
              onChange: ev => onSelectCategory(ev.target.value),
              className: selectClass
            },
              e('option', { value: 'all', className: optionClass }, 'All Categories'),
              CATEGORIES.map(cat => e('option', { key: cat.id, value: cat.id, className: optionClass }, cat.name))
            )
          ),

          e('div', { className: 'space-y-2' },
            e('label', { className: 'block text-xs font-bold text-slate-300 uppercase tracking-wider' }, 'College'),
            e('select', {
              value: selectedCampus,
              onChange: ev => {
                onCampusChange(ev.target.value);
                onHostelChange('all');
              },
              className: selectClass
            },
              e('option', { value: 'all', className: optionClass }, 'All Colleges'),
              CAMPUSES.map(c => e('option', { key: c.id, value: c.id, className: optionClass }, c.name))
            )
          ),

          e('div', { className: 'space-y-2' },
            e('label', { className: 'block text-xs font-bold text-slate-300 uppercase tracking-wider' }, 'Campus Spot / Location'),
            e('select', {
              value: selectedHostel,
              onChange: ev => onHostelChange(ev.target.value),
              className: selectClass
            },
              e('option', { value: 'all', className: optionClass }, 'All Campus Spots'),
              campusHostels.map(h => e('option', { key: h, value: h, className: optionClass }, h))
            )
          ),

          e('div', { className: 'space-y-2' },
            e('label', { className: 'block text-xs font-bold text-slate-300 uppercase tracking-wider' }, 'Condition'),
            e('select', {
              value: condition,
              onChange: ev => setCondition(ev.target.value),
              className: selectClass
            },
              e('option', { value: 'all', className: optionClass }, 'Any Condition'),
              e('option', { value: 'Brand new', className: optionClass }, 'Brand New'),
              e('option', { value: 'Like new', className: optionClass }, 'Like New'),
              e('option', { value: 'Good', className: optionClass }, 'Good Condition'),
              e('option', { value: 'Fair', className: optionClass }, 'Fair / Usable')
            )
          ),

          // PRICE RANGE CONTROLS
          e('div', { className: 'space-y-2.5' },
            e('label', { className: 'block text-xs font-bold text-slate-300 uppercase tracking-wider' }, 'Price Range (₹)'),
            e('div', { className: 'flex items-center gap-2' },
              e('input', {
                type: 'number',
                min: 0,
                placeholder: 'Min ₹',
                value: minPrice,
                onChange: ev => setMinPrice(ev.target.value),
                className: 'w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-slate-500 rounded-xl px-2.5 py-2 text-xs focus:border-[#3874FF] focus:outline-none'
              }),
              e('span', { className: 'text-slate-500 text-xs' }, '-'),
              e('input', {
                type: 'number',
                min: 0,
                placeholder: 'Max ₹',
                value: maxPrice,
                onChange: ev => setMaxPrice(ev.target.value),
                className: 'w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-slate-500 rounded-xl px-2.5 py-2 text-xs focus:border-[#3874FF] focus:outline-none'
              })
            ),
            // Quick Budget Chips
            e('div', { className: 'grid grid-cols-2 gap-1.5 pt-1' },
              [
                { label: 'Under ₹500', min: '', max: '500' },
                { label: '₹500 – ₹2k', min: '500', max: '2000' },
                { label: '₹2k – ₹10k', min: '2000', max: '10000' },
                { label: '₹10k+', min: '10000', max: '' }
              ].map(preset => {
                const isActive = minPrice === preset.min && maxPrice === preset.max;
                return e('button', {
                  key: preset.label,
                  type: 'button',
                  onClick: () => {
                    if (isActive) {
                      setMinPrice('');
                      setMaxPrice('');
                    } else {
                      setMinPrice(preset.min);
                      setMaxPrice(preset.max);
                    }
                  },
                  className: `px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    isActive
                      ? 'bg-[#CCFF00] text-[#060911] border-[#CCFF00] font-extrabold'
                      : 'bg-[#060911] text-slate-300 border-[#1A2640] hover:border-[#0052FF]'
                  }`
                }, preset.label);
              })
            )
          )
        ),

        // Paginated Listings Area (3 cols)
        e('div', { className: 'md:col-span-3 space-y-5' },
          error ? e('div', { className: 'bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center' },
            e('p', { className: 'text-sm text-red-300 mb-3' }, error),
            e('button', {
              type: 'button',
              onClick: loadListings,
              className: 'px-4 py-2 rounded-xl bg-[#0052FF] text-white text-xs font-bold'
            }, 'Retry')
          ) : null,

          loading ? e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' },
            [1, 2, 3, 4, 5, 6].map(n =>
              e('div', { key: n, className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl h-72 animate-pulse' })
            )
          ) : listings.length === 0 ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center space-y-4 shadow-xl' },
            e('div', { className: 'w-16 h-16 rounded-2xl bg-[#060911] border border-[#1A2640] text-[#3874FF] flex items-center justify-center mx-auto animate-float' },
              e(Icon, { name: 'Search', className: 'w-8 h-8' })
            ),
            e('h3', { className: 'font-display font-bold text-xl text-white' }, 'No matching campus ads'),
            e('p', { className: 'text-xs text-slate-400 max-w-sm mx-auto' },
              hasFilters
                ? 'We could not find listings matching your selected filters or price range.'
                : 'No items are currently listed. Be the first student to post an advertisement!'
            ),
            hasFilters ? e('button', {
              type: 'button',
              onClick: clearAllFilters,
              className: 'bg-[#0052FF] hover:bg-[#2563EB] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-lg shadow-[#0052FF]/30 transition-all shimmer-btn cursor-pointer'
            }, 'Clear All Filters') : e('button', {
              type: 'button',
              onClick: () => onNavigate('post'),
              className: 'inline-flex items-center gap-2 bg-[#CCFF00] text-[#060911] font-extrabold text-sm px-5 py-2.5 rounded-xl shimmer-btn'
            },
              e(Icon, { name: 'PlusCircle', className: 'w-4 h-4' }),
              '+ SELL Item'
            )
          ) : e(React.Fragment, null,
            e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' },
              listings.map(item =>
                e(ListingCard, {
                  key: item.id,
                  listing: item,
                  onClick: () => onSelectListing(item)
                })
              )
            ),

            totalPages > 1 ? e('div', { className: 'mt-6 flex items-center justify-center gap-3' },
              e('button', {
                type: 'button',
                disabled: page <= 1,
                onClick: () => setPage(p => Math.max(1, p - 1)),
                className: 'inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs font-bold text-white hover:border-[#0052FF]'
              },
                e(Icon, { name: 'ChevronLeft', className: 'w-4 h-4' }),
                'Previous'
              ),
              e('span', { className: 'text-xs font-bold text-slate-300' },
                `Page ${page} of ${totalPages}`
              ),
              e('button', {
                type: 'button',
                disabled: page >= totalPages,
                onClick: () => setPage(p => Math.min(totalPages, p + 1)),
                className: 'inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs font-bold text-white hover:border-[#0052FF]'
              },
                'Next',
                e(Icon, { name: 'ChevronRight', className: 'w-4 h-4' })
              )
            ) : null
          )
        )
      )
    )
  );
};
