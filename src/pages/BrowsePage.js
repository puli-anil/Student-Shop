import React from 'react';
import { Icon } from '../components/Icons.js';
import { ListingCard } from '../components/ListingCard.js';
import { CATEGORIES } from '../seedData.js';
import { store } from '../store.js';

const e = React.createElement;

export const BrowsePage = ({ 
  selectedCategory = 'all', 
  onSelectCategory, 
  searchQuery = '', 
  onSelectListing,
  onOpenAuthModal
}) => {
  const [, setStoreTick] = React.useState(0);
  React.useEffect(() => {
    return store.subscribe(() => setStoreTick(t => t + 1));
  }, []);

  const campus = store.selectedCampus;

  const [kind, setKind] = React.useState('all');
  const [condition, setCondition] = React.useState('all');
  const [hostel, setHostel] = React.useState('all');
  const [minPrice, setMinPrice] = React.useState('');
  const [maxPrice, setMaxPrice] = React.useState('');
  const [sort, setSort] = React.useState('newest');
  const [showMobileFilters, setShowMobileFilters] = React.useState(false);

  const filters = {
    category: selectedCategory,
    kind,
    condition,
    hostel,
    minPrice,
    maxPrice,
    sort,
    query: searchQuery
  };

  const listings = store.getListingsForCampus(filters);

  const clearFilters = () => {
    onSelectCategory('all');
    setKind('all');
    setCondition('all');
    setHostel('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
  };

  const selectClass = "w-full bg-[#060911] border border-[#1A2640] text-white rounded-xl px-3 py-2 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all cursor-pointer";
  const optionClass = "bg-[#0C1220] text-white";

  return e('div', { className: "space-y-6 pb-12 page-enter" },
    
    /* Top Header Bar */
    e('div', { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0C1220] border border-[#1A2640] p-5 rounded-2xl shadow-xl relative overflow-hidden" },
      e('div', { className: "absolute -top-12 -right-12 w-36 h-36 bg-[#0052FF]/15 rounded-full blur-2xl pointer-events-none" }),
      e('div', { className: "relative z-10" },
        e('h1', { className: "font-display font-black text-2xl text-white flex items-center gap-2" },
          e('span', { className: "w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse" }),
          searchQuery ? `Search results for "${searchQuery}"` : 'Browse Campus Listings'
        ),
        e('p', { className: "text-xs text-stone-400 mt-1" },
          'Showing ', e('strong', { className: "text-[#CCFF00]" }, listings.length), ' active ads in ', e('strong', { className: "text-blue-400" }, campus.name)
        )
      ),

      e('div', { className: "flex items-center gap-2 self-end sm:self-auto relative z-10" },
        e('button', {
          onClick: () => setShowMobileFilters(!showMobileFilters),
          className: "md:hidden flex items-center gap-1.5 bg-[#060911] border border-[#1A2640] hover:border-[#0052FF] text-white px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
        },
          e(Icon, { name: "SlidersHorizontal", className: "w-4 h-4 text-[#CCFF00]" }),
          e('span', null, 'Filters')
        ),

        e('div', { className: "flex items-center gap-1.5 bg-[#060911] border border-[#1A2640] px-3 py-2 rounded-xl text-xs" },
          e('span', { className: "text-stone-400 font-medium" }, 'Sort:'),
          e('select', {
            value: sort,
            onChange: (evt) => setSort(evt.target.value),
            className: "bg-transparent font-bold text-[#CCFF00] focus:outline-none cursor-pointer"
          },
            e('option', { value: "newest", className: optionClass }, 'Featured & Newest'),
            e('option', { value: "price-low", className: optionClass }, 'Price: Low to High'),
            e('option', { value: "price-high", className: optionClass }, 'Price: High to Low')
          )
        )
      )
    ),

    /* Grid Layout */
    e('div', { className: "grid grid-cols-1 md:grid-cols-4 gap-6" },
      
      /* Sidebar Filters */
      e('aside', { className: `md:block space-y-5 ${showMobileFilters ? 'block animate-in' : 'hidden'} bg-[#0C1220] border border-[#1A2640] p-5 rounded-2xl shadow-xl h-fit` },
        e('div', { className: "flex items-center justify-between pb-3 border-b border-[#1A2640]" },
          e('div', { className: "flex items-center gap-2 font-display font-bold text-base text-white" },
            e(Icon, { name: "Filter", className: "w-4 h-4 text-[#3874FF]" }),
            e('span', null, 'Filter Listings')
          ),
          e('button', {
            onClick: clearFilters,
            className: "text-[11px] text-[#CCFF00] hover:underline font-bold cursor-pointer"
          }, 'Reset All')
        ),

        /* Category Filter */
        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Category'),
          e('select', {
            value: selectedCategory,
            onChange: (evt) => onSelectCategory(evt.target.value),
            className: selectClass
          },
            e('option', { value: "all", className: optionClass }, 'All Categories'),
            CATEGORIES.map(cat => e('option', { key: cat.id, value: cat.id, className: optionClass }, cat.name))
          )
        ),

        /* Listing Kind Filter */
        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Listing Kind'),
          e('div', { className: "grid grid-cols-2 gap-1.5" },
            [
              { id: 'all', label: 'All' },
              { id: 'marketplace', label: 'Items' },
              { id: 'roommate', label: 'Roommates' },
              { id: 'lostfound', label: 'Lost & Found' },
              { id: 'service', label: 'Services' }
            ].map(k => 
              e('button', {
                key: k.id,
                onClick: () => setKind(k.id),
                className: `px-2 py-2 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${kind === k.id ? 'bg-[#CCFF00] text-[#060911] border-[#CCFF00] font-black shadow-md shadow-[#CCFF00]/20' : 'bg-[#060911] hover:bg-[#111A2E] text-stone-300 border-[#1A2640] hover:border-[#0052FF]'}`
              }, k.label)
            )
          )
        ),

        /* Campus Spot Filter */
        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Campus Spot / Location'),
          e('select', {
            value: hostel,
            onChange: (evt) => setHostel(evt.target.value),
            className: selectClass
          },
            e('option', { value: "all", className: optionClass }, `All Spots in ${campus.name}`),
            campus.hostels.map(h => e('option', { key: h, value: h, className: optionClass }, h))
          )
        ),

        /* Condition Filter */
        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Condition'),
          e('select', {
            value: condition,
            onChange: (evt) => setCondition(evt.target.value),
            className: selectClass
          },
            e('option', { value: "all", className: optionClass }, 'Any Condition'),
            e('option', { value: "Brand new", className: optionClass }, 'Brand New'),
            e('option', { value: "Like new", className: optionClass }, 'Like New'),
            e('option', { value: "Good", className: optionClass }, 'Good Condition'),
            e('option', { value: "Fair", className: optionClass }, 'Fair / Usable')
          )
        ),

        /* Price Range */
        e('div', { className: "space-y-2" },
          e('label', { className: "block text-xs font-bold text-stone-300 uppercase tracking-wider" }, 'Price Range (₹)'),
          e('div', { className: "flex items-center gap-2" },
            e('input', {
              type: "number",
              placeholder: "Min ₹",
              value: minPrice,
              onChange: (evt) => setMinPrice(evt.target.value),
              className: "w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl px-2.5 py-2 text-xs focus:border-[#3874FF] focus:outline-none"
            }),
            e('span', { className: "text-stone-500 text-xs" }, '-'),
            e('input', {
              type: "number",
              placeholder: "Max ₹",
              value: maxPrice,
              onChange: (evt) => setMaxPrice(evt.target.value),
              className: "w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl px-2.5 py-2 text-xs focus:border-[#3874FF] focus:outline-none"
            })
          )
        )
      ),

      /* Listings Grid */
      e('main', { className: "md:col-span-3 space-y-4" },
        listings.length === 0 ? e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl p-12 text-center space-y-4 shadow-xl animate-in" },
          e('div', { className: "w-16 h-16 rounded-2xl bg-[#060911] border border-[#1A2640] text-[#3874FF] flex items-center justify-center mx-auto animate-float" },
            e(Icon, { name: "Search", className: "w-8 h-8" })
          ),
          e('h3', { className: "font-display font-bold text-xl text-white" }, 'No matching campus ads'),
          e('p', { className: "text-xs text-stone-400 max-w-sm mx-auto" },
            `We couldn't find any listings matching your selected filters in ${campus.name}. Try broadening your search.`
          ),
          e('button', {
            onClick: clearFilters,
            className: "bg-[#0052FF] hover:bg-[#2563EB] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-lg shadow-[#0052FF]/30 transition-all shimmer-btn cursor-pointer"
          }, 'Clear All Filters')
        ) : e('div', { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" },
          listings.map(listing => 
            e(ListingCard, {
              key: listing.id,
              listing,
              onSelect: onSelectListing,
              onFavoriteClick: onOpenAuthModal
            })
          )
        )
      )

    )
  );
};
