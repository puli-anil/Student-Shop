import React from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { store } from '../store.js';

const e = React.createElement;

export const FavoritesPage = ({ onNavigate, onSelectListing, onOpenAuthModal }) => {
  const [favIds, setFavIds] = React.useState(store.favorites);

  React.useEffect(() => {
    return store.subscribe(() => {
      setFavIds([...store.favorites]);
    });
  }, []);

  const user = store.currentUser;
  const favListings = store.listings.filter(l => favIds.includes(l.id));

  if (!user) {
    return e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center max-w-lg mx-auto space-y-4 shadow-2xl glow-cobalt my-8 page-enter relative overflow-hidden" },
      e('div', { className: "absolute -top-16 -right-16 w-40 h-40 bg-rose-500/15 rounded-full blur-2xl pointer-events-none animate-float" }),
      e('div', { className: "w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto relative z-10 animate-float" },
        e(Icon, { name: "Heart", className: "w-8 h-8" })
      ),
      e('h2', { className: "font-display font-black text-2xl text-white relative z-10" }, 'Saved Ads (Login Required)'),
      e('p', { className: "text-xs text-stone-400 relative z-10" }, 'Sign in to save listings across sessions and get price drop updates.'),
      e('button', {
        onClick: onOpenAuthModal,
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-6 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-[#CCFF00]/25 shimmer-btn cursor-pointer relative z-10"
      }, 'Sign In Now')
    );
  }

  return e('div', { className: "space-y-6 pb-12 page-enter" },
    e('div', { className: "flex items-center justify-between bg-gradient-to-r from-[#0C1428] via-[#0C1220] to-[#060911] border border-[#1A2640] p-6 rounded-3xl shadow-xl relative overflow-hidden" },
      e('div', { className: "absolute -top-10 -right-10 w-36 h-36 bg-[#0052FF]/20 rounded-full blur-2xl pointer-events-none" }),
      e('div', { className: "relative z-10" },
        e('h1', { className: "font-display font-black text-2xl text-white flex items-center gap-2" },
          e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse" }),
          `Saved Listings (${favListings.length})`
        ),
        e('p', { className: "text-xs text-stone-400 mt-1" }, `Your bookmarked items in `, e('strong', { className: "text-blue-400" }, store.selectedCampus.name))
      ),
      e(Icon, { name: "Heart", className: "w-8 h-8 text-rose-500 fill-rose-500 relative z-10 animate-pulse" })
    ),

    favListings.length === 0 ? e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center space-y-3 shadow-xl" },
      e('div', { className: "w-14 h-14 rounded-2xl bg-[#060911] border border-[#1A2640] text-rose-400 flex items-center justify-center mx-auto animate-float" },
        e(Icon, { name: "Heart", className: "w-7 h-7" })
      ),
      e('h3', { className: "font-bold text-white" }, 'No saved ads yet'),
      e('p', { className: "text-xs text-stone-400" }, 'Tap the heart icon on any listing to save it for later!'),
      e('button', {
        onClick: () => onNavigate('browse'),
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-6 py-2.5 rounded-xl text-xs font-black shadow-lg shadow-[#CCFF00]/25 shimmer-btn cursor-pointer"
      }, 'Explore Listings')
    ) : e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" },
      favListings.map(listing => 
        e(ListingCard, {
          key: listing.id,
          listing,
          onSelect: onSelectListing,
          onFavoriteClick: onOpenAuthModal
        })
      )
    )
  );
};
