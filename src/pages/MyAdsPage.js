import React from 'react';
import { Icon } from '../components/Icons.js';
import { store } from '../store.js';
import { formatTimeAgo, formatPrice, formatCampusTag, FALLBACK_LISTING_IMAGE, handleListingImageError } from '../utils/formatters.js';

const e = React.createElement;

export const MyAdsPage = ({ onNavigate, onSelectListing, onOpenAuthModal }) => {
  const [listings, setListings] = React.useState([]);
  const [pings, setPings] = React.useState([]);
  const user = store.currentUser;

  React.useEffect(() => {
    const syncMyAds = () => {
      const current = store.currentUser;
      if (current) {
        const userEmail = (current.email || '').toLowerCase();
        setListings(store.listings.filter(l =>
          l.user_id === current.id ||
          (userEmail && (l.seller_label || '').toLowerCase().startsWith(userEmail))
        ));
        setPings([...store.pings]);
      } else {
        setListings([]);
        setPings([]);
      }
    };

    syncMyAds();
    return store.subscribe(syncMyAds);
  }, [user]);

  if (!user) {
    return e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center max-w-lg mx-auto space-y-4 shadow-2xl glow-cobalt my-8 page-enter relative overflow-hidden" },
      e('div', { className: "absolute -top-16 -right-16 w-40 h-40 bg-[#0052FF]/20 rounded-full blur-2xl pointer-events-none animate-float" }),
      e('div', { className: "w-16 h-16 rounded-2xl bg-[#0052FF] border border-[#CCFF00] text-[#CCFF00] flex items-center justify-center mx-auto relative z-10 animate-float" },
        e(Icon, { name: "User", className: "w-8 h-8" })
      ),
      e('h2', { className: "font-display font-black text-2xl text-white relative z-10" }, 'My Ads (Login Required)'),
      e('p', { className: "text-xs text-stone-400 relative z-10" }, 'Sign in to manage your posted ads, view campus pings, or delete sold items.'),
      e('button', {
        onClick: onOpenAuthModal,
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-6 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-[#CCFF00]/25 shimmer-btn cursor-pointer relative z-10"
      }, 'Sign In Now')
    );
  }

  const handleDelete = (listingId, evt) => {
    evt.stopPropagation();
    if (window.confirm('Are you sure you want to delete this listing?')) {
      store.deleteListing(listingId);
    }
  };

  return e('div', { className: "space-y-8 pb-12 page-enter" },
    
    /* Header User Info */
    e('div', { className: "bg-gradient-to-br from-[#0C1428] via-[#080D1A] to-[#060911] border border-[#1A2640] text-white p-6 sm:p-8 rounded-3xl shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden" },
      e('div', { className: "absolute -top-20 -right-20 w-64 h-64 bg-[#0052FF]/25 rounded-full blur-3xl pointer-events-none animate-float" }),
      e('div', { className: "flex items-center gap-4 min-w-0 relative z-10" },
        e('img', { src: user.avatar, alt: user.name || user.email, className: "w-16 h-16 rounded-full object-cover border-2 border-[#CCFF00] shrink-0 shadow-lg" }),
        e('div', { className: "min-w-0" },
          e('div', { className: "flex items-center gap-2" },
            e('h1', { className: "font-display font-black text-xl sm:text-2xl truncate text-white" }, user.name || user.email),
            user.verified && e('span', { className: "bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/40 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shrink-0" },
              e(Icon, { name: "CheckCircle2", className: "w-3 h-3 text-[#CCFF00]" }),
              'Verified'
            )
          ),
          e('p', { className: "text-xs text-stone-300 truncate mt-0.5" }, `${user.college_name || store.selectedCampus.fullName} • ${user.year}`),
          e('p', { className: "text-xs text-blue-400 font-semibold mt-0.5" }, `${user.hostel} Hostel • ${store.selectedCampus.name}`)
        )
      ),

      e('button', {
        onClick: () => onNavigate('post'),
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-5 py-3 rounded-2xl font-black text-xs flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/25 shrink-0 transition-all hover:-translate-y-0.5 shimmer-btn cursor-pointer relative z-10"
      },
        e(Icon, { name: "PlusCircle", className: "w-4 h-4 stroke-[2.5]" }),
        e('span', null, '+ Post New Ad')
      )
    ),

    /* User Ads List */
    e('div', { className: "space-y-4" },
      e('div', { className: "flex items-center justify-between" },
        e('h2', { className: "font-display font-black text-xl text-white flex items-center gap-2" },
          e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#0052FF]" }),
          `My Active Ads (${listings.length})`
        ),
        e('button', {
          type: "button",
          onClick: () => store.syncWithSupabase(),
          className: "text-xs font-bold text-[#CCFF00] hover:underline cursor-pointer"
        }, store.cloudStatus === 'offline' ? '⚠️ Cloud Offline • Retry Sync' : '↻ Sync Cloud')
      ),

      listings.length === 0 ? e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center space-y-3 shadow-xl" },
        e('div', { className: "w-14 h-14 rounded-2xl bg-[#060911] border border-[#1A2640] text-[#3874FF] flex items-center justify-center mx-auto animate-float" },
          e(Icon, { name: "Tag", className: "w-7 h-7" })
        ),
        e('h3', { className: "font-bold text-white" }, "You haven't posted any ads yet"),
        e('p', { className: "text-xs text-stone-400" }, 'Sell your unused books, drafters, kettles, or cycles to campus peers!'),
        e('button', {
          onClick: () => onNavigate('post'),
          className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-6 py-2.5 rounded-xl text-xs font-black shadow-lg shadow-[#CCFF00]/25 shimmer-btn cursor-pointer"
        }, 'Post Your First Free Ad')
      ) : e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" },
        listings.map(listing => 
          e('div', {
            key: listing.id,
            onClick: () => onSelectListing(listing),
            className: "bg-[#0C1220] border border-[#1A2640] hover:border-[#3874FF] rounded-2xl overflow-hidden shadow-lg card-cyber cursor-pointer flex flex-col justify-between group"
          },
            e('div', { className: "relative aspect-[16/10] bg-[#060911] overflow-hidden" },
              e('img', {
                src: listing.image_url || FALLBACK_LISTING_IMAGE,
                alt: listing.title,
                onError: handleListingImageError,
                className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              }),
              listing.featured && e('span', { className: "absolute top-2 left-2 bg-[#CCFF00] text-[#060911] text-[10px] font-black px-2 py-0.5 rounded uppercase shadow" }, 'Featured'),
              listing._localOnly && e('span', { className: "absolute bottom-2 left-2 bg-amber-500 text-stone-950 text-[10px] font-black px-2 py-0.5 rounded uppercase shadow" }, 'Local Only'),
              e('button', {
                onClick: (evt) => handleDelete(listing.id, evt),
                className: "absolute top-2 right-2 p-2 rounded-full bg-[#060911]/80 border border-[#1A2640] hover:bg-rose-600 hover:border-rose-500 text-stone-300 hover:text-white transition-all cursor-pointer",
                title: "Delete Ad"
              }, e(Icon, { name: "Trash2", className: "w-4 h-4" }))
            ),

            e('div', { className: "p-4 space-y-2" },
              e('div', { className: "flex items-baseline justify-between" },
                e('h4', { className: "font-display font-black text-[#CCFF00] text-lg" }, formatPrice(listing.price, listing.price_label)),
                e('span', { className: "text-xs text-stone-400" }, `${listing.views || 1} views`)
              ),
              e('h3', { className: "font-semibold text-stone-200 group-hover:text-white text-xs line-clamp-2 transition-colors" }, listing.title),
              e('div', { className: "pt-2 border-t border-[#1A2640] flex items-center justify-between text-[11px] text-stone-400" },
                e('span', { className: "text-blue-400 font-medium" }, `${listing.hostel} • ${formatCampusTag(listing.campus)}`),
                e('span', { className: "text-stone-500" }, formatTimeAgo(listing.created_at))
              )
            )
          )
        )
      )
    ),

    /* Received Pings */
    e('div', { className: "bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-4 shadow-xl" },
      e('div', { className: "flex items-center gap-2.5" },
        e('div', { className: "w-10 h-10 rounded-xl bg-[#0052FF]/20 border border-[#0052FF]/50 text-[#CCFF00] flex items-center justify-center shrink-0" },
          e(Icon, { name: "MessageCircle", className: "w-5 h-5" })
        ),
        e('div', null,
          e('h3', { className: "font-display font-bold text-lg text-white flex items-center gap-2" },
            'Recent Campus Pings',
            e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse" })
          ),
          e('p', { className: "text-xs text-stone-400" }, 'Canned messages & live chat pings sent to your ads')
        )
      ),

      pings.length === 0 ? e('div', { className: "text-xs text-stone-400 py-6 text-center border border-dashed border-[#1A2640] bg-[#060911]/50 rounded-2xl" },
        'No pings received yet. Send a test ping on any listing detail page!'
      ) : e('div', { className: "space-y-2.5 max-h-64 overflow-y-auto pr-1" },
        pings.map((png, idx) => 
          e('div', { key: png.id || idx, className: "bg-[#060911] hover:border-[#0052FF]/60 p-3.5 rounded-xl border border-[#1A2640] text-xs flex items-center justify-between gap-3 transition-colors bubble-enter" },
            e('div', { className: "min-w-0" },
              e('div', { className: "font-bold text-white" }, `"${png.note}"`),
              e('div', { className: "text-[11px] text-stone-400 mt-0.5 truncate" },
                'From ', e('strong', { className: "text-[#CCFF00]" }, png.from_user_name), ` (${png.from_hostel} Hostel)`
              )
            ),
            e('span', { className: "text-[10px] text-stone-500 shrink-0" }, formatTimeAgo(png.created_at))
          )
        )
      )
    )

  );
};
