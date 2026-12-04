import React from 'react';
import { Icon } from './Icons.js';
import { CAMPUSES } from '../seedData.js';

const e = React.createElement;

export const Header = ({
  selectedCampus,
  onCampusChange,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  currentUser,
  onOpenAuth,
  onLogout
}) => {
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const activeCampusName = CAMPUSES.find(c => c.id === selectedCampus)?.name || 'All Colleges';

  return e('header', { className: 'sticky top-0 z-40 bg-[#090E1A]/95 backdrop-blur-md border-b border-[#1A2640] shadow-2xl' },
    // Top Campus Status Strip
    e('div', { className: 'bg-[#060911] border-b border-[#1A2640] px-4 py-1.5 text-center text-xs text-blue-300 font-semibold flex items-center justify-center gap-2' },
      e('span', { className: 'w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse glow-acid' }),
      'Hyperlocal Campus Marketplace • Meet on Campus • Email-Verified Students'
    ),

    e('div', { className: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 flex-wrap' },
      // Brand + Campus Filter
      e('div', { className: 'flex items-center gap-3' },
        e('button', {
          type: 'button',
          onClick: () => onNavigate('home'),
          className: 'flex items-center gap-2.5 text-left group'
        },
          e('div', {
            className: 'w-10 h-10 rounded-xl bg-gradient-to-br from-[#0052FF] to-[#0C1220] border border-[#3874FF] flex items-center justify-center text-[#CCFF00] font-display font-black text-lg shadow-lg shadow-[#0052FF]/25 group-hover:scale-105 transition-transform'
          }, 'SS'),
          e('div', null,
            e('div', { className: 'font-display font-extrabold text-xl sm:text-2xl leading-none text-white group-hover:text-[#CCFF00] transition-colors tracking-tight' },
              'Student ', e('span', { className: 'text-[#CCFF00]' }, 'Shop')
            ),
            e('span', { className: 'block text-[10px] text-blue-400 font-sans tracking-wider uppercase font-bold mt-0.5 hidden sm:block' },
              `● ${activeCampusName} Hub`
            )
          )
        ),

        e('div', { className: 'hidden sm:flex items-center bg-[#0C1220] hover:bg-[#111A2E] border border-[#1A2640] hover:border-[#0052FF] rounded-xl px-3 py-2 ml-2 transition-colors' },
          e(Icon, { name: 'Building2', className: 'w-3.5 h-3.5 text-[#3874FF] mr-1.5 flex-shrink-0' }),
          e('select', {
            'aria-label': 'Filter by college',
            value: selectedCampus,
            onChange: ev => {
              onCampusChange(ev.target.value);
              onNavigate('home');
            },
            className: 'bg-transparent text-xs font-semibold text-white outline-none cursor-pointer pr-1'
          },
            e('option', { value: 'all', className: 'bg-[#0C1220]' }, 'All Colleges'),
            CAMPUSES.map(c => e('option', { key: c.id, value: c.id, className: 'bg-[#0C1220]' }, c.name))
          )
        )
      ),

      // Search Bar
      e('form', {
        onSubmit: ev => {
          ev.preventDefault();
          onSearchSubmit();
        },
        className: 'order-3 sm:order-2 w-full sm:w-auto sm:flex-1 max-w-md flex items-center bg-[#0C1220] border border-[#1A2640] focus-within:border-[#0052FF] focus-within:glow-cobalt rounded-xl overflow-hidden transition-all'
      },
        e('div', { className: 'pl-3 text-slate-400' }, e(Icon, { name: 'Search', className: 'w-4 h-4' })),
        e('input', {
          type: 'text',
          value: searchQuery,
          onChange: ev => onSearchChange(ev.target.value),
          placeholder: 'Search books, calculators, cycles...',
          className: 'w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none'
        }),
        searchQuery ? e('button', {
          type: 'button',
          onClick: () => onSearchChange(''),
          className: 'px-2.5 text-slate-400 hover:text-white',
          title: 'Clear search'
        }, e(Icon, { name: 'X', className: 'w-4 h-4' })) : null
      ),

      // Actions
      e('div', { className: 'order-2 sm:order-3 flex items-center gap-2' },
        isSuperAdmin
          ? e('button', {
              type: 'button',
              onClick: () => onNavigate('admin'),
              className: 'flex items-center gap-1.5 bg-[#0052FF] hover:bg-[#2563EB] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl shadow-lg shadow-[#0052FF]/30 transition-all hover:-translate-y-0.5'
            },
              e(Icon, { name: 'Shield', className: 'w-4 h-4' }),
              e('span', null, 'Admin')
            )
          : null,

        e('button', {
          type: 'button',
          onClick: () => onNavigate('post'),
          className: 'flex items-center gap-1.5 bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] text-xs sm:text-sm font-black px-4 py-2 rounded-xl shadow-lg shadow-[#CCFF00]/20 hover:-translate-y-0.5 transition-all shimmer-btn'
        },
          e(Icon, { name: 'Plus', className: 'w-4 h-4' }),
          e('span', null, 'Post Ad')
        ),

        currentUser
          ? e(React.Fragment, null,
              e('button', {
                type: 'button',
                onClick: () => onNavigate('my-ads'),
                className: 'hidden md:flex items-center gap-1.5 bg-[#0C1220] hover:border-[#0052FF] border border-[#1A2640] text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl transition-colors'
              },
                e(Icon, { name: 'User', className: 'w-4 h-4 text-[#CCFF00]' }),
                e('span', { className: 'max-w-[90px] truncate' }, currentUser.name.split(' ')[0])
              ),
              e('button', {
                type: 'button',
                onClick: onLogout,
                title: 'Logout',
                className: 'flex items-center gap-1 bg-[#0C1220] hover:border-red-500/50 border border-[#1A2640] text-slate-300 hover:text-red-400 text-xs font-semibold px-3 py-2 rounded-xl transition-colors'
              },
                e(Icon, { name: 'LogOut', className: 'w-4 h-4' }),
                e('span', { className: 'hidden lg:inline' }, 'Logout')
              )
            )
          : e('button', {
              type: 'button',
              onClick: () => onOpenAuth('login'),
              className: 'flex items-center gap-1.5 bg-[#0C1220] hover:bg-[#111A2E] hover:border-[#0052FF] border border-[#1A2640] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition-all'
            },
              e(Icon, { name: 'User', className: 'w-4 h-4 text-[#CCFF00]' }),
              e('span', null, 'Login')
            )
      )
    )
  );
};
