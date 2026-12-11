import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from '../components/Icons.js';
import { CAMPUSES } from '../seedData.js';
import {
  fetchListings,
  updateListing,
  deleteListing,
  updateMyProfile,
  changeUserPassword
} from '../store.js';
import {
  formatPrice,
  formatTimeAgo,
  getStatusBadgeClass,
  FALLBACK_LISTING_IMAGE,
  handleListingImageError
} from '../utils/formatters.js';

const e = React.createElement;

export const MyAdsPage = ({
  currentUser,
  inboxItems = [],
  onUserUpdated,
  onSelectListing,
  onEditListing,
  onNavigate
}) => {
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [collegeName, setCollegeName] = useState(currentUser?.college_name || CAMPUSES[0].name);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');

  const [myAds, setMyAds] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingAds, setLoadingAds] = useState(true);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setCollegeName(currentUser.college_name || CAMPUSES[0].name);
    }
  }, [currentUser]);

  const loadMyAds = useCallback(async () => {
    if (!currentUser) return;
    setLoadingAds(true);
    try {
      const res = await fetchListings({ mine: 'true', page, limit: 8 });
      setMyAds(res.items || []);
      setTotalPages(res.totalPages || 1);
    } catch {
      setMyAds([]);
    } finally {
      setLoadingAds(false);
    }
  }, [currentUser, page]);

  useEffect(() => {
    loadMyAds();
  }, [loadMyAds]);

  if (!currentUser) return null;

  const handleSaveProfile = async ev => {
    ev.preventDefault();
    setProfileSaving(true);
    setProfileMsg('');
    try {
      const updated = await updateMyProfile({
        name: name.trim(),
        phone: phone.trim(),
        college_name: collegeName.trim()
      });
      onUserUpdated(updated);
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileMsg(err.message || 'Could not update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async ev => {
    ev.preventDefault();
    setPwSaving(true);
    setPwMsg('');
    try {
      await changeUserPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated securely.');
    } catch (err) {
      setPwMsg(err.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleToggleSold = async ad => {
    const nextStatus = ad.status === 'sold' ? 'active' : 'sold';
    try {
      await updateListing({ id: ad.id, status: nextStatus });
      loadMyAds();
    } catch (err) {
      alert(err.message || 'Could not update ad status.');
    }
  };

  const handleDelete = async ad => {
    if (!window.confirm(`Permanently delete "${ad.title}" and remove its image from storage?`)) return;
    try {
      await deleteListing(ad.id);
      loadMyAds();
    } catch (err) {
      alert(err.message || 'Could not delete advertisement.');
    }
  };

  return e('div', { className: 'page-enter max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-8' },
    e('div', { className: 'grid grid-cols-1 lg:grid-cols-2 gap-6' },
      // Profile Card
      e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6' },
        e('h2', { className: 'font-display font-bold text-lg text-white mb-1' }, 'My Profile'),
        e('p', { className: 'text-xs text-slate-400 mb-4' }, `Signed in as ${currentUser.email}`),
        e('form', { onSubmit: handleSaveProfile, className: 'space-y-3' },
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Full Name'),
            e('input', {
              type: 'text',
              required: true,
              value: name,
              onChange: ev => setName(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Phone'),
              e('input', {
                type: 'tel',
                value: phone,
                onChange: ev => setPhone(ev.target.value),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              })
            ),
            e('div', null,
              e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'College Name'),
              e('input', {
                type: 'text',
                value: collegeName,
                onChange: ev => setCollegeName(ev.target.value),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              })
            )
          ),
          profileMsg ? e('p', { className: 'text-xs text-[#CCFF00]' }, profileMsg) : null,
          e('button', {
            type: 'submit',
            disabled: profileSaving,
            className: 'px-4 py-2 rounded-lg bg-[#0052FF] hover:bg-[#2563EB] text-white text-xs font-bold'
          }, profileSaving ? 'Saving...' : 'Update Profile')
        )
      ),

      // Password Security Card
      e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6' },
        e('h2', { className: 'font-display font-bold text-lg text-white mb-1' }, 'Change Password'),
        e('p', { className: 'text-xs text-slate-400 mb-4' }, 'Update your password anytime. Passwords are stored as secure cryptographic hashes.'),
        e('form', { onSubmit: handlePasswordChange, className: 'space-y-3' },
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Current Password'),
            e('input', {
              type: 'password',
              required: true,
              value: currentPassword,
              onChange: ev => setCurrentPassword(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'New Password (min 6 chars)'),
            e('input', {
              type: 'password',
              required: true,
              minLength: 6,
              value: newPassword,
              onChange: ev => setNewPassword(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          pwMsg ? e('p', { className: 'text-xs text-[#CCFF00]' }, pwMsg) : null,
          e('button', {
            type: 'submit',
            disabled: pwSaving,
            className: 'px-4 py-2 rounded-lg bg-[#CCFF00] text-[#060911] text-xs font-extrabold'
          }, pwSaving ? 'Updating...' : 'Save New Password')
        )
      )
    ),

    // My Advertisements
    e('div', null,
      e('div', { className: 'flex items-center justify-between mb-4' },
        e('h2', { className: 'font-display font-bold text-xl text-white' }, 'My Advertisements'),
        e('button', {
          type: 'button',
          onClick: () => onNavigate('post'),
          className: 'inline-flex items-center gap-1.5 bg-[#CCFF00] text-[#060911] text-xs font-extrabold px-4 py-2 rounded-lg'
        },
          e(Icon, { name: 'Plus', className: 'w-4 h-4' }),
          'New Ad'
        )
      ),

      loadingAds ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl h-32 animate-pulse' })
        : myAds.length === 0 ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-8 text-center text-sm text-slate-400' },
            'You have not posted any advertisements yet.'
          )
        : e('div', { className: 'space-y-3' },
            myAds.map(ad => {
              const adThreads = (inboxItems || []).filter(t => t.listingId === ad.id);
              const adUnread = adThreads.reduce((acc, t) => acc + (t.unreadCount || 0), 0);
              return e('div', {
                key: ad.id,
                className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              },
                e('div', {
                  className: 'flex items-center gap-3.5 cursor-pointer flex-1 min-w-0',
                  onClick: () => onSelectListing(ad)
                },
                  e('img', {
                    src: ad.image_url || FALLBACK_LISTING_IMAGE,
                    alt: ad.title,
                    onError: handleListingImageError,
                    className: 'w-16 h-16 rounded-lg object-cover bg-[#060911] flex-shrink-0'
                  }),
                  e('div', { className: 'min-w-0' },
                    e('div', { className: 'flex items-center gap-2 mb-0.5' },
                      e('span', {
                        className: `px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getStatusBadgeClass(ad.status)}`
                      }, ad.status),
                      adUnread > 0 ? e('span', {
                        className: 'px-2 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[10px] font-black'
                      }, `${adUnread} NEW CHAT`) : null,
                      e('span', { className: 'text-xs text-slate-500' }, formatTimeAgo(ad.created_at))
                    ),
                    e('div', { className: 'font-bold text-white text-sm truncate' }, ad.title),
                    e('div', { className: 'text-xs font-extrabold text-[#CCFF00]' }, formatPrice(ad.price))
                  )
                ),

                e('div', { className: 'flex items-center gap-2 flex-wrap' },
                  e('button', {
                    type: 'button',
                    onClick: () => onSelectListing(ad),
                    className: `px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                      adUnread > 0 ? 'bg-[#CCFF00] text-[#060911]' : 'bg-[#060911] border border-[#1A2640] text-blue-300'
                    }`
                  },
                    e(Icon, { name: 'MessageCircle', className: 'w-3.5 h-3.5' }),
                    adUnread > 0 ? `Reply (${adUnread})` : 'Chats'
                  ),
                  e('button', {
                    type: 'button',
                    onClick: () => onEditListing(ad),
                    className: 'px-3 py-1.5 rounded-lg bg-[#0052FF] text-white text-xs font-bold'
                  }, 'Edit'),
                  ad.status !== 'hidden' ? e('button', {
                    type: 'button',
                    onClick: () => handleToggleSold(ad),
                    className: 'px-3 py-1.5 rounded-lg bg-[#060911] border border-[#1A2640] text-slate-200 text-xs font-semibold'
                  }, ad.status === 'sold' ? 'Mark Active' : 'Mark Sold') : null,
                  e('button', {
                    type: 'button',
                    onClick: () => handleDelete(ad),
                    className: 'px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold'
                  }, 'Delete')
                )
              );
            }),

            totalPages > 1 ? e('div', { className: 'flex items-center justify-center gap-3 pt-4' },
              e('button', {
                type: 'button',
                disabled: page <= 1,
                onClick: () => setPage(p => Math.max(1, p - 1)),
                className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
              }, 'Previous'),
              e('span', { className: 'text-xs text-slate-400' }, `Page ${page} of ${totalPages}`),
              e('button', {
                type: 'button',
                disabled: page >= totalPages,
                onClick: () => setPage(p => Math.min(totalPages, p + 1)),
                className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
              }, 'Next')
            ) : null
          )
    )
  );
};
