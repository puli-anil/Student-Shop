import React from 'react';
import { Icon } from './Icons.js';

const e = React.createElement;

export const Footer = ({ onNavigate, onSelectCategory, currentUser, onOpenAuth }) => {
  return e('footer', { className: 'bg-[#0C1220] border-t border-[#1A2640] mt-16 py-10 pb-24 md:pb-10' },
    e('div', { className: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8' },
      e('div', null,
        e('div', { className: 'flex items-center gap-2.5 mb-3' },
          e('div', { className: 'w-9 h-9 rounded-xl bg-gradient-to-br from-[#0052FF] to-[#0C1220] border border-[#3874FF] text-[#CCFF00] font-display font-black flex items-center justify-center shadow-lg shadow-[#0052FF]/20' },
            'SS'
          ),
          e('span', { className: 'font-display font-bold text-lg text-white' },
            'Student ', e('span', { className: 'text-[#CCFF00]' }, 'Shop')
          )
        ),
        e('p', { className: 'text-xs text-slate-400 leading-relaxed' },
          'Lightweight second-hand marketplace built for college students. Buy, sell, and reuse books, calculators, cycles, and gadgets securely.'
        )
      ),

      e('div', null,
        e('h4', { className: 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-3' }, 'Quick Links'),
        e('ul', { className: 'space-y-2 text-sm text-slate-400' },
          e('li', null, e('button', { type: 'button', onClick: () => onNavigate('home'), className: 'hover:text-[#CCFF00]' }, 'Home Marketplace')),
          e('li', null, e('button', { type: 'button', onClick: () => onNavigate('post'), className: 'hover:text-[#CCFF00]' }, 'Post an Advertisement')),
          e('li', null, e('button', {
            type: 'button',
            onClick: () => currentUser ? onNavigate('my-ads') : onOpenAuth('login'),
            className: 'hover:text-[#CCFF00]'
          }, 'My Account & Ads'))
        )
      ),

      e('div', null,
        e('h4', { className: 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-3' }, 'Popular Categories'),
        e('ul', { className: 'space-y-2 text-sm text-slate-400' },
          e('li', null, e('button', { type: 'button', onClick: () => onSelectCategory('books-notes'), className: 'hover:text-white' }, 'Books & Notes')),
          e('li', null, e('button', { type: 'button', onClick: () => onSelectCategory('calci-drafters'), className: 'hover:text-white' }, 'Calci & Drafters')),
          e('li', null, e('button', { type: 'button', onClick: () => onSelectCategory('laptops-gadgets'), className: 'hover:text-white' }, 'Laptops & Gadgets')),
          e('li', null, e('button', { type: 'button', onClick: () => onSelectCategory('cycles'), className: 'hover:text-white' }, 'Cycles & Transport'))
        )
      ),

      e('div', null,
        e('h4', { className: 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-3' }, 'Contact Us'),
        e('div', { className: 'space-y-2 text-sm text-slate-300' },
          e('p', null,
            e('span', { className: 'text-xs text-slate-400 block' }, 'Administrator & Creator'),
            e('strong', { className: 'text-white' }, 'Puli Anil Babu')
          ),
          e('a', {
            href: 'mailto:pulianil72@gmail.com',
            className: 'inline-flex items-center gap-2 text-sm text-[#CCFF00] hover:underline font-medium break-all'
          },
            e(Icon, { name: 'Mail', className: 'w-4 h-4 flex-shrink-0' }),
            'pulianil72@gmail.com'
          )
        )
      )
    ),

    e('div', { className: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-[#1A2640] text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2' },
      e('span', null, `© ${new Date().getFullYear()} Student Shop. Managed by Puli Anil Babu.`),
      e('span', null, 'Email-verified campus second-hand marketplace.')
    )
  );
};
