import React from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { CATEGORIES } from '../seedData.js';
import { store } from '../store.js';

const e = React.createElement;

export const HomePage = ({ onNavigate, onSelectCategory, onSelectListing, onOpenAuthModal }) => {
  const [, setStoreTick] = React.useState(0);

  React.useEffect(() => {
    return store.subscribe(() => {
      setStoreTick(t => t + 1);
    });
  }, []);

  const campus = store.selectedCampus;
  const allCampusListings = store.getListingsForCampus({});
  const featuredListings = store.getListingsForCampus({ featuredOnly: true }).slice(0, 4);
  const freshListings = allCampusListings.slice(0, 8);

  const hubCards = [
    {
      id: 'roommates',
      title: 'Roommate Finder',
      subtitle: 'Hostel room swaps & PG flatmates near campus',
      icon: 'Users',
      gradient: 'from-[#121A38] via-[#0D1429] to-[#060911]',
      borderColor: 'border-[#0052FF]/40 hover:border-[#3874FF]',
      badgeColor: 'bg-[#0052FF]/25 border border-[#0052FF] text-blue-300',
      iconColor: 'text-[#3874FF]',
      badge: 'Roommates',
      route: 'roommates'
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
      badge: 'Campus Lost/Found',
      route: 'lost-found'
    },
    {
      id: 'services',
      title: 'Peer Services',
      subtitle: 'Maths tutoring, CAD help & mini project code',
      icon: 'GraduationCap',
      gradient: 'from-[#0C2024] via-[#09161A] to-[#060911]',
      borderColor: 'border-teal-500/35 hover:border-[#0052FF]',
      badgeColor: 'bg-teal-900/30 border border-teal-500/50 text-teal-300',
      iconColor: 'text-teal-400',
      badge: 'Services & Skills',
      route: 'services'
    },
    {
      id: 'calci-drafters',
      title: 'Calci & Drafters',
      subtitle: 'Classwiz fx-991CW & Omega mini drafters',
      icon: 'Calculator',
      gradient: 'from-[#1B200A] via-[#111606] to-[#060911]',
      borderColor: 'border-[#CCFF00]/40 hover:border-[#CCFF00]',
      badgeColor: 'bg-[#CCFF00]/20 border border-[#CCFF00]/60 text-[#CCFF00]',
      iconColor: 'text-[#CCFF00]',
      badge: 'Hostel Essentials',
      route: 'browse'
    }
  ];

  return e('div', { className: "space-y-10 pb-12" },
    
    /* ============================================================== */
    /* HERO BANNER: MIDNIGHT BLACK + ELECTRIC COBALT + ACID LIME     */
    /* ============================================================== */
    e('section', { className: "relative rounded-3xl bg-gradient-to-b from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] overflow-hidden p-6 sm:p-12 shadow-2xl text-white" },
      // Ambient floating glows
      e('div', { className: "absolute -top-32 -right-32 w-96 h-96 bg-[#0052FF]/25 rounded-full blur-[100px] pointer-events-none animate-float" }),
      e('div', { className: "absolute -bottom-24 -left-24 w-80 h-80 bg-[#CCFF00]/15 rounded-full blur-[90px] pointer-events-none animate-float-delayed" }),
      e('div', { className: "absolute top-1/2 left-1/3 w-64 h-64 bg-[#3874FF]/15 rounded-full blur-[80px] pointer-events-none animate-pulse-cobalt" }),

      e('div', { className: "relative z-10 max-w-3xl space-y-5" },
        
        // Live Campus Status Pill with Pulsing Acid Dot
        e('div', { className: "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0052FF]/20 border border-[#0052FF]/60 text-blue-300 text-xs font-bold tracking-wide" },
          e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse glow-acid" }),
          e('span', null, `OFFICIAL CAMPUS VELOCITY • ${campus.name.toUpperCase()} HUB`)
        ),

        // Bold Animated Headline
        e('h1', { className: "font-display font-black text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.08]" },
          'Buy, sell & trade across ',
          e('span', { className: "gradient-text-animated" }, campus.shortCode),
          ' campus.'
        ),

        // Subtitle
        e('p', { className: "text-stone-300 text-xs sm:text-base font-normal max-w-2xl leading-relaxed" },
          'The verified hyperlocal student marketplace for Day Scholars, Hostellers & PGs. Trade used Classwiz calculators, textbooks, lab coats, cycles, roommate swaps & lost items safely on campus.'
        ),

        // Action Buttons with Shimmer & Spring Elevation
        e('div', { className: "pt-3 flex flex-wrap items-center gap-3.5" },
          e('button', {
            onClick: () => onNavigate('browse'),
            className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-7 py-3.5 rounded-2xl font-black text-xs sm:text-sm shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 flex items-center gap-2 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-wide cursor-pointer shimmer-btn"
          },
            e('span', null, 'Explore Campus Marketplace'),
            e(Icon, { name: "ArrowRight", className: "w-4 h-4 stroke-[3]" })
          ),

          e('button', {
            onClick: () => {
              if (!store.currentUser) onOpenAuthModal();
              else onNavigate('post');
            },
            className: "bg-[#0C1220] hover:bg-[#111A2E] border border-[#0052FF] hover:border-[#3874FF] text-white px-6 py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer shadow-md hover:-translate-y-0.5"
          },
            e(Icon, { name: "PlusCircle", className: "w-4 h-4 text-[#CCFF00] stroke-[2.5]" }),
            e('span', null, 'Post Free Ad (Instant OTP)')
          )
        ),

        // Trust & Micro-Stats Counter Strip
        e('div', { className: "pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#1A2640]/80" },
          e('div', { className: "bg-[#060911]/60 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors" },
            e('div', { className: "text-xl font-display font-black text-[#CCFF00]" }, `${allCampusListings.length}+`),
            e('div', { className: "text-[11px] text-stone-400 uppercase font-semibold" }, 'Active Listings')
          ),
          e('div', { className: "bg-[#060911]/60 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors" },
            e('div', { className: "text-xl font-display font-black text-blue-400" }, '100%'),
            e('div', { className: "text-[11px] text-stone-400 uppercase font-semibold" }, 'Verified Students')
          ),
          e('div', { className: "bg-[#060911]/60 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors" },
            e('div', { className: "text-xl font-display font-black text-white" }, '0 min'),
            e('div', { className: "text-[11px] text-stone-400 uppercase font-semibold" }, 'Campus Meetup')
          ),
          e('div', { className: "bg-[#060911]/60 border border-[#1A2640] rounded-xl p-3 hover:border-[#0052FF] transition-colors" },
            e('div', { className: "text-xl font-display font-black text-[#CCFF00]" }, '₹0 Fees'),
            e('div', { className: "text-[11px] text-stone-400 uppercase font-semibold" }, 'Direct Cash / UPI')
          )
        )

      )
    ),

    /* ============================================================== */
    /* 4 STUDENT LIFE HUBS                                            */
    /* ============================================================== */
    e('section', { className: "space-y-4" },
      e('div', { className: "flex items-center justify-between" },
        e('div', null,
          e('h2', { className: "font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2" },
            e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#0052FF] animate-ping" }),
            'Student Life Hubs'
          ),
          e('p', { className: "text-xs text-stone-400 mt-0.5" }, `Active campus networks across ${campus.name}`)
        ),
        e('span', { className: "text-xs font-bold text-[#CCFF00] uppercase tracking-wider hidden sm:inline" }, '4 Active Portals')
      ),

      e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" },
        hubCards.map(hub => 
          e('div', {
            key: hub.id,
            onClick: () => {
              if (hub.id === 'calci-drafters') onSelectCategory('calci-drafters');
              else onNavigate(hub.route);
            },
            className: `relative bg-gradient-to-br ${hub.gradient} border ${hub.borderColor} p-5 rounded-2xl cursor-pointer hover:-translate-y-2 hover:shadow-[0_15px_35px_-5px_rgba(0,82,255,0.45)] transition-all duration-300 flex flex-col justify-between h-44 group shadow-lg`
          },
            e('div', { className: "flex items-start justify-between" },
              e('span', { className: `text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${hub.badgeColor}` }, hub.badge),
              e('div', { className: `w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center ${hub.iconColor} group-hover:scale-115 transition-transform duration-200` },
                e(Icon, { name: hub.icon, className: "w-5 h-5" })
              )
            ),
            e('div', null,
              e('h3', { className: "font-display font-bold text-lg text-white group-hover:text-[#CCFF00] transition-colors leading-snug" }, hub.title),
              e('p', { className: "text-xs text-stone-300 mt-1 line-clamp-2 leading-relaxed" }, hub.subtitle)
            ),
            e('div', { className: "text-[11px] font-bold text-[#CCFF00] flex items-center gap-1 group-hover:translate-x-1.5 transition-transform duration-200" },
              e('span', null, 'Explore Hub'),
              e('span', null, '→')
            )
          )
        )
      )
    ),

    /* ============================================================== */
    /* FEATURED CAMPUS LISTINGS                                       */
    /* ============================================================== */
    featuredListings.length > 0 && e('section', { className: "space-y-4" },
      e('div', { className: "flex items-center justify-between" },
        e('div', { className: "flex items-center gap-2" },
          e('span', { className: "px-2 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[10px] font-black uppercase tracking-wider" }, 'HOT'),
          e('h2', { className: "font-display font-black text-xl sm:text-2xl text-white" }, 'Featured Campus Drops')
        ),
        e('button', {
          onClick: () => onNavigate('browse'),
          className: "text-xs font-bold text-[#CCFF00] hover:underline flex items-center gap-1"
        }, 'See All Ads →')
      ),

      e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" },
        featuredListings.map(listing => 
          e(ListingCard, {
            key: listing.id,
            listing,
            onSelect: onSelectListing,
            onFavoriteClick: onOpenAuthModal
          })
        )
      )
    ),

    /* ============================================================== */
    /* POPULAR CATEGORIES GRID (MIDNIGHT + COBALT + ACID LIME)        */
    /* ============================================================== */
    e('section', { className: "bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-4 shadow-xl" },
      e('div', { className: "flex items-center justify-between" },
        e('div', null,
          e('h2', { className: "font-display font-black text-xl text-white flex items-center gap-2" },
            e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00]" }),
            'Explore Campus Categories'
          ),
          e('p', { className: "text-xs text-stone-400 mt-0.5" }, 'Curated classifieds for student essentials')
        ),
        e('span', { className: "text-xs text-blue-400 font-semibold" }, `${CATEGORIES.length} Categories`)
      ),

      e('div', { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" },
        CATEGORIES.map(cat => 
          e('button', {
            key: cat.id,
            onClick: () => onSelectCategory(cat.id),
            className: "bg-[#060911] hover:bg-[#0052FF]/10 border border-[#1A2640] hover:border-[#CCFF00] p-3.5 rounded-xl text-center flex flex-col items-center gap-2.5 group transition-all duration-200 hover:-translate-y-1 cursor-pointer shadow-xs"
          },
            e('div', { className: "w-10 h-10 rounded-xl bg-[#0052FF]/20 border border-[#0052FF]/40 text-[#CCFF00] flex items-center justify-center group-hover:bg-[#0052FF] group-hover:text-white transition-all shadow-inner group-hover:scale-110" },
              e(Icon, { name: cat.icon, className: "w-5 h-5" })
            ),
            e('span', { className: "text-xs font-semibold text-stone-300 group-hover:text-white transition-colors truncate max-w-full" }, cat.name)
          )
        )
      )
    ),

    /* ============================================================== */
    /* FRESH RECOMMENDATIONS GRID                                     */
    /* ============================================================== */
    e('section', { className: "space-y-4" },
      e('div', { className: "flex items-center justify-between" },
        e('div', { className: "flex items-center gap-2" },
          e('span', { className: "px-2 py-0.5 rounded bg-[#0052FF] text-white text-[10px] font-black uppercase tracking-wider" }, 'NEW'),
          e('h2', { className: "font-display font-black text-xl sm:text-2xl text-white" }, 'Fresh Campus Drops')
        ),
        e('span', { className: "text-xs text-stone-400" }, `Posted recently in ${campus.name}`)
      ),

      e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" },
        freshListings.map(listing => 
          e(ListingCard, {
            key: listing.id,
            listing,
            onSelect: onSelectListing,
            onFavoriteClick: onOpenAuthModal
          })
        )
      )
    ),

    /* ============================================================== */
    /* FOOTER (MIDNIGHT BLACK + ELECTRIC COBALT + ACID LIME)          */
    /* ============================================================== */
    e('footer', { className: "bg-gradient-to-t from-[#04060C] to-[#0C1220] border border-[#1A2640] text-stone-300 rounded-3xl p-6 sm:p-8 mt-12 space-y-6 shadow-2xl" },
      e('div', { className: "grid grid-cols-1 md:grid-cols-4 gap-6 text-xs" },
        e('div', { className: "space-y-3" },
          e('div', { className: "flex items-center gap-2" },
            e('div', { className: "w-8 h-8 rounded-xl bg-[#0052FF] flex items-center justify-center text-[#CCFF00] font-display font-black text-lg shadow-md" }, 'SS'),
            e('span', { className: "font-display font-black text-xl text-white" }, 'Student', e('span', { className: "text-[#CCFF00]" }, 'Shop'))
          ),
          e('p', { className: "text-stone-400 text-[11px] leading-relaxed" },
            'Hyperlocal classifieds network for Indian engineering college campuses. Buy, sell, rent, and sort hostel life directly with verified peers.'
          )
        ),
        e('div', null,
          e('h4', { className: "font-bold text-[#CCFF00] uppercase tracking-wider mb-2.5" }, 'Marketplace Drops'),
          e('ul', { className: "space-y-1.5 text-stone-400" },
            e('li', null, e('button', { onClick: () => { onSelectCategory('books-notes'); onNavigate('browse'); }, className: "hover:text-white transition-colors" }, 'Books & Notes')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('calci-drafters'); onNavigate('browse'); }, className: "hover:text-white transition-colors" }, 'Calci & Drafters')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('cycles'); onNavigate('browse'); }, className: "hover:text-white transition-colors" }, 'Cycles & Transport')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('hostel-essentials'); onNavigate('browse'); }, className: "hover:text-white transition-colors" }, 'Hostel Essentials'))
          )
        ),
        e('div', null,
          e('h4', { className: "font-bold text-[#CCFF00] uppercase tracking-wider mb-2.5" }, 'Campus Portals'),
          e('ul', { className: "space-y-1.5 text-stone-400" },
            e('li', null, e('button', { onClick: () => onNavigate('roommates'), className: "hover:text-white transition-colors" }, 'Roommate Finder')),
            e('li', null, e('button', { onClick: () => onNavigate('lost-found'), className: "hover:text-white transition-colors" }, 'Lost & Found')),
            e('li', null, e('button', { onClick: () => onNavigate('services'), className: "hover:text-white transition-colors" }, 'Peer Tutoring & CAD')),
            e('li', null, e('button', { onClick: () => onNavigate('post'), className: "hover:text-white transition-colors" }, 'Post Free Ad (Verified OTP)'))
          )
        ),
        e('div', null,
          e('h4', { className: "font-bold text-blue-400 uppercase tracking-wider mb-2.5" }, 'Verified Campus Hub'),
          e('div', { className: "p-3 rounded-xl bg-[#060911] border border-[#1A2640] space-y-1" },
            e('div', { className: "font-bold text-white text-xs" }, campus.fullName),
            e('div', { className: "text-[10px] text-stone-400" }, `${campus.city} Campus Hub`),
            e('div', { className: "text-[10px] text-[#CCFF00] font-semibold pt-1" }, `● ${allCampusListings.length} Active Listings Synced`)
          ),
          e('div', { className: "text-stone-500 text-[10px] mt-3" },
            '© 2026 Student Shop • Built for Engineering Colleges'
          )
        )
      )
    )

  );
};
