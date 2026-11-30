import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';

const e = React.createElement;

export const Footer = ({ onNavigate, onSelectCategory }) => {
  const campus = store.selectedCampus;
  const activeCount = store.getListingsForCampus({}).length;

  return e('div', { className: "max-w-7xl w-full mx-auto px-4 pb-24 md:pb-10" },
    e('footer', { className: "bg-gradient-to-t from-[#04060C] to-[#0C1220] border border-[#1A2640] text-stone-300 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden" },
      e('div', { className: "absolute -top-20 -right-20 w-56 h-56 bg-[#0052FF]/15 rounded-full blur-3xl pointer-events-none" }),

      e('div', { className: "grid grid-cols-1 md:grid-cols-4 gap-6 text-xs relative z-10" },
        
        /* Brand + Creator + Contact Us Card */
        e('div', { className: "space-y-3" },
          e('div', { className: "flex items-center gap-2" },
            e('div', { className: "w-8 h-8 rounded-xl bg-[#0052FF] flex items-center justify-center text-[#CCFF00] font-display font-black text-lg shadow-md" }, 'SS'),
            e('span', { className: "font-display font-black text-xl text-white" }, 'Student', e('span', { className: "text-[#CCFF00]" }, 'Shop'))
          ),
          e('p', { className: "text-stone-400 text-[11px] leading-relaxed" },
            'Hyperlocal classifieds network for Indian engineering college campuses. Buy, sell, rent, and trade safely with verified peers.'
          ),
          e('div', { className: "p-3 rounded-xl bg-[#060911] border border-[#1A2640] space-y-1.5" },
            e('div', { className: "text-[10px] font-bold uppercase tracking-wider text-blue-400" }, 'Developer & Contact Us'),
            e('div', { className: "font-bold text-white text-xs flex items-center gap-1.5" },
              e(Icon, { name: "User", className: "w-3.5 h-3.5 text-[#CCFF00]" }),
              e('span', null, 'Puli Anil Babu')
            ),
            e('a', {
              href: "mailto:pulianil72@gmail.com",
              className: "text-[11px] font-semibold text-[#CCFF00] hover:underline flex items-center gap-1.5 break-all"
            },
              e(Icon, { name: "Mail", className: "w-3.5 h-3.5 text-[#3874FF] shrink-0" }),
              e('span', null, 'pulianil72@gmail.com')
            )
          )
        ),

        /* Marketplace Quick Links */
        e('div', null,
          e('h4', { className: "font-bold text-[#CCFF00] uppercase tracking-wider mb-2.5" }, 'Marketplace Drops'),
          e('ul', { className: "space-y-2 text-stone-400" },
            e('li', null, e('button', { onClick: () => { onSelectCategory('books-notes'); onNavigate('browse'); }, className: "hover:text-white transition-colors cursor-pointer" }, 'Books & Notes')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('calci-drafters'); onNavigate('browse'); }, className: "hover:text-white transition-colors cursor-pointer" }, 'Calci & Drafters')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('cycles'); onNavigate('browse'); }, className: "hover:text-white transition-colors cursor-pointer" }, 'Cycles & Transport')),
            e('li', null, e('button', { onClick: () => { onSelectCategory('hostel-essentials'); onNavigate('browse'); }, className: "hover:text-white transition-colors cursor-pointer" }, 'Hostel Essentials'))
          )
        ),

        /* Campus Portals */
        e('div', null,
          e('h4', { className: "font-bold text-[#CCFF00] uppercase tracking-wider mb-2.5" }, 'Campus Portals'),
          e('ul', { className: "space-y-2 text-stone-400" },
            e('li', null, e('button', { onClick: () => onNavigate('roommates'), className: "hover:text-white transition-colors cursor-pointer" }, 'Roommate Finder')),
            e('li', null, e('button', { onClick: () => onNavigate('lost-found'), className: "hover:text-white transition-colors cursor-pointer" }, 'Lost & Found')),
            e('li', null, e('button', { onClick: () => onNavigate('services'), className: "hover:text-white transition-colors cursor-pointer" }, 'Peer Tutoring & CAD')),
            e('li', null, e('button', { onClick: () => onNavigate('post'), className: "hover:text-white transition-colors cursor-pointer" }, 'Post Free Ad (Verified OTP)'))
          )
        ),

        /* Verified Campus & Contact Support */
        e('div', { className: "space-y-3" },
          e('h4', { className: "font-bold text-blue-400 uppercase tracking-wider" }, 'Verified Campus Hub'),
          e('div', { className: "p-3 rounded-xl bg-[#060911] border border-[#1A2640] space-y-1" },
            e('div', { className: "font-bold text-white text-xs" }, campus.fullName),
            e('div', { className: "text-[10px] text-stone-400" }, `${campus.city} Campus Hub`),
            e('div', { className: "text-[10px] text-[#CCFF00] font-semibold pt-1" }, `● ${activeCount} Active Listings Synced`)
          ),
          e('a', {
            href: "mailto:pulianil72@gmail.com",
            className: "w-full inline-flex items-center justify-center gap-2 bg-[#0052FF]/20 hover:bg-[#0052FF]/35 border border-[#0052FF]/60 hover:border-[#CCFF00] text-white px-3 py-2 rounded-xl text-[11px] font-bold transition-all shimmer-btn"
          },
            e(Icon, { name: "Mail", className: "w-3.5 h-3.5 text-[#CCFF00]" }),
            e('span', null, 'Contact Support')
          )
        )
      ),

      /* Bottom Legal / Owner Strip */
      e('div', { className: "pt-4 border-t border-[#1A2640] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-stone-400 relative z-10" },
        e('span', null, '© 2026 Student Shop • Created by ', e('strong', { className: "text-white" }, 'Puli Anil Babu')),
        e('a', { href: "mailto:pulianil72@gmail.com", className: "text-[#CCFF00] hover:underline font-medium" }, 'Contact Us: pulianil72@gmail.com')
      )
    )
  );
};
