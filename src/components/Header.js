import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './Icons.js';
import { CAMPUSES } from '../seedData.js';
import { formatTimeAgo } from '../utils/formatters.js';

const e = React.createElement;

export const Header = ({
  selectedCampus,
  onCampusChange,
  selectedHostel = 'all',
  onHostelChange,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  currentUser,
  inboxData = { unreadCount: 0, items: [] },
  onOpenThread,
  onOpenAuth,
  onLogout
}) => {
  const [showCampusDropdown, setShowCampusDropdown] = useState(false);
  const [showInboxDropdown, setShowInboxDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const campusRef = useRef(null);
  const inboxRef = useRef(null);
  const userRef = useRef(null);

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const activeCampusObj = CAMPUSES.find(c => c.id === selectedCampus);
  const activeCampusName = activeCampusObj ? activeCampusObj.name : 'All Colleges';
  const campusHostels = activeCampusObj ? activeCampusObj.hostels : [...new Set(CAMPUSES.flatMap(c => c.hostels))];
  const unreadCount = inboxData?.unreadCount || 0;
  const inboxItems = inboxData?.items || [];

  useEffect(() => {
    const closeOutside = ev => {
      if (campusRef.current && !campusRef.current.contains(ev.target)) setShowCampusDropdown(false);
      if (inboxRef.current && !inboxRef.current.contains(ev.target)) setShowInboxDropdown(false);
      if (userRef.current && !userRef.current.contains(ev.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, []);

  return e('header', { className: 'bg-[#090E1A]/95 backdrop-blur-md text-white sticky top-0 z-40 border-b border-[#1A2640] shadow-2xl' },
    // Top Velocity Status Bar
    e('div', { className: 'bg-[#060911] border-b border-[#1A2640] px-4 py-1.5 text-center text-xs text-blue-300 font-semibold flex items-center justify-center gap-2' },
      e('span', { className: 'w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse glow-acid' }),
      '⚡ Hyperlocal Campus Marketplace • Meet on Campus • Verified Students Only'
    ),

    e('div', { className: 'max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center gap-3' },
      // Brand + Campus Selector Dropdown
      e('div', { className: 'flex items-center justify-between w-full md:w-auto gap-3 shrink-0' },
        e('div', {
          onClick: () => onNavigate('home'),
          role: 'button',
          tabIndex: 0,
          onKeyDown: ev => { if (ev.key === 'Enter' || ev.key === ' ') onNavigate('home'); },
          className: 'flex items-center gap-2.5 cursor-pointer group'
        },
          e('div', {
            className: 'w-10 h-10 rounded-xl bg-gradient-to-br from-[#0052FF] to-[#0C1220] border border-[#3874FF] flex items-center justify-center text-[#CCFF00] font-display font-black text-xl shadow-lg shadow-[#0052FF]/20 group-hover:scale-105 transition-transform'
          }, 'SS'),
          e('div', null,
            e('span', { className: 'font-display font-extrabold text-2xl tracking-tight text-white group-hover:text-[#CCFF00] transition-colors' },
              'Student ', e('span', { className: 'text-[#CCFF00]' }, 'Shop')
            ),
            e('span', { className: 'block text-[10px] text-blue-400 font-sans tracking-wider uppercase font-bold' },
              `● ${activeCampusName} Hub`
            )
          )
        ),

        // Campus Dropdown
        e('div', { ref: campusRef, className: 'relative' },
          e('button', {
            type: 'button',
            onClick: () => setShowCampusDropdown(v => !v),
            className: 'flex items-center gap-1.5 bg-[#0C1220] hover:bg-[#111A2E] text-slate-200 px-3 py-2 rounded-xl border border-[#1A2640] hover:border-[#0052FF] text-xs font-semibold transition-all shadow-xs'
          },
            e(Icon, { name: 'Building2', className: 'w-3.5 h-3.5 text-[#3874FF]' }),
            e('span', { className: 'max-w-[120px] truncate' }, activeCampusName),
            e(Icon, { name: 'ChevronDown', className: 'w-3.5 h-3.5 text-slate-400' })
          ),

          showCampusDropdown ? e('div', {
            className: 'absolute top-full right-0 md:left-0 mt-1.5 w-64 bg-[#0C1220] text-slate-200 rounded-xl shadow-2xl border border-[#1A2640] py-2 z-50 modal-enter'
          },
            e('div', { className: 'px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider' }, 'Select Engineering College'),
            e('button', {
              type: 'button',
              onClick: () => {
                onCampusChange('all');
                if (onHostelChange) onHostelChange('all');
                setShowCampusDropdown(false);
                onNavigate('home');
              },
              className: `w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[#0052FF]/20 transition-colors ${
                selectedCampus === 'all' ? 'font-bold text-white bg-[#0052FF]/30' : 'text-slate-300'
              }`
            },
              e('div', null,
                e('div', { className: 'font-semibold text-white' }, 'All Colleges'),
                e('div', { className: 'text-[11px] text-slate-400' }, 'Show verified ads across all campuses')
              ),
              selectedCampus === 'all' ? e(Icon, { name: 'CheckCircle2', className: 'w-4 h-4 text-[#CCFF00]' }) : null
            ),
            CAMPUSES.map(c =>
              e('button', {
                key: c.id,
                type: 'button',
                onClick: () => {
                  onCampusChange(c.id);
                  if (onHostelChange) onHostelChange('all');
                  setShowCampusDropdown(false);
                  onNavigate('home');
                },
                className: `w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[#0052FF]/20 transition-colors ${
                  selectedCampus === c.id ? 'font-bold text-white bg-[#0052FF]/30' : 'text-slate-300'
                }`
              },
                e('div', null,
                  e('div', { className: 'font-semibold text-white' }, c.name),
                  e('div', { className: 'text-[11px] text-slate-400' }, `${c.fullName} • ${c.city}`)
                ),
                selectedCampus === c.id ? e(Icon, { name: 'CheckCircle2', className: 'w-4 h-4 text-[#CCFF00]' }) : null
              )
            )
          ) : null
        )
      ),

      // Search Bar with Campus Spot & Cobalt Search Button
      e('form', {
        onSubmit: ev => {
          ev.preventDefault();
          onSearchSubmit();
        },
        className: 'flex-1 w-full flex items-center bg-[#0C1220] rounded-xl border border-[#1A2640] overflow-hidden focus-within:border-[#3874FF] focus-within:ring-2 focus-within:ring-[#0052FF]/30 shadow-md transition-all'
      },
        e('div', { className: 'hidden sm:flex items-center px-2.5 py-1.5 bg-[#060911] border-r border-[#1A2640]' },
          e(Icon, { name: 'MapPin', className: 'w-3.5 h-3.5 text-[#3874FF] mr-1.5 shrink-0' }),
          e('select', {
            'aria-label': 'Filter by campus spot',
            value: selectedHostel,
            onChange: ev => {
              if (onHostelChange) onHostelChange(ev.target.value);
              onNavigate('home');
            },
            className: 'bg-transparent text-slate-300 text-xs font-medium focus:outline-none cursor-pointer pr-1 max-w-[130px]'
          },
            e('option', { value: 'all', className: 'bg-[#0C1220] text-white' }, 'All Campus Spots'),
            campusHostels.map(h => e('option', { key: h, value: h, className: 'bg-[#0C1220] text-white' }, h))
          )
        ),

        e('div', { className: 'flex-1 flex items-center px-3 py-2 text-white' },
          e(Icon, { name: 'Search', className: 'w-4 h-4 text-slate-400 mr-2 shrink-0' }),
          e('input', {
            type: 'text',
            value: searchQuery,
            onChange: ev => onSearchChange(ev.target.value),
            placeholder: 'Find books, calci, drafters, cycles, gadgets...',
            className: 'w-full bg-transparent text-white placeholder:text-slate-500 text-xs sm:text-sm focus:outline-none'
          }),
          searchQuery ? e('button', {
            type: 'button',
            onClick: () => onSearchChange(''),
            className: 'text-slate-400 hover:text-white ml-1',
            title: 'Clear search'
          }, e(Icon, { name: 'X', className: 'w-4 h-4' })) : null
        ),

        e('button', {
          type: 'submit',
          className: 'bg-[#0052FF] hover:bg-[#2563EB] text-white px-4 py-2.5 text-xs font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer'
        }, 'Search')
      ),

      // Right User, Notifications & + SELL Actions
      e('div', { className: 'flex items-center gap-2 shrink-0 self-end md:self-auto' },
        isSuperAdmin ? e('button', {
          type: 'button',
          onClick: () => onNavigate('admin'),
          className: 'flex items-center gap-1.5 bg-[#0052FF] hover:bg-[#2563EB] text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg shadow-[#0052FF]/30 transition-all hover:-translate-y-0.5 cursor-pointer'
        },
          e(Icon, { name: 'Shield', className: 'w-4 h-4' }),
          e('span', null, 'Admin')
        ) : null,

        // Private Messages / Notifications Inbox Dropdown (when signed in)
        currentUser ? e('div', { ref: inboxRef, className: 'relative' },
          e('button', {
            type: 'button',
            onClick: () => setShowInboxDropdown(v => !v),
            title: 'Private buyer/seller messages',
            className: `relative flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              unreadCount > 0
                ? 'bg-[#0052FF]/25 border-[#CCFF00] text-[#CCFF00] glow-acid'
                : 'bg-[#0C1220] hover:bg-[#111A2E] border-[#1A2640] hover:border-[#0052FF] text-slate-200'
            }`
          },
            e(Icon, { name: 'MessageCircle', className: 'w-4 h-4' }),
            e('span', { className: 'hidden lg:inline' }, 'Chats'),
            unreadCount > 0 ? e('span', {
              className: 'px-1.5 py-0.2 rounded-full bg-[#CCFF00] text-[#060911] text-[10px] font-black leading-tight'
            }, unreadCount) : null
          ),

          showInboxDropdown ? e('div', {
            className: 'absolute right-0 top-full mt-1.5 w-80 bg-[#0C1220] text-slate-200 rounded-2xl shadow-2xl border border-[#1A2640] py-2 z-50 modal-enter max-h-96 overflow-y-auto'
          },
            e('div', { className: 'px-4 py-2 border-b border-[#1A2640] flex items-center justify-between' },
              e('span', { className: 'text-xs font-black uppercase tracking-wider text-white' }, 'Private Ad Chats'),
              unreadCount > 0 ? e('span', { className: 'text-[10px] font-bold text-[#CCFF00]' }, `${unreadCount} Unread`) : null
            ),

            inboxItems.length === 0 ? e('div', { className: 'px-4 py-6 text-center text-xs text-slate-400' },
              'No messages yet. Ask a question on any ad or wait for buyers to message your ads.'
            ) : inboxItems.map(item =>
              e('button', {
                key: `${item.listingId}_${item.buyerId}`,
                type: 'button',
                onClick: () => {
                  setShowInboxDropdown(false);
                  if (onOpenThread) onOpenThread(item);
                },
                className: `w-full text-left px-4 py-3 hover:bg-[#111A2E] border-b border-[#1A2640]/60 transition-colors flex items-start gap-3 ${
                  item.unreadCount > 0 ? 'bg-[#0052FF]/15' : ''
                }`
              },
                e('div', { className: 'w-8 h-8 rounded-full bg-[#0052FF]/30 border border-[#3874FF]/60 text-[#CCFF00] font-bold flex items-center justify-center text-xs shrink-0 mt-0.5' },
                  (item.otherName || 'S').charAt(0).toUpperCase()
                ),
                e('div', { className: 'min-w-0 flex-1' },
                  e('div', { className: 'flex items-center justify-between gap-2' },
                    e('span', { className: 'font-bold text-white text-xs truncate' },
                      `${item.isSeller ? 'Buyer' : 'Seller'}: ${item.otherName}`
                    ),
                    item.unreadCount > 0 ? e('span', {
                      className: 'px-1.5 py-0.5 rounded bg-[#CCFF00] text-[#060911] text-[9px] font-black shrink-0'
                    }, `${item.unreadCount} NEW`) : e('span', { className: 'text-[10px] text-slate-500 shrink-0' }, formatTimeAgo(item.lastAt))
                  ),
                  e('div', { className: 'text-[11px] text-blue-300 font-semibold truncate' }, item.listingTitle),
                  e('div', { className: 'text-xs text-slate-400 truncate mt-0.5' }, item.lastMessage)
                )
              )
            )
          ) : null
        ) : null,

        currentUser ? e('div', { ref: userRef, className: 'relative' },
          e('button', {
            type: 'button',
            onClick: () => setShowUserMenu(v => !v),
            className: 'flex items-center gap-2 bg-[#0C1220] hover:bg-[#111A2E] py-1.5 px-2.5 rounded-xl border border-[#1A2640] hover:border-[#0052FF] text-xs transition-colors cursor-pointer'
          },
            e('div', { className: 'w-6 h-6 rounded-full bg-[#0052FF] text-[#CCFF00] font-black flex items-center justify-center text-[11px] border border-[#CCFF00]/60' },
              (currentUser.name || currentUser.email || 'U').charAt(0).toUpperCase()
            ),
            e('span', { className: 'font-semibold text-white max-w-[100px] truncate' }, currentUser.name || currentUser.email),
            e(Icon, { name: 'ChevronDown', className: 'w-3.5 h-3.5 text-slate-400' })
          ),

          showUserMenu ? e('div', {
            className: 'absolute right-0 top-full mt-1.5 w-56 bg-[#0C1220] text-slate-200 rounded-xl shadow-2xl border border-[#1A2640] py-2 z-50 modal-enter'
          },
            e('div', { className: 'px-3 py-2 border-b border-[#1A2640]' },
              e('div', { className: 'font-bold text-white text-xs truncate' }, currentUser.name),
              e('div', { className: 'text-[11px] text-slate-400 truncate' }, currentUser.email),
              e('div', { className: 'text-[10px] text-[#CCFF00] font-semibold mt-0.5 truncate' },
                currentUser.role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : (currentUser.college_name || 'Verified Student')
              )
            ),
            isSuperAdmin ? e('button', {
              type: 'button',
              onClick: () => { setShowUserMenu(false); onNavigate('admin'); },
              className: 'w-full text-left px-3 py-2 text-xs font-semibold text-blue-300 hover:bg-[#111A2E] flex items-center gap-2'
            },
              e(Icon, { name: 'Shield', className: 'w-4 h-4' }),
              'Admin Dashboard'
            ) : null,
            e('button', {
              type: 'button',
              onClick: () => { setShowUserMenu(false); onNavigate('my-ads'); },
              className: 'w-full text-left px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#111A2E] hover:text-white flex items-center gap-2'
            },
              e(Icon, { name: 'Tag', className: 'w-4 h-4 text-[#3874FF]' }),
              'My Posted Ads'
            ),
            e('button', {
              type: 'button',
              onClick: () => { setShowUserMenu(false); onLogout(); },
              className: 'w-full text-left px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 border-t border-[#1A2640]'
            },
              e(Icon, { name: 'LogOut', className: 'w-4 h-4' }),
              'Sign Out'
            )
          ) : null
        ) : e('button', {
          type: 'button',
          onClick: () => onOpenAuth('login'),
          className: 'px-3.5 py-2 rounded-xl bg-[#0C1220] hover:bg-[#111A2E] text-slate-200 text-xs font-semibold transition-colors border border-[#1A2640] hover:border-[#0052FF] cursor-pointer'
        }, 'Log In'),

        // Top + SELL Acid Lime CTA Button
        e('button', {
          type: 'button',
          onClick: () => onNavigate('post'),
          className: 'bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 transition-all transform hover:-translate-y-0.5 active:scale-95 shimmer-btn cursor-pointer uppercase tracking-wider'
        },
          e(Icon, { name: 'PlusCircle', className: 'w-4 h-4' }),
          e('span', null, '+ SELL')
        )
      )
    )
  );
};
