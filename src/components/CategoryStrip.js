import React from 'react';
import { Icon } from './Icons.js';
import { CATEGORIES } from '../seedData.js';

const e = React.createElement;

export const CategoryStrip = ({ activeCategory, onSelectCategory }) => {
  return e('div', { className: 'bg-[#0C1220] border-b border-[#1A2640]' },
    e('div', { className: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar' },
      e('button', {
        type: 'button',
        onClick: () => onSelectCategory('all'),
        className: `flex-shrink-0 text-xs font-bold px-4 py-1.5 rounded-full border transition-all ${
          activeCategory === 'all'
            ? 'bg-[#0052FF] text-white border-[#3874FF] shadow-md shadow-[#0052FF]/30'
            : 'bg-[#060911] text-slate-300 border-[#1A2640] hover:border-[#0052FF] hover:text-white'
        }`
      }, 'All Items'),

      CATEGORIES.map(cat =>
        e('button', {
          key: cat.id,
          type: 'button',
          onClick: () => onSelectCategory(cat.id),
          className: `flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all ${
            activeCategory === cat.id
              ? 'bg-[#CCFF00] text-[#060911] border-[#CCFF00] font-extrabold shadow-md shadow-[#CCFF00]/25'
              : 'bg-[#060911] text-slate-300 border-[#1A2640] hover:border-[#0052FF] hover:text-white'
          }`
        },
          e(Icon, { name: cat.icon, className: 'w-3.5 h-3.5' }),
          e('span', null, cat.name)
        )
      )
    )
  );
};
