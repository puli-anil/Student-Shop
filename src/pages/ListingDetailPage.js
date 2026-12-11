import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../components/Icons.js';
import { CATEGORIES } from '../seedData.js';
import {
  fetchListingById,
  fetchAdChat,
  sendPrivateMessage,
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
  initialBuyerId = '',
  currentUser,
  onBack,
  onEditListing,
  onOpenAuth,
  onChatUpdated
}) => {
  const [listing, setListing] = useState(initialListing || null);
  const [loading, setLoading] = useState(!initialListing);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Private per-ad chat state
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [sellerThreads, setSellerThreads] = useState([]);
  const [activeBuyerId, setActiveBuyerId] = useState(initialBuyerId || '');
  const [counterparty, setCounterparty] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatFeedback, setChatFeedback] = useState('');
  const chatScrollRef = useRef(null);

  useEffect(() => {
    setActiveBuyerId(initialBuyerId || '');
  }, [initialBuyerId, listingId]);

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

  const isOwner = Boolean(currentUser && listing && currentUser.id === listing.user_id);

  const loadChatData = useCallback(async (silent = false) => {
    if (!currentUser || !listing?.id || !listing?.user_id) return;
    if (!silent) setChatLoading(true);
    setChatError('');

    try {
      if (isOwner) {
        // Fetch seller's list of interested buyers on this ad
        const listRes = await fetchAdChat({ listingId: listing.id });
        const threads = listRes.threads || [];
        setSellerThreads(threads);

        const targetBuyer = activeBuyerId || (threads[0]?.buyerId || '');
        if (targetBuyer) {
          if (!activeBuyerId) setActiveBuyerId(targetBuyer);
          const threadRes = await fetchAdChat({ listingId: listing.id, buyerId: targetBuyer });
          setCounterparty(threadRes.counterparty || null);
          setMessages(threadRes.messages || []);
          onChatUpdated?.();
        } else {
          setCounterparty(null);
          setMessages([]);
        }
      } else {
        // Buyer strictly loads ONLY their own private thread with the seller
        const buyerRes = await fetchAdChat({ listingId: listing.id });
        setCounterparty(buyerRes.counterparty || null);
        setMessages(buyerRes.messages || []);
        onChatUpdated?.();
      }
    } catch (err) {
      setChatError(err.message || 'Unable to load private chat.');
    } finally {
      if (!silent) setChatLoading(false);
    }
  }, [currentUser, listing?.id, isOwner, activeBuyerId]);

  useEffect(() => {
    if (currentUser && listing?.id && listing?.user_id) {
      loadChatData();
    } else {
      setSellerThreads([]);
      setMessages([]);
    }
  }, [currentUser, listing?.id, listing?.user_id, activeBuyerId, loadChatData]);

  // Refresh open private chat every 15s while tab is visible
  useEffect(() => {
    if (!currentUser || !listing?.id || !listing?.user_id) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadChatData(true);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [currentUser, listing?.id, loadChatData]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages.length]);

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
      onChatUpdated?.();
      onBack();
    } catch (err) {
      alert(err.message || 'Could not delete advertisement.');
      setActionBusy(false);
    }
  };

  const handleSendMessage = async ev => {
    ev.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    const text = draft.trim();
    if (text.length < 2) return;

    setSending(true);
    setChatError('');
    setChatFeedback('');
    try {
      const res = await sendPrivateMessage({
        listingId: listing.id,
        buyerId: isOwner ? activeBuyerId : undefined,
        body: text
      });
      if (res.message) {
        setMessages(prev => [...prev, res.message]);
      }
      setDraft('');
      setChatFeedback(
        res.emailSent
          ? 'Sent privately & notified by email.'
          : 'Sent privately in website chat.'
      );
      await loadChatData(true);
    } catch (err) {
      setChatError(err.message || 'Failed to send message.');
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
      // Left Image, Details & Owner Chat Panel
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

      // Right Info & Private Chat at the Posted Place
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

          // Safe Public Seller Info
          e('div', { className: 'border-t border-[#1A2640] pt-4 mb-5 flex items-center gap-3' },
            e('div', { className: 'w-10 h-10 rounded-full bg-[#0052FF] text-white font-bold flex items-center justify-center flex-shrink-0' },
              (listing.seller_name || 'S').charAt(0).toUpperCase()
            ),
            e('div', null,
              e('div', { className: 'text-sm font-bold text-white' }, listing.seller_name || 'Verified Student'),
              e('div', { className: 'text-xs text-slate-400' }, listing.seller_college || formatCampusTag(listing.campus))
            )
          ),

          // Owner / Admin Ad Management Controls
          canManage ? e('div', { className: 'space-y-2 pt-3 border-t border-[#1A2640] mb-5' },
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

          // PRIVATE CHAT DIRECTLY ON THIS POSTED AD
          e('div', { className: 'pt-4 border-t border-[#1A2640]' },
            e('div', { className: 'flex items-center justify-between mb-3' },
              e('div', { className: 'flex items-center gap-2' },
                e(Icon, { name: 'Lock', className: 'w-4 h-4 text-[#CCFF00]' }),
                e('h4', { className: 'text-xs font-extrabold uppercase tracking-wider text-white' },
                  isOwner ? 'Private Buyer Inquiries' : 'Private Chat with Seller'
                )
              ),
              e('span', { className: 'text-[10px] font-semibold text-blue-300' }, '1-on-1 Private • 24h Auto-Delete')
            ),

            !currentUser ? e('button', {
              type: 'button',
              onClick: () => onOpenAuth('login'),
              className: 'w-full py-2.5 rounded-xl bg-[#0052FF] hover:bg-[#2563EB] text-white font-bold text-xs shimmer-btn'
            }, 'Login to Message Seller Privately')
              : isOwner ? e('div', { className: 'space-y-3' },
                  // Seller: Buyer selector list for this specific ad
                  sellerThreads.length === 0 ? e('div', { className: 'bg-[#060911] border border-[#1A2640] rounded-xl p-4 text-center text-xs text-slate-400' },
                    'No buyer messages on this ad yet. You will be notified on Home & via email when a buyer asks.'
                  ) : e(React.Fragment, null,
                    e('div', { className: 'space-y-1.5 max-h-36 overflow-y-auto' },
                      sellerThreads.map(t =>
                        e('button', {
                          key: t.buyerId,
                          type: 'button',
                          onClick: () => setActiveBuyerId(t.buyerId),
                          className: `w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                            activeBuyerId === t.buyerId
                              ? 'bg-[#0052FF]/25 border-[#CCFF00] text-white'
                              : 'bg-[#060911] border-[#1A2640] text-slate-300 hover:border-[#0052FF]'
                          }`
                        },
                          e('div', { className: 'min-w-0' },
                            e('div', { className: 'font-bold truncate' }, t.buyerName),
                            e('div', { className: 'text-[11px] text-slate-400 truncate' }, t.lastMessage)
                          ),
                          t.unreadCount > 0 ? e('span', {
                            className: 'px-1.5 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[9px] font-black shrink-0'
                          }, `${t.unreadCount} NEW`) : null
                        )
                      )
                    ),

                    // Seller 1-on-1 Chat Window with selected buyer
                    activeBuyerId ? e('div', { className: 'space-y-2.5 pt-2' },
                      counterparty ? e('div', { className: 'text-[11px] font-semibold text-blue-300' },
                        `Chatting privately with ${counterparty.name}${counterparty.college_name ? ` (${counterparty.college_name})` : ''}`
                      ) : null,

                      e('div', {
                        ref: chatScrollRef,
                        className: 'bg-[#060911] border border-[#1A2640] rounded-xl p-3 space-y-2 max-h-60 overflow-y-auto'
                      },
                        chatLoading && messages.length === 0
                          ? e('p', { className: 'text-xs text-slate-400 text-center py-4' }, 'Loading messages...')
                          : messages.map(m => {
                              const isMine = m.sender_id === currentUser.id;
                              return e('div', {
                                key: m.id,
                                className: `flex flex-col ${isMine ? 'items-end' : 'items-start'}`
                              },
                                e('div', {
                                  className: `max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                                    isMine
                                      ? 'bg-[#0052FF] text-white'
                                      : 'bg-[#0C1220] border border-[#1A2640] text-slate-200'
                                  }`
                                }, m.body),
                                e('span', { className: 'text-[10px] text-slate-500 mt-0.5 px-1' }, formatTimeAgo(m.created_at))
                              );
                            })
                      ),

                      chatError ? e('div', { className: 'text-xs text-red-400' }, chatError) : null,
                      chatFeedback ? e('div', { className: 'text-xs text-[#CCFF00]' }, chatFeedback) : null,

                      e('form', { onSubmit: handleSendMessage, className: 'flex gap-2' },
                        e('input', {
                          type: 'text',
                          required: true,
                          minLength: 2,
                          maxLength: 1000,
                          value: draft,
                          onChange: ev => setDraft(ev.target.value),
                          placeholder: 'Type your reply to buyer...',
                          className: 'flex-1 bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-xl px-3 py-2 text-xs text-white outline-none'
                        }),
                        e('button', {
                          type: 'submit',
                          disabled: sending,
                          className: 'px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-extrabold text-xs shrink-0'
                        }, sending ? '...' : 'Reply')
                      )
                    ) : null
                  )
                )
              : e('div', { className: 'space-y-3' },
                  // Buyer 1-on-1 Private Chat View
                  e('div', {
                    ref: chatScrollRef,
                    className: 'bg-[#060911] border border-[#1A2640] rounded-xl p-3 space-y-2 max-h-60 overflow-y-auto'
                  },
                    chatLoading && messages.length === 0
                      ? e('p', { className: 'text-xs text-slate-400 text-center py-4' }, 'Loading private chat...')
                      : messages.length === 0
                        ? e('p', { className: 'text-xs text-slate-400 text-center py-4' },
                            'Ask the seller privately. Only you and the seller see this chat (notified via email & Home, auto-deletes after 24 hours).'
                          )
                        : messages.map(m => {
                            const isMine = m.sender_id === currentUser.id;
                            return e('div', {
                              key: m.id,
                              className: `flex flex-col ${isMine ? 'items-end' : 'items-start'}`
                            },
                              e('div', {
                                className: `max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                                  isMine
                                    ? 'bg-[#0052FF] text-white'
                                    : 'bg-[#0C1220] border border-[#CCFF00]/40 text-slate-200'
                                }`
                              }, m.body),
                              e('span', { className: 'text-[10px] text-slate-500 mt-0.5 px-1' },
                                `${isMine ? 'You' : (counterparty?.name || 'Seller')} • ${formatTimeAgo(m.created_at)}`
                              )
                            );
                          })
                  ),

                  chatError ? e('div', { className: 'text-xs text-red-400' }, chatError) : null,
                  chatFeedback ? e('div', { className: 'text-xs text-[#CCFF00]' }, chatFeedback) : null,

                  listing.status === 'active'
                    ? e('form', { onSubmit: handleSendMessage, className: 'flex gap-2' },
                        e('input', {
                          type: 'text',
                          required: true,
                          minLength: 2,
                          maxLength: 1000,
                          value: draft,
                          onChange: ev => setDraft(ev.target.value),
                          placeholder: messages.length > 0 ? 'Write follow-up message...' : 'Hi, is this still available?',
                          className: 'flex-1 bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-xl px-3 py-2 text-xs text-white outline-none'
                        }),
                        e('button', {
                          type: 'submit',
                          disabled: sending,
                          className: 'px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-extrabold text-xs shrink-0 flex items-center gap-1'
                        },
                          e(Icon, { name: 'Send', className: 'w-3.5 h-3.5' }),
                          sending ? '...' : 'Send'
                        )
                      )
                    : e('p', { className: 'text-xs text-amber-300' }, 'This advertisement is no longer active.')
                )
          )
        )
      )
    )
  );
};
