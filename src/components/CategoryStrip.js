import React from 'react';
import { Icon } from './Icons.js';
import { CATEGORIES } from '../seedData.js';

const e = React.createElement;

export const CategoryStrip = ({ activeCategory, onSelectCategory }) => {
  return e('div', { className: "bg-[#070B14] border-b border-[#1A2640] shadow-md sticky top-[108px] sm:top-[68px] z-30 overflow-x-auto no-scrollbar py-2.5 px-4" },
    e('div', { className: "max-w-7xl mx-auto flex items-center gap-2 min-w-max" },
      
      e('button', {
        onClick: () => onSelectCategory('all'),
        className: `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 border cursor-pointer ${
          !activeCategory || activeCategory === 'all'
            ? 'bg-[#CCFF00] text-[#060911] border-[#CCFF00] shadow-md shadow-[#CCFF00]/25'
            : 'bg-[#0C1220] hover:bg-[#111A2E] text-stone-300 hover:text-white border-[#1A2640] hover:border-[#0052FF]'
        }`
      },
        e(Icon, { name: "SlidersHorizontal", className: "w-3.5 h-3.5" }),
        e('span', null, 'All Items')
      ),

      CATEGORIES.map(cat => {
        const isSelected = activeCategory === cat.id;
        return e('button', {
          key: cat.id,
          onClick: () => onSelectCategory(cat.id),
          className: `flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 border cursor-pointer ${
            isSelected
              ? 'bg-[#CCFF00] text-[#060911] border-[#CCFF00] font-black shadow-md shadow-[#CCFF00]/25'
              : 'bg-[#0C1220] hover:bg-[#111A2E] text-stone-300 hover:text-white border-[#1A2640] hover:border-[#0052FF]'
          }`
        },
          e(Icon, { name: cat.icon, className: `w-3.5 h-3.5 ${isSelected ? 'text-[#060911]' : 'text-[#3874FF]'}` }),
          e('span', null, cat.name)
        );
      })
    )
  );
};
