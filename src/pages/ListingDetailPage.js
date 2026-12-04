import React from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { ChatModal } from '../components/ChatModal.js';
import { store } from '../store.js';
import { CANNED_PINGS } from '../seedData.js';
import { formatPrice, FALLBACK_LISTING_IMAGE, handleListingImageError } from '../utils/formatters.js';

const e = React.createElement;

export const ListingDetailPage = ({ 
  listingId, 
  onNavigate, 
  onSelectListing, 
  onOpenAuthModal 
}) => {
  const [listing, setListing] = React.useState(null);
  const [isFav, setIsFav] = React.useState(false);
  const [showChatModal, setShowChatModal] = React.useState(false);
  const [pingSuccessToast, setPingSuccessToast] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const viewedIdRef = React.useRef(null);
  const user = store.currentUser;

  React.useEffect(() => {
    const syncListing = () => {
      const found = store.listings.find(l => String(l.id) === String(listingId));
      if (found) {
        if (viewedIdRef.current !== found.id) {
          found.views = (found.views || 0) + 1;
          viewedIdRef.current = found.id;
        }
        setListing(found);
        setIsFav(store.isFavorite(found.id));
      } else {
        setListing(null);
      }
    };

    syncListing();
    return store.subscribe(syncListing);
  }, [listingId]);

  if (!listing) {
    return e('div', { className: "text-center py-16 bg-[#0C1220] rounded-3xl border border-[#1A2640] page-enter space-y-3" },
      e(Icon, { name: "AlertCircle", className: "w-12 h-12 text-[#3874FF] mx-auto animate-float" }),
      e('h2', { className: "font-display font-bold text-xl text-white" }, 'Listing not found'),
      e('p', { className: "text-xs text-stone-400" }, 'This ad may have been removed by the seller.'),
      e('button', {
        onClick: () => onNavigate('browse'),
        className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-5 py-2.5 rounded-xl text-xs font-black shadow-md shimmer-btn cursor-pointer"
      }, 'Back to Browse')
    );
  }

  const campus = store.selectedCampus;
  const similarAds = store.listings
    .filter(l =>
      (l.campus === listing.campus || l.campus === 'all-campuses' || listing.campus === 'all-campuses') &&
      l.id !== listing.id &&
      (l.category === listing.category || l.listing_kind === listing.listing_kind)
    )
    .slice(0, 4);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleHeartClick = () => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    store.toggleFavorite(listing.id);
  };

  const handleQuickPingClick = (pingText) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    store.sendPing(listing.id, pingText);
    setPingSuccessToast(true);
    setTimeout(() => setPingSuccessToast(false), 3000);
  };

  return e('div', { className: "space-y-8 pb-12 page-enter" },
    
    listing._localOnly && e('div', { className: "bg-amber-950/60 border border-amber-500/50 text-amber-200 px-4 py-3 rounded-2xl text-xs flex items-center justify-between gap-3 animate-in" },
      e('div', { className: "flex items-center gap-2" },
        e(Icon, { name: "AlertCircle", className: "w-4 h-4 shrink-0 text-[#CCFF00]" }),
        e('span', null, 'Saved on this device only — Cloud database is offline/paused, so friends on other phones cannot see this ad yet.')
      ),
      e('button', {
        type: "button",
        onClick: () => store.syncWithSupabase(),
        className: "px-3 py-1.5 rounded-lg bg-[#CCFF00] text-[#060911] font-black text-[11px] shrink-0 cursor-pointer"
      }, 'Retry Sync')
    ),

    /* Top bar */
    e('div', { className: "flex items-center justify-between" },
      e('button', {
        onClick: () => onNavigate('browse'),
        className: "flex items-center gap-1.5 text-xs font-bold text-[#CCFF00] hover:text-white bg-[#0C1220] border border-[#1A2640] hover:border-[#0052FF] px-3.5 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
      },
        e(Icon, { name: "ArrowLeft", className: "w-4 h-4" }),
        e('span', null, 'Back to Browse')
      ),

      e('div', { className: "flex items-center gap-2" },
        e('button', {
          onClick: handleCopyLink,
          className: "flex items-center gap-1.5 bg-[#0C1220] hover:bg-[#111A2E] text-stone-200 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#1A2640] hover:border-[#3874FF] transition-all cursor-pointer"
        },
          e(Icon, { name: "Share2", className: "w-3.5 h-3.5 text-[#3874FF]" }),
          e('span', null, copiedLink ? 'Link Copied!' : 'Share')
        ),

        e('button', {
          onClick: handleHeartClick,
          className: `flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border active:scale-105 cursor-pointer ${isFav ? 'bg-rose-600 text-white border-rose-500 shadow-md' : 'bg-[#0C1220] text-stone-200 hover:bg-[#111A2E] border-[#1A2640] hover:border-rose-500/60'}`
        },
          e(Icon, { name: "Heart", className: `w-3.5 h-3.5 ${isFav ? 'fill-white' : 'text-rose-400'}` }),
          e('span', null, isFav ? 'Saved' : 'Save Ad')
        )
      )
    ),

    /* Details Grid */
    e('div', { className: "grid grid-cols-1 md:grid-cols-3 gap-8" },
      
      /* Left Column */
      e('div', { className: "md:col-span-2 space-y-6" },
        e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl overflow-hidden shadow-xl relative aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center group" },
          e('img', {
            src: listing.image_url || FALLBACK_LISTING_IMAGE,
            alt: listing.title,
            onError: handleListingImageError,
            className: "w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          }),
          listing.featured && e('div', { className: "absolute top-4 left-4 bg-[#CCFF00] text-[#060911] font-black text-xs px-3 py-1 rounded-lg uppercase tracking-wider flex items-center gap-1.5 shadow-lg glow-acid" },
            e(Icon, { name: "Sparkles", className: "w-3.5 h-3.5 fill-[#060911]" }),
            'Featured Listing'
          )
        ),

        e('div', { className: "bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-6 shadow-xl" },
          e('div', { className: "flex flex-wrap gap-2 text-xs" },
            e('span', { className: "bg-[#060911] text-stone-200 px-3 py-1 rounded-full font-semibold border border-[#1A2640]" }, listing.category),
            listing.condition && e('span', { className: "bg-[#0052FF]/20 text-blue-300 px-3 py-1 rounded-full font-bold border border-[#0052FF]/50" }, `Condition: ${listing.condition}`),
            listing.extra?.occupancy && e('span', { className: "bg-purple-950/60 text-purple-300 px-3 py-1 rounded-full font-semibold border border-purple-500/50" }, listing.extra.occupancy),
            listing.extra?.subject && e('span', { className: "bg-teal-950/60 text-teal-300 px-3 py-1 rounded-full font-semibold border border-teal-500/50" }, `Subject: ${listing.extra.subject}`),
            listing.extra?.status && e('span', { className: `px-3 py-1 rounded-full font-black text-xs ${listing.extra.status === 'LOST' ? 'bg-rose-600 text-white' : 'bg-[#CCFF00] text-[#060911]'}` }, `Status: ${listing.extra.status}`)
          ),

          e('div', null,
            e('h3', { className: "font-display font-bold text-lg text-white mb-2 flex items-center gap-2" },
              e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00]" }),
              'Description'
            ),
            e('p', { className: "text-stone-300 text-sm font-sans leading-relaxed whitespace-pre-line" }, listing.description)
          ),

          Object.keys(listing.extra || {}).length > 0 && e('div', { className: "pt-4 border-t border-[#1A2640]" },
            e('h4', { className: "text-xs font-bold text-blue-400 uppercase tracking-wider mb-3" }, 'Specifications / Details'),
            e('div', { className: "grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs" },
              Object.entries(listing.extra).map(([k, v]) => 
                e('div', { key: k, className: "bg-[#060911] p-3 rounded-xl border border-[#1A2640]" },
                  e('span', { className: "text-stone-400 capitalize block text-[10px]" }, k),
                  e('span', { className: "font-bold text-white" }, String(v))
                )
              )
            )
          )
        )
      ),

      /* Right Column */
      e('div', { className: "space-y-6" },
        
        /* Price Card */
        e('div', { className: "bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-4 shadow-xl" },
          e('div', null,
            e('div', { className: "text-xs font-bold uppercase tracking-wider text-blue-400" }, 'Listing Price'),
            e('h1', { className: "font-display font-black text-3xl sm:text-4xl text-[#CCFF00] mt-1 tracking-tight" },
              formatPrice(listing.price, listing.price_label)
            )
          ),

          e('h2', { className: "font-sans font-bold text-white text-lg leading-snug" }, listing.title),

          e('div', { className: "pt-3 border-t border-[#1A2640] flex items-center justify-between text-xs text-stone-400" },
            e('div', { className: "flex items-center gap-1.5 font-semibold text-stone-200" },
              e(Icon, { name: "Building2", className: "w-4 h-4 text-[#3874FF]" }),
              e('span', null, `${listing.hostel} Hostel • ${listing.city}`)
            ),
            e('span', { className: "text-stone-400 font-medium" }, `${listing.views || 1} views`)
          )
        ),

        /* Seller Profile Card */
        e('div', { className: "bg-[#0C1220] border border-[#1A2640] p-6 rounded-3xl space-y-4 shadow-xl" },
          e('div', { className: "flex items-center justify-between" },
            e('h3', { className: "font-display font-bold text-base text-white" }, 'Student Seller'),
            listing.verified && e('span', { className: "bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/40 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1" },
              e(Icon, { name: "CheckCircle2", className: "w-3.5 h-3.5 text-[#CCFF00]" }),
              'Verified Student'
            )
          ),

          e('div', { className: "flex items-start gap-3 min-w-0" },
            e('div', { className: "w-12 h-12 rounded-full bg-[#0052FF] text-[#CCFF00] font-display font-black text-xl flex items-center justify-center border-2 border-[#CCFF00] shrink-0 shadow-md" },
              listing.seller_label?.charAt(0) || 'S'
            ),
            e('div', { className: "min-w-0 flex-1" },
              e('div', { className: "font-bold text-white text-sm break-words leading-tight mb-1" }, listing.seller_label),
              e('div', { className: "text-xs text-stone-400" }, `Student at ${campus.fullName}`),
              e('div', { className: "text-[11px] text-blue-400 font-semibold mt-0.5" }, `${listing.hostel} • On-Campus Spot`)
            )
          )
        ),

        /* Campus Pings & Live Chat Card */
        e('div', { className: "bg-gradient-to-br from-[#0C1428] via-[#090E1A] to-[#060911] border border-[#0052FF]/50 text-white p-6 rounded-3xl space-y-4 shadow-2xl glow-cobalt relative overflow-hidden" },
          e('div', { className: "absolute -top-16 -right-16 w-40 h-40 bg-[#0052FF]/25 rounded-full blur-3xl pointer-events-none animate-float" }),
          e('div', { className: "flex items-center gap-2.5 relative z-10" },
            e('div', { className: "w-10 h-10 rounded-xl bg-[#0052FF]/20 border border-[#0052FF]/60 flex items-center justify-center text-[#CCFF00]" },
              e(Icon, { name: "MessageCircle", className: "w-5 h-5" })
            ),
            e('div', null,
              e('h3', { className: "font-display font-bold text-lg text-white flex items-center gap-2" },
                'Campus Live Chat',
                e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse" })
              ),
              e('p', { className: "text-[11px] text-blue-300" }, 'Canned pings • Instant live chat stream')
            )
          ),

          pingSuccessToast && e('div', { className: "bg-[#CCFF00] text-[#060911] p-3 rounded-xl text-xs font-black flex items-center gap-2 animate-bounce shadow-lg relative z-10" },
            e(Icon, { name: "CheckCircle2", className: "w-4 h-4" }),
            e('span', null, 'Ping sent to seller! Check your live chat stream.')
          ),

          e('button', {
            onClick: () => {
              if (!user) onOpenAuthModal();
              else setShowChatModal(true);
            },
            className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3.5 rounded-xl text-xs shadow-xl shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/45 transition-all transform hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 shimmer-btn relative z-10 cursor-pointer uppercase tracking-wide"
          },
            e(Icon, { name: "MessageCircle", className: "w-4 h-4 stroke-[2.5]" }),
            e('span', null, '💬 Open Live Buyer-Seller Chat')
          ),

          e('div', { className: "space-y-2 pt-3 border-t border-[#1A2640] relative z-10" },
            e('div', { className: "text-[11px] font-bold text-[#CCFF00] uppercase tracking-wider" }, 'Quick 1-Click Pings:'),
            CANNED_PINGS.map((pingText) => 
              e('button', {
                key: pingText,
                onClick: () => handleQuickPingClick(pingText),
                className: "w-full text-left bg-[#060911]/80 hover:bg-[#111A2E] border border-[#1A2640] hover:border-[#3874FF] p-2.5 rounded-xl text-xs text-stone-200 font-medium transition-all flex items-center justify-between group cursor-pointer"
              },
                e('span', null, `"${pingText}"`),
                e(Icon, { name: "ChevronRight", className: "w-4 h-4 text-[#CCFF00] group-hover:translate-x-1 transition-transform" })
              )
            )
          )
        )

      )
    ),

    /* Similar Ads */
    similarAds.length > 0 && e('section', { className: "space-y-4 pt-6 border-t border-[#1A2640]" },
      e('h2', { className: "font-display font-black text-xl text-white flex items-center gap-2" },
        e('span', { className: "w-2 h-2 rounded-full bg-[#3874FF]" }),
        `Similar Ads in ${campus.name}`
      ),
      e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" },
        similarAds.map(sim => 
          e(ListingCard, {
            key: sim.id,
            listing: sim,
            onSelect: onSelectListing,
            onFavoriteClick: onOpenAuthModal
          })
        )
      )
    ),

    showChatModal && e(ChatModal, {
      listing,
      onClose: () => setShowChatModal(false)
    })
  );
};
