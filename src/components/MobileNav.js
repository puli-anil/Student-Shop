import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';

const e = React.createElement;

export const MobileNav = ({ activeRoute, onNavigate, onOpenAuthModal }) => {
  const [user, setUser] = React.useState(store.currentUser);

  React.useEffect(() => {
    return store.subscribe(() => setUser(store.currentUser));
  }, []);

  return e('div', { className: "md:hidden fixed bottom-0 left-0 right-0 bg-[#090E1A]/95 backdrop-blur-md border-t border-[#1A2640] shadow-2xl z-40 px-3 py-1.5 flex items-center justify-around" },
    
    e('button', {
      onClick: () => onNavigate('home'),
      className: `flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${activeRoute === 'home' ? 'text-[#CCFF00] font-bold' : 'text-stone-400 hover:text-white'}`
    },
      e(Icon, { name: "Building2", className: `w-5 h-5 ${activeRoute === 'home' ? 'text-[#CCFF00]' : ''}` }),
      e('span', null, 'Home')
    ),

    e('button', {
      onClick: () => onNavigate('browse'),
      className: `flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${activeRoute === 'browse' ? 'text-[#CCFF00] font-bold' : 'text-stone-400 hover:text-white'}`
    },
      e(Icon, { name: "Search", className: `w-5 h-5 ${activeRoute === 'browse' ? 'text-[#CCFF00]' : ''}` }),
      e('span', null, 'Browse')
    ),

    e('button', {
      onClick: () => {
        if (!user) onOpenAuthModal();
        else onNavigate('post');
      },
      className: "flex flex-col items-center -mt-5 cursor-pointer group"
    },
      e('div', { className: "w-12 h-12 rounded-full bg-[#CCFF00] border-4 border-[#060911] flex items-center justify-center text-[#060911] shadow-lg glow-acid active:scale-95 transition-transform shimmer-btn" },
        e(Icon, { name: "PlusCircle", className: "w-7 h-7 stroke-[2.5]" })
      ),
      e('span', { className: "text-[10px] font-black text-[#CCFF00] mt-0.5 tracking-wide" }, 'Sell')
    ),

    e('button', {
      onClick: () => {
        if (!user) onOpenAuthModal();
        else onNavigate('favorites');
      },
      className: `flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${activeRoute === 'favorites' ? 'text-[#CCFF00] font-bold' : 'text-stone-400 hover:text-white'}`
    },
      e(Icon, { name: "Heart", className: `w-5 h-5 ${activeRoute === 'favorites' ? 'text-rose-500 fill-rose-500' : ''}` }),
      e('span', null, 'Saved')
    ),

    e('button', {
      onClick: () => {
        if (!user) onOpenAuthModal();
        else onNavigate('my-ads');
      },
      className: `flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${activeRoute === 'my-ads' ? 'text-[#CCFF00] font-bold' : 'text-stone-400 hover:text-white'}`
    },
      e(Icon, { name: "User", className: `w-5 h-5 ${activeRoute === 'my-ads' ? 'text-[#3874FF]' : ''}` }),
      e('span', null, 'My Ads')
    )
  );
};
