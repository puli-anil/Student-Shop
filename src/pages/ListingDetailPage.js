import React, { useState, useEffect } from 'react';
import { Icon } from '../components/Icons.js';
import { CATEGORIES } from '../seedData.js';
import {
  fetchListingById,
  inquireListing,
  updateListing,
  deleteListing
} from '../store.js';
import {
  formatPrice,
  formatTimeAgo,
  formatCampusTag,
  FALLBACK_LISTING_IMAGE,
  handleListingImageError
} from '../utils/formatters.js';

const e = React.createElement;

export const ListingDetailPage = ({
  listingId,
  initialListing,
  currentUser,
  onBack,
  onEditListing,
  onOpenAuth
}) => {
  const [listing, setListing] = useState(initialListing || null);
  const [loading, setLoading] = useState(!initialListing);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchListingById(listingId)
      .then(item => {
        if (active) {
          setListing(item);
          setError('');
        }
      })
      .catch(err => {
        if (active) setError(err.message || 'Advertisement not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [listingId]);

  if (loading && !listing) {
    return e('div', { className: 'max-w-5xl mx-auto px-4 py-12' },
      e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl h-96 animate-pulse' })
    );
  }

  if (error && !listing) {
    return e('div', { className: 'max-w-3xl mx-auto px-4 py-12 text-center' },
      e('p', { className: 'text-red-400 mb-4 text-sm' }, error),
      e('button', {
        type: 'button',
        onClick: onBack,
        className: 'px-4 py-2 rounded-lg bg-[#0052FF] text-white text-sm font-bold'
      }, 'Back to Marketplace')
    );
  }

  const canManage = Boolean(
    currentUser && listing && (currentUser.id === listing.user_id || currentUser.role === 'SUPER_ADMIN')
  );
  const isOwner = Boolean(currentUser && listing && currentUser.id === listing.user_id);
  const categoryName = CATEGORIES.find(c => c.id === listing.category)?.name || listing.category;

  const handleToggleSold = async () => {
    setActionBusy(true);
    try {
      const nextStatus = listing.status === 'sold' ? 'active' : 'sold';
      const updated = await updateListing({ id: listing.id, status: nextStatus });
      setListing(prev => ({ ...prev, ...updated }));
    } catch (err) {
      alert(err.message || 'Could not update advertisement status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this advertisement and its uploaded photo?')) {
      return;
    }
    setActionBusy(true);
    try {
      await deleteListing(listing.id);
      onBack();
    } catch (err) {
      alert(err.message || 'Could not delete advertisement.');
      setActionBusy(false);
    }
  };

  const handleInquire = async ev => {
    ev.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    setSending(true);
    setInquiryFeedback('');
    try {
      const res = await inquireListing({ listingId: listing.id, message: message.trim() });
      setInquiryFeedback(res.message || 'Your message was sent to the seller!');
      setMessage('');
    } catch (err) {
      setInquiryFeedback(err.message || 'Failed to send inquiry.');
    } finally {
      setSending(false);
    }
  };

  return e('div', { className: 'page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10' },
    e('button', {
      type: 'button',
      onClick: onBack,
      className: 'inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-[#CCFF00] mb-5'
    },
      e(Icon, { name: 'ArrowLeft', className: 'w-4 h-4' }),
      'Back to Marketplace'
    ),

    e('div', { className: 'grid grid-cols-1 lg:grid-cols-12 gap-6' },
      // Left Image & Description
      e('div', { className: 'lg:col-span-7 space-y-5' },
        e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl overflow-hidden aspect-[4/3] relative' },
          e('img', {
            src: listing.image_url || FALLBACK_LISTING_IMAGE,
            alt: listing.title,
            onError: handleListingImageError,
            className: 'w-full h-full object-contain bg-[#060911]'
          }),
          listing.status !== 'active' ? e('span', {
            className: `absolute top-4 left-4 px-3 py-1 rounded-lg text-xs font-extrabold uppercase ${
              listing.status === 'sold' ? 'bg-amber-500 text-[#060911]' : 'bg-slate-600 text-white'
            }`
          }, listing.status) : null
        ),

        e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-5 sm:p-6' },
          e('h3', { className: 'text-sm font-bold uppercase tracking-wider text-slate-400 mb-2' }, 'Product Details'),
          e('p', { className: 'text-sm sm:text-base text-slate-200 whitespace-pre-line leading-relaxed' },
            listing.description || 'No additional description provided.'
          )
        )
      ),

      // Right Info & Safe Contact Seller
      e('div', { className: 'lg:col-span-5 space-y-5' },
        e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-5 sm:p-6' },
          e('div', { className: 'flex items-center justify-between gap-2 mb-2' },
            e('span', { className: 'px-2.5 py-0.5 rounded bg-[#0052FF]/15 border border-[#0052FF]/30 text-xs font-bold text-blue-300' },
              categoryName
            ),
            e('span', { className: 'text-xs text-slate-400' }, formatTimeAgo(listing.created_at))
          ),

          e('h1', { className: 'font-display font-bold text-xl sm:text-2xl text-white mb-2' }, listing.title),
          e('div', { className: 'text-2xl sm:text-3xl font-extrabold text-[#CCFF00] mb-4' }, formatPrice(listing.price)),

          e('div', { className: 'grid grid-cols-2 gap-3 text-xs bg-[#060911] border border-[#1A2640] rounded-xl p-3.5 mb-5' },
            e('div', null,
              e('span', { className: 'text-slate-500 block' }, 'Condition'),
              e('span', { className: 'text-white font-semibold' }, listing.condition || 'Good')
            ),
            e('div', null,
              e('span', { className: 'text-slate-500 block' }, 'College'),
              e('span', { className: 'text-white font-semibold' }, formatCampusTag(listing.campus))
            ),
            e('div', { className: 'col-span-2' },
              e('span', { className: 'text-slate-500 block' }, 'Pickup Spot'),
              e('span', { className: 'text-white font-semibold' }, listing.hostel || 'On Campus')
            )
          ),

          // Public Safe Seller Box (never leaks private email/phone)
          e('div', { className: 'border-t border-[#1A2640] pt-4 mb-5 flex items-center gap-3' },
            e('div', { className: 'w-10 h-10 rounded-full bg-[#0052FF] text-white font-bold flex items-center justify-center flex-shrink-0' },
              (listing.seller_name || 'S').charAt(0).toUpperCase()
            ),
            e('div', null,
              e('div', { className: 'text-sm font-bold text-white' }, listing.seller_name || 'Verified Student'),
              e('div', { className: 'text-xs text-slate-400' }, listing.seller_college || formatCampusTag(listing.campus))
            )
          ),

          // Owner / Admin Controls
          canManage ? e('div', { className: 'space-y-2 pt-3 border-t border-[#1A2640]' },
            e('div', { className: 'text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2' }, 'Manage Advertisement'),
            e('div', { className: 'grid grid-cols-2 gap-2' },
              e('button', {
                type: 'button',
                onClick: () => onEditListing(listing),
                className: 'flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#0052FF] hover:bg-[#2563EB] text-white text-xs font-bold'
              },
                e(Icon, { name: 'Edit2', className: 'w-3.5 h-3.5' }),
                'Edit Ad'
              ),
              e('button', {
                type: 'button',
                disabled: actionBusy,
                onClick: handleToggleSold,
                className: 'flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#060911] border border-[#1A2640] hover:border-[#CCFF00] text-white text-xs font-bold'
              }, listing.status === 'sold' ? 'Mark Active' : 'Mark Sold')
            ),
            e('button', {
              type: 'button',
              disabled: actionBusy,
              onClick: handleDelete,
              className: 'w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-bold'
            },
              e(Icon, { name: 'Trash2', className: 'w-3.5 h-3.5' }),
              'Delete Advertisement'
            )
          ) : null,

          // Contact Seller Form (only for logged-in buyers who aren't the owner, or prompt login)
          !isOwner && listing.status === 'active' ? e('div', { className: 'pt-3 border-t border-[#1A2640]' },
            e('h4', { className: 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-2' }, 'Message Seller via Email'),
            currentUser
              ? e('form', { onSubmit: handleInquire, className: 'space-y-2.5' },
                  e('textarea', {
                    required: true,
                    rows: 3,
                    value: message,
                    onChange: ev => setMessage(ev.target.value),
                    placeholder: 'Hi, is this item still available? Where can we meet on campus?',
                    className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-xs text-white outline-none resize-none'
                  }),
                  inquiryFeedback ? e('div', { className: 'text-xs text-[#CCFF00] font-medium' }, inquiryFeedback) : null,
                  e('button', {
                    type: 'submit',
                    disabled: sending,
                    className: 'w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#CCFF00] hover:bg-[#d9ff33] text-[#060911] font-extrabold text-xs'
                  },
                    e(Icon, { name: 'Send', className: 'w-3.5 h-3.5' }),
                    sending ? 'Sending...' : 'Send Inquiry to Seller'
                  )
                )
              : e('button', {
                  type: 'button',
                  onClick: () => onOpenAuth('login'),
                  className: 'w-full py-2.5 rounded-lg bg-[#0052FF] hover:bg-[#2563EB] text-white font-bold text-xs'
                }, 'Login to Contact Seller')
          ) : null
        )
      )
    )
  );
};
