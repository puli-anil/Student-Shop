import React from 'react';
import { Icon } from './Icons.js';
import {
  formatPrice,
  formatTimeAgo,
  formatCampusTag,
  FALLBACK_LISTING_IMAGE,
  handleListingImageError
} from '../utils/formatters.js';

const e = React.createElement;

export const ListingCard = ({ listing, onClick, showStatusBadge = false }) => {
  const statusColors = {
    active: 'bg-emerald-500/90 text-white',
    sold: 'bg-amber-500/95 text-[#060911]',
    hidden: 'bg-slate-600/90 text-white'
  };

  return e('div', {
    onClick: () => onClick(listing),
    role: 'button',
    tabIndex: 0,
    onKeyDown: ev => {
      if (ev.key === 'Enter' || ev.key === ' ') onClick(listing);
    },
    className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl overflow-hidden shadow-lg card-cyber hover:border-[#3874FF]/80 cursor-pointer group flex flex-col h-full'
  },
    e('div', { className: 'relative aspect-[4/3] bg-[#060911] overflow-hidden' },
      e('img', {
        src: listing.image_url || FALLBACK_LISTING_IMAGE,
        alt: listing.title,
        loading: 'lazy',
        onError: handleListingImageError,
        className: 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
      }),
      e('span', {
        className: 'absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#060911]/85 border border-[#1A2640] text-[10px] font-bold text-[#CCFF00] backdrop-blur-md'
      }, formatCampusTag(listing.campus)),
      showStatusBadge || listing.status !== 'active'
        ? e('span', {
            className: `absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${statusColors[listing.status] || statusColors.active}`
          }, listing.status)
        : null
    ),

    e('div', { className: 'p-4 flex flex-col flex-1 justify-between gap-3' },
      e('div', null,
        e('div', { className: 'flex items-baseline justify-between gap-2 mb-1.5' },
          e('h4', { className: 'font-display font-black text-xl text-[#CCFF00] tracking-tight' },
            formatPrice(listing.price)
          ),
          listing.condition
            ? e('span', {
                className: 'bg-[#0052FF]/20 border border-[#0052FF]/40 text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0'
              }, listing.condition)
            : null
        ),
        e('h3', { className: 'font-sans font-medium text-slate-200 text-sm line-clamp-2 leading-snug group-hover:text-white transition-colors' },
          listing.title
        )
      ),

      e('div', { className: 'pt-2.5 border-t border-[#1A2640] flex items-center justify-between text-xs text-slate-400 gap-2' },
        e('div', { className: 'flex items-center gap-1 font-medium text-slate-300 truncate max-w-[68%]' },
          e(Icon, { name: 'Building2', className: 'w-3.5 h-3.5 text-[#3874FF] shrink-0' }),
          e('span', { className: 'truncate' }, `${listing.hostel || 'Campus'}, ${formatCampusTag(listing.campus)}`)
        ),
        e('span', { className: 'text-[11px] text-slate-500 shrink-0' }, formatTimeAgo(listing.created_at))
      )
    )
  );
};
