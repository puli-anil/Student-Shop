import React from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { store } from '../store.js';

const e = React.createElement;

export const HubPage = ({ hubType, onNavigate, onSelectListing, onOpenAuthModal }) => {
  const [, setStoreTick] = React.useState(0);
  React.useEffect(() => {
    return store.subscribe(() => setStoreTick(t => t + 1));
  }, []);

  const campus = store.selectedCampus;
  
  const hubConfigs = {
    roommates: {
      title: 'Roommate & Flatmate Finder',
      subtitle: 'Hostel room swaps, PG flatmates & occupancy replacements on campus',
      kind: 'roommate',
      icon: 'Users',
      heroBadge: 'Roommates Hub',
      postCTA: 'Post Roommate Ad'
    },
    'lost-found': {
      title: 'Campus Lost & Found',
      subtitle: 'Report lost student ID cards, keys, earbud cases, drafter lids & found items',
      kind: 'lostfound',
      icon: 'Search',
      heroBadge: 'Lost & Found Hub',
      postCTA: 'Report Item'
    },
    services: {
      title: 'Peer Tutoring & Student Services',
      subtitle: 'Maths backlog crash courses, SolidWorks CAD modeling, Python mini projects & report help',
      kind: 'service',
      icon: 'GraduationCap',
      heroBadge: 'Services Hub',
      postCTA: 'Offer Service'
    }
  };

  const config = hubConfigs[hubType] || hubConfigs['roommates'];
  const listings = store.getListingsForCampus({ kind: config.kind });

  return e('div', { className: "space-y-8 pb-12 page-enter" },
    
    /* Hero Banner */
    e('div', { className: "bg-gradient-to-br from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] text-white p-6 sm:p-10 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6" },
      e('div', { className: "absolute -top-24 -right-24 w-72 h-72 bg-[#0052FF]/25 rounded-full blur-3xl pointer-events-none animate-float" }),
      e('div', { className: "absolute -bottom-24 -left-24 w-64 h-64 bg-[#CCFF00]/15 rounded-full blur-3xl pointer-events-none animate-float-delayed" }),

      e('div', { className: "space-y-3 max-w-xl relative z-10" },
        e('div', { className: "inline-flex items-center gap-2 bg-[#0052FF]/20 border border-[#0052FF]/60 text-blue-300 text-xs px-3.5 py-1.5 rounded-full font-bold tracking-wide" },
          e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse" }),
          e(Icon, { name: config.icon, className: "w-3.5 h-3.5 text-[#CCFF00]" }),
          e('span', null, `${config.heroBadge} • ${campus.name}`)
        ),

        e('h1', { className: "font-display font-black text-3xl sm:text-4xl leading-tight gradient-text-animated" }, config.title),
        e('p', { className: "text-stone-300 text-xs sm:text-sm leading-relaxed" }, config.subtitle)
      ),

      e('button', {
        onClick: () => {
          if (!store.currentUser) onOpenAuthModal();
          else onNavigate('post');
        },
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-6 py-3.5 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 shrink-0 transition-all transform hover:-translate-y-0.5 active:scale-95 shimmer-btn relative z-10 cursor-pointer"
      },
        e(Icon, { name: "PlusCircle", className: "w-4 h-4 stroke-[2.5]" }),
        e('span', null, config.postCTA)
      )
    ),

    /* Listings Section */
    e('div', { className: "space-y-4" },
      e('div', { className: "flex items-center justify-between" },
        e('h2', { className: "font-display font-black text-xl text-white flex items-center gap-2" },
          e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#0052FF]" }),
          `Active ${config.heroBadge} List (${listings.length})`
        ),
        e('span', { className: "text-xs text-[#CCFF00] font-semibold" }, `Filtered by ${campus.name}`)
      ),

      listings.length === 0 ? e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center space-y-3 shadow-xl" },
        e('div', { className: "w-14 h-14 rounded-2xl bg-[#060911] border border-[#1A2640] text-[#3874FF] flex items-center justify-center mx-auto animate-float" },
          e(Icon, { name: config.icon, className: "w-7 h-7" })
        ),
        e('h3', { className: "font-bold text-white" }, `No active ${config.title.toLowerCase()} listings`),
        e('p', { className: "text-xs text-stone-400" }, `Be the first student to post in this hub for ${campus.name}!`)
      ) : e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" },
        listings.map(listing => 
          e(ListingCard, {
            key: listing.id,
            listing,
            onSelect: onSelectListing,
            onFavoriteClick: onOpenAuthModal
          })
        )
      )
    )
  );
};
