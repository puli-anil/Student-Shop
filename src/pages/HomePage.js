import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { CAMPUSES, CATEGORIES } from '../seedData.js';
import { fetchListings } from '../store.js';

const e = React.createElement;

export const HomePage = ({
  selectedCampus,
  onCampusChange,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onNavigate,
  onSelectListing
}) => {
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [selectedCampus, activeCategory, searchQuery, sortBy]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchListings({
        page,
        limit: 12,
        campus: selectedCampus,
        category: activeCategory,
        search: searchQuery,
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
  }, [page, selectedCampus, activeCategory, searchQuery, sortBy]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const activeCampusObj = CAMPUSES.find(c => c.id === selectedCampus);
  const activeCategoryObj = CATEGORIES.find(c => c.id === activeCategory);
  const hasFilters = selectedCampus !== 'all' || activeCategory !== 'all' || Boolean(searchQuery);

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
      title: 'Student Services',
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

  const scrollToFeed = () => {
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return e('div', { className: 'page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-10 pb-8' },

    // STYLISH HERO BANNER: MIDNIGHT BLACK + ELECTRIC COBALT + ACID LIME
    e('section', { className: 'relative rounded-3xl bg-gradient-to-b from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] overflow-hidden p-6 sm:p-11 shadow-2xl text-white' },
      e('div', { className: 'absolute -top-32 -right-32 w-96 h-96 bg-[#0052FF]/25 rounded-full blur-[100px] pointer-events-none animate-float' }),
      e('div', { className: 'absolute -bottom-24 -left-24 w-80 h-80 bg-[#CCFF00]/15 rounded-full blur-[90px] pointer-events-none animate-float-delayed' }),
      e('div', { className: 'absolute top-1/2 left-1/3 w-64 h-64 bg-[#3874FF]/15 rounded-full blur-[80px] pointer-events-none animate-pulse-cobalt' }),

      e('div', { className: 'relative z-10 max-w-3xl space-y-5' },
        e('div', { className: 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0052FF]/20 border border-[#0052FF]/60 text-blue-300 text-xs font-bold tracking-wide' },
          e('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse glow-acid' }),
          e('span', null, `OFFICIAL CAMPUS VELOCITY • ${activeCampusObj ? activeCampusObj.name.toUpperCase() : 'ALL CAMPUSES'}`)
        ),

        e('h1', { className: 'font-display font-black text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.08]' },
          'Buy, sell & trade across ',
          e('span', { className: 'gradient-text-animated' }, activeCampusObj ? `${activeCampusObj.shortCode} campus.` : 'your campus.')
        ),

        e('p', { className: 'text-slate-300 text-sm sm:text-base font-normal max-w-2xl leading-relaxed' },
          'Verified hyperlocal student marketplace for Day Scholars, Hostellers & PGs. Trade calculators, textbooks, lab coats, bicycles, laptops, and hostel essentials directly.'
        ),

        e('div', { className: 'pt-2 flex flex-wrap items-center gap-3.5' },
          e('button', {
            type: 'button',
            onClick: scrollToFeed,
            className: 'bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-7 py-3.5 rounded-2xl font-black text-xs sm:text-sm shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 flex items-center gap-2 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-wide shimmer-btn'
          },
            e('span', null, 'Explore Campus Ads'),
            e(Icon, { name: 'ArrowRight', className: 'w-4 h-4' })
          ),

          e('button', {
            type: 'button',
            onClick: () => onNavigate('post'),
            className: 'bg-[#0C1220] hover:bg-[#111A2E] border border-[#0052FF] hover:border-[#3874FF] text-white px-6 py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-md hover:-translate-y-0.5'
          },
            e(Icon, { name: 'PlusCircle', className: 'w-4 h-4 text-[#CCFF00]' }),
            e('span', null, 'Post Free Ad')
          )
        ),

        // Mobile campus selector inside hero
        e('div', { className: 'sm:hidden flex items-center bg-[#060911]/85 border border-[#1A2640] rounded-xl px-3 py-2.5' },
          e(Icon, { name: 'MapPin', className: 'w-4 h-4 text-[#CCFF00] mr-2' }),
          e('select', {
            value: selectedCampus,
            onChange: ev => onCampusChange(ev.target.value),
            className: 'w-full bg-transparent text-sm text-white outline-none'
          },
            e('option', { value: 'all', className: 'bg-[#0C1220]' }, 'All Colleges'),
            CAMPUSES.map(c => e('option', { key: c.id, value: c.id, className: 'bg-[#0C1220]' }, c.name))
          )
        ),

        // Live Trust Strip
        e('div', { className: 'pt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#1A2640]/80' },
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-[#CCFF00]' }, `${total}`),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Live Listings')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-blue-400' }, '100%'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'OTP Verified')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-white' }, 'On-Campus'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Safe Meetup')
          ),
          e('div', { className: 'bg-[#060911]/70 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors' },
            e('div', { className: 'text-xl font-display font-black text-[#CCFF00]' }, '₹0 Fees'),
            e('div', { className: 'text-[11px] text-slate-400 uppercase font-semibold' }, 'Direct Cash / UPI')
          )
        )
      )
    ),

    // 4 QUICK CATEGORY HIGHLIGHTS (Filter directly into Live Ads Grid)
    e('section', { className: 'space-y-4' },
      e('div', { className: 'flex items-center justify-between' },
        e('div', null,
          e('h2', { className: 'font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2' },
            e('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#0052FF] animate-ping' }),
            'Quick Campus Filters'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-0.5' }, 'Tap a card to filter matching advertisements instantly')
        )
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
              e('span', null, 'Filter Ads'),
              e('span', null, '→')
            )
          )
        )
      )
    ),

    // LIVE PAGINATED MARKETPLACE FEED
    e('section', { ref: feedRef, className: 'scroll-mt-24' },
      e('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5' },
        e('div', { className: 'flex items-center gap-2.5 flex-wrap' },
          e('h2', { className: 'font-display text-xl sm:text-2xl font-black text-white' },
            activeCategoryObj ? activeCategoryObj.name : 'Latest Advertisements'
          ),
          e('span', { className: 'text-xs font-bold px-3 py-0.5 rounded-full bg-[#0052FF]/20 border border-[#0052FF]/50 text-blue-300' },
            `${total} ${total === 1 ? 'ad' : 'ads'}`
          ),
          hasFilters ? e('button', {
            type: 'button',
            onClick: () => {
              onCampusChange('all');
              onSelectCategory('all');
              onSearchChange('');
            },
            className: 'text-xs font-bold text-[#CCFF00] hover:underline ml-1'
          }, 'Reset filters ×') : null
        ),

        e('div', { className: 'flex items-center gap-2' },
          e('label', { className: 'text-xs text-slate-400 font-semibold' }, 'Sort:'),
          e('select', {
            value: sortBy,
            onChange: ev => setSortBy(ev.target.value),
            className: 'bg-[#0C1220] border border-[#1A2640] hover:border-[#0052FF] rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none transition-colors'
          },
            e('option', { value: 'newest' }, 'Newest First'),
            e('option', { value: 'price-low' }, 'Price: Low to High'),
            e('option', { value: 'price-high' }, 'Price: High to Low')
          )
        )
      ),

      error ? e('div', { className: 'bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center mb-6' },
        e('p', { className: 'text-sm text-red-300 mb-3' }, error),
        e('button', {
          type: 'button',
          onClick: loadListings,
          className: 'px-4 py-2 rounded-xl bg-[#0052FF] text-white text-xs font-bold'
        }, 'Retry')
      ) : null,

      loading ? e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5' },
        [1, 2, 3, 4].map(n =>
          e('div', { key: n, className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl h-72 animate-pulse' })
        )
      ) : listings.length === 0 ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-10 text-center' },
        e('div', { className: 'w-12 h-12 rounded-xl bg-[#0052FF]/15 text-blue-400 flex items-center justify-center mx-auto mb-3' },
          e(Icon, { name: 'Tag', className: 'w-6 h-6' })
        ),
        e('h3', { className: 'text-lg font-bold text-white mb-1' }, 'No advertisements found'),
        e('p', { className: 'text-sm text-slate-400 mb-5 max-w-md mx-auto' },
          hasFilters
            ? 'No products matched your current college, category, or search filters.'
            : 'No items are currently listed. Be the first student to post an advertisement!'
        ),
        e('button', {
          type: 'button',
          onClick: () => onNavigate('post'),
          className: 'inline-flex items-center gap-2 bg-[#CCFF00] text-[#060911] font-extrabold text-sm px-5 py-2.5 rounded-xl shimmer-btn'
        },
          e(Icon, { name: 'Plus', className: 'w-4 h-4' }),
          'Post Advertisement'
        )
      ) : e(React.Fragment, null,
        e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5' },
          listings.map(item =>
            e(ListingCard, {
              key: item.id,
              listing: item,
              onClick: () => onSelectListing(item)
            })
          )
        ),

        totalPages > 1 ? e('div', { className: 'mt-8 flex items-center justify-center gap-3' },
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
  );
};
