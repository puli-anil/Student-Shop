import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';
import { formatTimeAgo, formatPrice, formatCampusTag, FALLBACK_LISTING_IMAGE, handleListingImageError } from '../utils/formatters.js';

const e = React.createElement;

export const ListingCard = ({ listing, onSelect, onFavoriteClick }) => {
  const [isFav, setIsFav] = React.useState(store.isFavorite(listing.id));

  React.useEffect(() => {
    return store.subscribe(() => {
      setIsFav(store.isFavorite(listing.id));
    });
  }, [listing.id]);

  const handleHeartClick = (evt) => {
    evt.stopPropagation();
    if (!store.currentUser) {
      if (onFavoriteClick) onFavoriteClick(listing);
      return;
    }
    store.toggleFavorite(listing.id);
  };

  const getKindBadge = () => {
    switch (listing.listing_kind) {
      case 'roommate':
        return e('span', { className: "bg-purple-950/60 border border-purple-500/50 text-purple-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" }, 'Roommate');
      case 'lostfound':
        return listing.extra?.status === 'LOST' 
          ? e('span', { className: "bg-red-950/60 border border-red-500/50 text-red-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" }, 'Lost')
          : e('span', { className: "bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" }, 'Found');
      case 'service':
        return e('span', { className: "bg-blue-950/60 border border-blue-500/50 text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" }, 'Service');
      default:
        return listing.condition ? e('span', { className: "bg-[#0052FF]/20 border border-[#0052FF]/40 text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" }, listing.condition) : null;
    }
  };

  return e('div', {
    onClick: () => onSelect && onSelect(listing),
    className: "bg-[#0C1220] border border-[#1A2640] rounded-2xl overflow-hidden shadow-lg card-cyber hover:border-[#3874FF]/80 cursor-pointer group flex flex-col h-full"
  },
    e('div', { className: "relative aspect-[4/3] bg-[#060911] overflow-hidden" },
      e('img', {
        src: listing.image_url || FALLBACK_LISTING_IMAGE,
        alt: listing.title,
        onError: handleListingImageError,
        className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300",
        loading: "lazy"
      }),
      listing.featured && e('div', { className: "absolute top-2 left-2 bg-[#CCFF00] text-[#060911] text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1 shadow-md" },
        e(Icon, { name: "Sparkles", className: "w-3 h-3 text-[#060911] fill-[#060911]" }),
        'Featured'
      ),
      e('button', {
        onClick: handleHeartClick,
        'aria-label': "Save listing",
        className: `absolute top-2 right-2 p-2 rounded-full backdrop-blur-md transition-all shadow-md active:scale-125 border ${isFav ? 'bg-rose-600 border-rose-500 text-white' : 'bg-[#060911]/80 hover:bg-[#060911] border-[#1A2640] text-stone-300 hover:text-rose-400'}`
      },
        e(Icon, { name: "Heart", className: `w-4 h-4 ${isFav ? 'fill-white' : ''}` })
      )
    ),
    e('div', { className: "p-4 flex flex-col flex-1 justify-between gap-3" },
      e('div', null,
        e('div', { className: "flex items-baseline justify-between gap-1 mb-1.5" },
          e('h4', { className: "font-display font-black text-xl text-[#CCFF00] tracking-tight" },
            formatPrice(listing.price, listing.price_label)
          ),
          getKindBadge()
        ),
        e('h3', { className: "font-sans font-medium text-stone-200 text-sm line-clamp-2 leading-snug group-hover:text-white transition-colors" },
          listing.title
        )
      ),
      e('div', { className: "pt-2.5 border-t border-[#1A2640] flex items-center justify-between text-xs text-stone-400" },
        e('div', { className: "flex items-center gap-1 font-medium text-stone-300 truncate max-w-[65%]" },
          e(Icon, { name: "Building2", className: "w-3.5 h-3.5 text-[#3874FF] shrink-0" }),
          e('span', { className: "truncate" }, `${listing.hostel}, ${formatCampusTag(listing.campus)}`)
        ),
        e('span', { className: "text-[11px] text-stone-500 shrink-0" }, formatTimeAgo(listing.created_at))
      )
    )
  );
};
