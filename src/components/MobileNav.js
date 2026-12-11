import React from 'react';
import { Icon } from './Icons.js';

const e = React.createElement;

export const MobileNav = ({ currentRoute, onNavigate, currentUser, unreadCount = 0, onOpenAuth, onLogout }) => {
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  return e('nav', {
    className: 'md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#060911]/95 backdrop-blur-md border-t border-[#1A2640] px-2 py-2'
  },
    e('div', { className: 'flex items-center justify-around' },
      e('button', {
        type: 'button',
        onClick: () => onNavigate('home'),
        className: `relative flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold ${
          currentRoute === 'home' ? 'text-[#CCFF00]' : 'text-slate-400'
        }`
      },
        e(Icon, { name: 'Building2', className: 'w-5 h-5' }),
        e('span', null, 'Home'),
        unreadCount > 0 ? e('span', {
          className: 'absolute top-0.5 right-1 w-2 h-2 rounded-full bg-[#CCFF00]'
        }) : null
      ),

      e('button', {
        type: 'button',
        onClick: () => onNavigate('post'),
        className: `flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold ${
          currentRoute === 'post' ? 'text-[#CCFF00]' : 'text-slate-400'
        }`
      },
        e(Icon, { name: 'PlusCircle', className: 'w-5 h-5' }),
        e('span', null, 'Sell')
      ),

      e('button', {
        type: 'button',
        onClick: () => {
          if (isSuperAdmin) onNavigate('admin');
          else if (currentUser) onNavigate('my-ads');
          else onOpenAuth('login');
        },
        className: `relative flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold ${
          currentRoute === 'admin' || currentRoute === 'my-ads' ? 'text-[#CCFF00]' : 'text-slate-400'
        }`
      },
        e(Icon, { name: isSuperAdmin ? 'Shield' : 'Tag', className: 'w-5 h-5' }),
        e('span', null, isSuperAdmin ? 'Admin' : 'My Ads'),
        !isSuperAdmin && unreadCount > 0 ? e('span', {
          className: 'absolute top-0.5 right-1 px-1 rounded-full bg-[#CCFF00] text-[#060911] text-[9px] font-black leading-tight'
        }, unreadCount) : null
      ),

      currentUser
        ? e('button', {
            type: 'button',
            onClick: onLogout,
            className: 'flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold text-slate-400 hover:text-red-400'
          },
            e(Icon, { name: 'LogOut', className: 'w-5 h-5' }),
            e('span', null, 'Logout')
          )
        : e('button', {
            type: 'button',
            onClick: () => onOpenAuth('login'),
            className: 'flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold text-slate-400'
          },
            e(Icon, { name: 'User', className: 'w-5 h-5' }),
            e('span', null, 'Login')
          )
    )
  );
};
