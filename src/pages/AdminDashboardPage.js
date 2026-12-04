import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from '../components/Icons.js';
import { CAMPUSES, CATEGORIES } from '../seedData.js';
import {
  adminGetSummary,
  adminGetUsers,
  adminGetAds,
  adminGetLogs,
  adminEditUser,
  adminEditAd,
  adminDeleteTarget,
  changeUserPassword
} from '../store.js';
import {
  formatPrice,
  formatCampusTag,
  getStatusBadgeClass,
  FALLBACK_LISTING_IMAGE,
  handleListingImageError
} from '../utils/formatters.js';

const e = React.createElement;

export const AdminDashboardPage = ({
  currentUser,
  onLogout,
  onSelectListing,
  onNavigateHome
}) => {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'ads' | 'settings'
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalAds: 0,
    activeAds: 0,
    soldAds: 0,
    suspendedUsers: 0
  });
  const [summaryError, setSummaryError] = useState('');

  // Users tab state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersLoading, setUsersLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Ads tab state
  const [ads, setAds] = useState([]);
  const [adSearch, setAdSearch] = useState('');
  const [adStatus, setAdStatus] = useState('');
  const [adFilterUser, setAdFilterUser] = useState(null); // { id, name }
  const [adsPage, setAdsPage] = useState(1);
  const [adsTotalPages, setAdsTotalPages] = useState(1);
  const [adsLoading, setAdsLoading] = useState(false);
  const [editingAd, setEditingAd] = useState(null);

  // Settings & Logs tab state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [logs, setLogs] = useState([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsTotalPages, setLogsTotalPages] = useState(1);

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const loadSummary = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const data = await adminGetSummary();
      if (data.summary) setSummary(data.summary);
      setSummaryError('');
    } catch (err) {
      setSummaryError(err.message || 'Unable to load admin summary.');
    }
  }, [isSuperAdmin]);

  const loadUsers = useCallback(async () => {
    if (!isSuperAdmin) return;
    setUsersLoading(true);
    try {
      const data = await adminGetUsers({
        page: usersPage,
        limit: 10,
        search: userSearch.trim(),
        status: userStatus
      });
      setUsers(data.users || []);
      setUsersTotalPages(data.totalPages || 1);
    } catch {
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, [isSuperAdmin, usersPage, userSearch, userStatus]);

  const loadAds = useCallback(async () => {
    if (!isSuperAdmin) return;
    setAdsLoading(true);
    try {
      const data = await adminGetAds({
        page: adsPage,
        limit: 10,
        search: adSearch.trim(),
        status: adStatus,
        userId: adFilterUser?.id || ''
      });
      setAds(data.ads || []);
      setAdsTotalPages(data.totalPages || 1);
    } catch {
      setAds([]);
    } finally {
      setAdsLoading(false);
    }
  }, [isSuperAdmin, adsPage, adSearch, adStatus, adFilterUser]);

  const loadLogs = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const data = await adminGetLogs({ page: logsPage, limit: 12 });
      setLogs(data.logs || []);
      setLogsTotalPages(data.totalPages || 1);
    } catch {
      setLogs([]);
    }
  }, [isSuperAdmin, logsPage]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
  }, [activeTab, loadUsers]);

  useEffect(() => {
    if (activeTab === 'ads') loadAds();
  }, [activeTab, loadAds]);

  useEffect(() => {
    if (activeTab === 'settings') loadLogs();
  }, [activeTab, loadLogs]);

  if (!isSuperAdmin) {
    return e('div', { className: 'max-w-lg mx-auto px-4 py-16 text-center' },
      e('div', { className: 'bg-[#0C1220] border border-red-500/30 rounded-2xl p-8' },
        e(Icon, { name: 'Shield', className: 'w-10 h-10 text-red-400 mx-auto mb-3' }),
        e('h2', { className: 'font-display font-bold text-xl text-white mb-2' }, 'Restricted Area'),
        e('p', { className: 'text-sm text-slate-400 mb-5' }, 'Only the authorized primary Super Admin account can access this dashboard.'),
        e('button', {
          type: 'button',
          onClick: onNavigateHome,
          className: 'px-5 py-2 rounded-lg bg-[#0052FF] text-white text-sm font-bold'
        }, 'Go to Home Page')
      )
    );
  }

  const refreshAll = () => {
    loadSummary();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'ads') loadAds();
    if (activeTab === 'settings') loadLogs();
  };

  // User Actions
  const handleToggleSuspendUser = async u => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      await adminEditUser({ userId: u.id, status: nextStatus });
      refreshAll();
    } catch (err) {
      alert(err.message || 'Could not update account status.');
    }
  };

  const handleSaveUserEdit = async ev => {
    ev.preventDefault();
    try {
      await adminEditUser({
        userId: editingUser.id,
        name: editingUser.name,
        phone: editingUser.phone,
        college_name: editingUser.college_name
      });
      setEditingUser(null);
      refreshAll();
    } catch (err) {
      alert(err.message || 'Failed to update user.');
    }
  };

  const handleDeleteUser = async u => {
    if (!window.confirm(`Permanently delete user "${u.name}" (${u.email}) and ALL their posted advertisements & images? This cannot be undone.`)) {
      return;
    }
    try {
      await adminDeleteTarget({ target: 'user', id: u.id });
      refreshAll();
    } catch (err) {
      alert(err.message || 'Could not delete user.');
    }
  };

  // Ad Actions
  const handleUpdateAdStatus = async (ad, status) => {
    try {
      await adminEditAd({ adId: ad.id, status });
      refreshAll();
    } catch (err) {
      alert(err.message || 'Could not update advertisement.');
    }
  };

  const handleSaveAdEdit = async ev => {
    ev.preventDefault();
    try {
      await adminEditAd({
        adId: editingAd.id,
        title: editingAd.title,
        price: Number(editingAd.price) || 0,
        category: editingAd.category,
        condition: editingAd.condition,
        campus: editingAd.campus,
        hostel: editingAd.hostel,
        description: editingAd.description,
        status: editingAd.status
      });
      setEditingAd(null);
      refreshAll();
    } catch (err) {
      alert(err.message || 'Failed to update advertisement.');
    }
  };

  const handleDeleteAd = async ad => {
    if (!window.confirm(`Permanently delete advertisement "${ad.title}" and remove its image file from cloud storage?`)) {
      return;
    }
    try {
      await adminDeleteTarget({ target: 'ad', id: ad.id });
      refreshAll();
    } catch (err) {
      alert(err.message || 'Could not delete advertisement.');
    }
  };

  // Admin Password Change
  const handleAdminPasswordSubmit = async ev => {
    ev.preventDefault();
    setPwError('');
    setPwMsg('');
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    try {
      await changeUserPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg('Super Admin password updated securely.');
      loadLogs();
    } catch (err) {
      setPwError(err.message || 'Password update failed.');
    }
  };

  const statCards = [
    { label: 'Total Users', value: summary.totalUsers, accent: 'text-white' },
    { label: 'Total Advertisements', value: summary.totalAds, accent: 'text-blue-400' },
    { label: 'Active Advertisements', value: summary.activeAds, accent: 'text-[#CCFF00]' },
    { label: 'Sold Products', value: summary.soldAds, accent: 'text-amber-300' },
    { label: 'Suspended Accounts', value: summary.suspendedUsers, accent: 'text-red-400' }
  ];

  return e('div', { className: 'page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12' },
    // Top Admin Header
    e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-2xl p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4' },
      e('div', { className: 'flex items-center gap-3' },
        e('div', { className: 'w-11 h-11 rounded-xl bg-[#0052FF] text-white flex items-center justify-center flex-shrink-0' },
          e(Icon, { name: 'Shield', className: 'w-6 h-6' })
        ),
        e('div', null,
          e('div', { className: 'flex items-center gap-2' },
            e('h1', { className: 'font-display font-bold text-xl sm:text-2xl text-white' }, 'Admin Dashboard'),
            e('span', { className: 'px-2 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[10px] font-extrabold uppercase' }, 'SUPER ADMIN')
          ),
          e('p', { className: 'text-xs text-slate-400 mt-0.5' }, currentUser.email)
        )
      ),
      e('div', { className: 'flex items-center gap-2' },
        e('button', {
          type: 'button',
          onClick: onNavigateHome,
          className: 'px-3.5 py-2 rounded-lg bg-[#060911] border border-[#1A2640] hover:border-[#0052FF] text-xs font-bold text-white'
        }, 'View Marketplace'),
        e('button', {
          type: 'button',
          onClick: onLogout,
          className: 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 text-xs font-bold'
        },
          e(Icon, { name: 'LogOut', className: 'w-4 h-4' }),
          'Logout'
        )
      )
    ),

    summaryError ? e('div', { className: 'mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300' }, summaryError) : null,

    // 5 Required Metric Cards
    e('div', { className: 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6' },
      statCards.map(card =>
        e('div', { key: card.label, className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-4' },
          e('div', { className: 'text-xs text-slate-400 font-medium mb-1' }, card.label),
          e('div', { className: `text-2xl font-extrabold ${card.accent}` }, card.value)
        )
      )
    ),

    // Simple Navigation Tabs
    e('div', { className: 'flex items-center gap-2 border-b border-[#1A2640] mb-6 overflow-x-auto no-scrollbar' },
      [
        { id: 'users', label: 'All Users' },
        { id: 'ads', label: 'All Advertisements' },
        { id: 'settings', label: 'Admin Settings' }
      ].map(tab =>
        e('button', {
          key: tab.id,
          type: 'button',
          onClick: () => setActiveTab(tab.id),
          className: `px-4 py-2.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === tab.id
              ? 'border-[#CCFF00] text-[#CCFF00]'
              : 'border-transparent text-slate-400 hover:text-white'
          }`
        }, tab.label)
      )
    ),

    // TAB 1: ALL USERS
    activeTab === 'users' ? e('div', { className: 'space-y-4' },
      e('div', { className: 'flex flex-col sm:flex-row gap-3' },
        e('input', {
          type: 'text',
          value: userSearch,
          onChange: ev => {
            setUserSearch(ev.target.value);
            setUsersPage(1);
          },
          placeholder: 'Search users by name, email, phone, or college...',
          className: 'flex-1 bg-[#0C1220] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3.5 py-2 text-sm text-white outline-none'
        }),
        e('select', {
          value: userStatus,
          onChange: ev => {
            setUserStatus(ev.target.value);
            setUsersPage(1);
          },
          className: 'bg-[#0C1220] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
        },
          e('option', { value: '' }, 'All Status'),
          e('option', { value: 'active' }, 'Active Only'),
          e('option', { value: 'suspended' }, 'Suspended Only')
        )
      ),

      usersLoading ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl h-48 animate-pulse' })
        : users.length === 0 ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-8 text-center text-sm text-slate-400' }, 'No registered users matched your query.')
        : e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl overflow-x-auto' },
            e('table', { className: 'w-full text-left border-collapse text-xs sm:text-sm' },
              e('thead', null,
                e('tr', { className: 'border-b border-[#1A2640] text-slate-400 text-xs' },
                  e('th', { className: 'p-3.5 font-semibold' }, 'User'),
                  e('th', { className: 'p-3.5 font-semibold' }, 'Phone & College'),
                  e('th', { className: 'p-3.5 font-semibold' }, 'Registered'),
                  e('th', { className: 'p-3.5 font-semibold' }, 'Status'),
                  e('th', { className: 'p-3.5 font-semibold' }, 'Ads'),
                  e('th', { className: 'p-3.5 font-semibold text-right' }, 'Actions')
                )
              ),
              e('tbody', null,
                users.map(u => {
                  const isPrimaryAdmin = u.role === 'SUPER_ADMIN';
                  return e('tr', { key: u.id, className: 'border-b border-[#1A2640]/70 hover:bg-[#060911]/50' },
                    e('td', { className: 'p-3.5' },
                      e('div', { className: 'font-bold text-white flex items-center gap-1.5' },
                        u.name,
                        isPrimaryAdmin ? e('span', { className: 'px-1.5 py-0.5 rounded bg-[#0052FF] text-[10px] text-white' }, 'SUPER ADMIN') : null
                      ),
                      e('div', { className: 'text-xs text-slate-400' }, u.email)
                    ),
                    e('td', { className: 'p-3.5 text-slate-300' },
                      e('div', null, u.phone || '—'),
                      e('div', { className: 'text-xs text-slate-400' }, u.college_name || '—')
                    ),
                    e('td', { className: 'p-3.5 text-xs text-slate-400' },
                      u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN') : '—'
                    ),
                    e('td', { className: 'p-3.5' },
                      e('span', {
                        className: `px-2 py-0.5 rounded text-[11px] font-bold uppercase ${getStatusBadgeClass(u.status || 'active')}`
                      }, u.status || 'active')
                    ),
                    e('td', { className: 'p-3.5 font-bold text-white' }, u.adsCount || 0),
                    e('td', { className: 'p-3.5 text-right' },
                      e('div', { className: 'inline-flex items-center gap-1.5 flex-wrap justify-end' },
                        e('button', {
                          type: 'button',
                          onClick: () => {
                            setAdFilterUser({ id: u.id, name: u.name });
                            setAdsPage(1);
                            setActiveTab('ads');
                          },
                          className: 'px-2.5 py-1 rounded bg-[#060911] border border-[#1A2640] text-xs text-slate-200 hover:border-[#0052FF]'
                        }, 'Ads'),
                        e('button', {
                          type: 'button',
                          onClick: () => setEditingUser({ ...u }),
                          className: 'px-2.5 py-1 rounded bg-[#0052FF] text-xs font-bold text-white'
                        }, 'Edit'),
                        !isPrimaryAdmin ? e('button', {
                          type: 'button',
                          onClick: () => handleToggleSuspendUser(u),
                          className: `px-2.5 py-1 rounded text-xs font-bold ${
                            u.status === 'suspended'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`
                        }, u.status === 'suspended' ? 'Activate' : 'Suspend') : null,
                        !isPrimaryAdmin ? e('button', {
                          type: 'button',
                          onClick: () => handleDeleteUser(u),
                          className: 'px-2.5 py-1 rounded bg-red-500/20 text-red-300 text-xs font-bold'
                        }, 'Delete') : null
                      )
                    )
                  );
                })
              )
            )
          ),

      usersTotalPages > 1 ? e('div', { className: 'flex items-center justify-center gap-3 pt-2' },
        e('button', {
          type: 'button',
          disabled: usersPage <= 1,
          onClick: () => setUsersPage(p => Math.max(1, p - 1)),
          className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
        }, 'Previous'),
        e('span', { className: 'text-xs text-slate-400' }, `Page ${usersPage} of ${usersTotalPages}`),
        e('button', {
          type: 'button',
          disabled: usersPage >= usersTotalPages,
          onClick: () => setUsersPage(p => Math.min(usersTotalPages, p + 1)),
          className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
        }, 'Next')
      ) : null
    ) : null,

    // TAB 2: ALL ADVERTISEMENTS
    activeTab === 'ads' ? e('div', { className: 'space-y-4' },
      e('div', { className: 'flex flex-col sm:flex-row gap-3 items-stretch sm:items-center' },
        e('input', {
          type: 'text',
          value: adSearch,
          onChange: ev => {
            setAdSearch(ev.target.value);
            setAdsPage(1);
          },
          placeholder: 'Search ads by title, description, college, or spot...',
          className: 'flex-1 bg-[#0C1220] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3.5 py-2 text-sm text-white outline-none'
        }),
        e('select', {
          value: adStatus,
          onChange: ev => {
            setAdStatus(ev.target.value);
            setAdsPage(1);
          },
          className: 'bg-[#0C1220] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
        },
          e('option', { value: '' }, 'All Status'),
          e('option', { value: 'active' }, 'Active'),
          e('option', { value: 'sold' }, 'Sold'),
          e('option', { value: 'hidden' }, 'Hidden')
        ),
        adFilterUser ? e('button', {
          type: 'button',
          onClick: () => {
            setAdFilterUser(null);
            setAdsPage(1);
          },
          className: 'px-3 py-2 rounded-lg bg-[#0052FF]/20 border border-[#0052FF]/40 text-xs font-bold text-blue-200 whitespace-nowrap'
        }, `Seller: ${adFilterUser.name} ×`) : null
      ),

      adsLoading ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl h-48 animate-pulse' })
        : ads.length === 0 ? e('div', { className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-8 text-center text-sm text-slate-400' }, 'No advertisements found.')
        : e('div', { className: 'space-y-3' },
            ads.map(ad =>
              e('div', {
                key: ad.id,
                className: 'bg-[#0C1220] border border-[#1A2640] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4'
              },
                e('div', { className: 'flex items-start gap-4 flex-1 min-w-0' },
                  e('img', {
                    src: ad.image_url || FALLBACK_LISTING_IMAGE,
                    alt: ad.title,
                    onError: handleListingImageError,
                    onClick: () => onSelectListing(ad),
                    className: 'w-20 h-20 rounded-lg object-cover bg-[#060911] cursor-pointer flex-shrink-0 border border-[#1A2640]'
                  }),
                  e('div', { className: 'min-w-0 flex-1' },
                    e('div', { className: 'flex items-center gap-2 flex-wrap mb-1' },
                      e('span', {
                        className: `px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getStatusBadgeClass(ad.status)}`
                      }, ad.status),
                      e('span', { className: 'text-xs font-bold text-[#CCFF00]' }, formatPrice(ad.price)),
                      e('span', { className: 'text-xs text-slate-400' }, formatCampusTag(ad.campus))
                    ),
                    e('h3', {
                      onClick: () => onSelectListing(ad),
                      className: 'font-bold text-white text-sm sm:text-base truncate cursor-pointer hover:text-blue-400'
                    }, ad.title),
                    e('p', { className: 'text-xs text-slate-400 mt-1 line-clamp-1' }, ad.description),
                    ad.seller ? e('p', { className: 'text-xs text-blue-300 mt-1' },
                      `Seller: ${ad.seller.name} (${ad.seller.email}${ad.seller.phone ? ` • ${ad.seller.phone}` : ''})`
                    ) : null
                  )
                ),

                e('div', { className: 'flex items-center gap-2 flex-wrap' },
                  e('button', {
                    type: 'button',
                    onClick: () => setEditingAd({ ...ad }),
                    className: 'px-3 py-1.5 rounded-lg bg-[#0052FF] text-white text-xs font-bold'
                  }, 'Edit'),
                  ad.status === 'hidden'
                    ? e('button', {
                        type: 'button',
                        onClick: () => handleUpdateAdStatus(ad, 'active'),
                        className: 'px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold'
                      }, 'Restore')
                    : e('button', {
                        type: 'button',
                        onClick: () => handleUpdateAdStatus(ad, 'hidden'),
                        className: 'px-3 py-1.5 rounded-lg bg-slate-600/30 text-slate-200 text-xs font-bold'
                      }, 'Hide'),
                  ad.status !== 'sold'
                    ? e('button', {
                        type: 'button',
                        onClick: () => handleUpdateAdStatus(ad, 'sold'),
                        className: 'px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold'
                      }, 'Mark Sold')
                    : e('button', {
                        type: 'button',
                        onClick: () => handleUpdateAdStatus(ad, 'active'),
                        className: 'px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold'
                      }, 'Mark Active'),
                  e('button', {
                    type: 'button',
                    onClick: () => handleDeleteAd(ad),
                    className: 'px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold'
                  }, 'Delete')
                )
              )
            ),

            adsTotalPages > 1 ? e('div', { className: 'flex items-center justify-center gap-3 pt-2' },
              e('button', {
                type: 'button',
                disabled: adsPage <= 1,
                onClick: () => setAdsPage(p => Math.max(1, p - 1)),
                className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
              }, 'Previous'),
              e('span', { className: 'text-xs text-slate-400' }, `Page ${adsPage} of ${adsTotalPages}`),
              e('button', {
                type: 'button',
                disabled: adsPage >= adsTotalPages,
                onClick: () => setAdsPage(p => Math.min(adsTotalPages, p + 1)),
                className: 'px-3 py-1.5 rounded-lg bg-[#0C1220] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
              }, 'Next')
            ) : null
          )
    ) : null,

    // TAB 3: ADMIN SETTINGS & AUDIT LOG
    activeTab === 'settings' ? e('div', { className: 'grid grid-cols-1 lg:grid-cols-12 gap-6' },
      e('div', { className: 'lg:col-span-5 bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6 h-fit' },
        e('h2', { className: 'font-display font-bold text-lg text-white mb-1' }, 'Super Admin Password'),
        e('p', { className: 'text-xs text-slate-400 mb-4' },
          'Update password for primary Super Admin (pulianil72@gmail.com). Stored only as a secure salted hash.'
        ),
        pwError ? e('div', { className: 'mb-3 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300' }, pwError) : null,
        pwMsg ? e('div', { className: 'mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300' }, pwMsg) : null,
        e('form', { onSubmit: handleAdminPasswordSubmit, className: 'space-y-3' },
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
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Confirm New Password'),
            e('input', {
              type: 'password',
              required: true,
              minLength: 6,
              value: confirmPassword,
              onChange: ev => setConfirmPassword(ev.target.value),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('button', {
            type: 'submit',
            className: 'w-full py-2.5 rounded-lg bg-[#CCFF00] text-[#060911] font-extrabold text-xs'
          }, 'Update Super Admin Password')
        )
      ),

      e('div', { className: 'lg:col-span-7 bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6' },
        e('h2', { className: 'font-display font-bold text-lg text-white mb-4' }, 'Administrator Action Log'),
        logs.length === 0
          ? e('p', { className: 'text-sm text-slate-400' }, 'No admin actions logged yet.')
          : e('div', { className: 'space-y-2.5' },
              logs.map(log =>
                e('div', { key: log.id, className: 'bg-[#060911] border border-[#1A2640] rounded-lg p-3 flex items-start justify-between gap-3 text-xs' },
                  e('div', null,
                    e('span', { className: 'font-bold text-[#CCFF00] mr-2' }, log.action),
                    e('span', { className: 'text-slate-300' }, log.details || `${log.target_type} ${log.target_id}`)
                  ),
                  e('span', { className: 'text-slate-500 flex-shrink-0' },
                    log.created_at ? new Date(log.created_at).toLocaleString('en-IN') : ''
                  )
                )
              ),
              logsTotalPages > 1 ? e('div', { className: 'flex items-center justify-center gap-3 pt-2' },
                e('button', {
                  type: 'button',
                  disabled: logsPage <= 1,
                  onClick: () => setLogsPage(p => Math.max(1, p - 1)),
                  className: 'px-3 py-1 rounded bg-[#060911] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
                }, 'Prev'),
                e('span', { className: 'text-xs text-slate-400' }, `Page ${logsPage} of ${logsTotalPages}`),
                e('button', {
                  type: 'button',
                  disabled: logsPage >= logsTotalPages,
                  onClick: () => setLogsPage(p => Math.min(logsTotalPages, p + 1)),
                  className: 'px-3 py-1 rounded bg-[#060911] border border-[#1A2640] disabled:opacity-40 text-xs text-white'
                }, 'Next')
              ) : null
            )
      )
    ) : null,

    // Modal: Edit User
    editingUser ? e('div', {
      className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4',
      onClick: ev => { if (ev.target === ev.currentTarget) setEditingUser(null); }
    },
      e('div', { className: 'w-full max-w-md bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6' },
        e('h3', { className: 'font-display font-bold text-lg text-white mb-4' }, `Edit User (${editingUser.email})`),
        e('form', { onSubmit: handleSaveUserEdit, className: 'space-y-3' },
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Full Name'),
            e('input', {
              type: 'text',
              required: true,
              value: editingUser.name || '',
              onChange: ev => setEditingUser({ ...editingUser, name: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Phone'),
            e('input', {
              type: 'tel',
              value: editingUser.phone || '',
              onChange: ev => setEditingUser({ ...editingUser, phone: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'College Name'),
            e('input', {
              type: 'text',
              value: editingUser.college_name || '',
              onChange: ev => setEditingUser({ ...editingUser, college_name: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', { className: 'flex justify-end gap-2 pt-2' },
            e('button', {
              type: 'button',
              onClick: () => setEditingUser(null),
              className: 'px-4 py-2 rounded-lg border border-[#1A2640] text-xs font-semibold text-slate-300'
            }, 'Cancel'),
            e('button', {
              type: 'submit',
              className: 'px-4 py-2 rounded-lg bg-[#CCFF00] text-[#060911] text-xs font-extrabold'
            }, 'Save Changes')
          )
        )
      )
    ) : null,

    // Modal: Edit Advertisement
    editingAd ? e('div', {
      className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4',
      onClick: ev => { if (ev.target === ev.currentTarget) setEditingAd(null); }
    },
      e('div', { className: 'w-full max-w-lg bg-[#0C1220] border border-[#1A2640] rounded-2xl p-6 max-h-[90vh] overflow-y-auto' },
        e('h3', { className: 'font-display font-bold text-lg text-white mb-4' }, 'Edit Advertisement'),
        e('form', { onSubmit: handleSaveAdEdit, className: 'space-y-3' },
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Title'),
            e('input', {
              type: 'text',
              required: true,
              value: editingAd.title || '',
              onChange: ev => setEditingAd({ ...editingAd, title: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Price (₹)'),
              e('input', {
                type: 'number',
                min: 0,
                value: editingAd.price ?? 0,
                onChange: ev => setEditingAd({ ...editingAd, price: ev.target.value }),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              })
            ),
            e('div', null,
              e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Status'),
              e('select', {
                value: editingAd.status || 'active',
                onChange: ev => setEditingAd({ ...editingAd, status: ev.target.value }),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              },
                e('option', { value: 'active' }, 'active'),
                e('option', { value: 'sold' }, 'sold'),
                e('option', { value: 'hidden' }, 'hidden')
              )
            )
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Category'),
              e('select', {
                value: editingAd.category || CATEGORIES[0].id,
                onChange: ev => setEditingAd({ ...editingAd, category: ev.target.value }),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              }, CATEGORIES.map(c => e('option', { key: c.id, value: c.id }, c.name)))
            ),
            e('div', null,
              e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'College'),
              e('select', {
                value: editingAd.campus || CAMPUSES[0].id,
                onChange: ev => setEditingAd({ ...editingAd, campus: ev.target.value }),
                className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
              },
                CAMPUSES.map(c => e('option', { key: c.id, value: c.id }, c.name)),
                e('option', { value: 'all-campuses' }, 'All Colleges')
              )
            )
          ),
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Pickup Spot'),
            e('input', {
              type: 'text',
              value: editingAd.hostel || '',
              onChange: ev => setEditingAd({ ...editingAd, hostel: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', null,
            e('label', { className: 'block text-xs text-slate-300 mb-1' }, 'Description'),
            e('textarea', {
              rows: 3,
              value: editingAd.description || '',
              onChange: ev => setEditingAd({ ...editingAd, description: ev.target.value }),
              className: 'w-full bg-[#060911] border border-[#1A2640] rounded-lg px-3 py-2 text-sm text-white outline-none resize-none'
            })
          ),
          e('div', { className: 'flex justify-end gap-2 pt-2' },
            e('button', {
              type: 'button',
              onClick: () => setEditingAd(null),
              className: 'px-4 py-2 rounded-lg border border-[#1A2640] text-xs font-semibold text-slate-300'
            }, 'Cancel'),
            e('button', {
              type: 'submit',
              className: 'px-4 py-2 rounded-lg bg-[#CCFF00] text-[#060911] text-xs font-extrabold'
            }, 'Save Advertisement')
          )
        )
      )
    ) : null
  );
};
