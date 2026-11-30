import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';
import { CAMPUSES } from '../seedData.js';

const e = React.createElement;

export const Header = ({ 
  activeRoute, 
  onNavigate, 
  searchQuery = '', 
  onSearchChange,
  onSearchSubmit,
  onOpenAuthModal
}) => {
  const [currentCampus, setCurrentCampus] = React.useState(store.selectedCampus);
  const [currentHostel, setCurrentHostel] = React.useState(store.selectedHostel);
  const [user, setUser] = React.useState(store.currentUser);
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const [showCampusDropdown, setShowCampusDropdown] = React.useState(false);
  const [localSearch, setLocalSearch] = React.useState(searchQuery);

  React.useEffect(() => {
    return store.subscribe(() => {
      setCurrentCampus(store.selectedCampus);
      setCurrentHostel(store.selectedHostel);
      setUser(store.currentUser);
    });
  }, []);

  React.useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const handleCampusSelect = (campusId) => {
    store.setCampus(campusId);
    setShowCampusDropdown(false);
    if (onNavigate && activeRoute !== 'browse' && activeRoute !== 'home') {
      onNavigate('home');
    }
  };

  const handleHostelChange = (evt) => {
    store.setHostel(evt.target.value);
  };

  const handleSearchSubmitForm = (evt) => {
    evt.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(localSearch);
    }
  };

  return e('header', { className: "bg-[#090E1A]/95 backdrop-blur-md text-white sticky top-0 z-40 border-b border-[#1A2640] shadow-2xl" },
    
    /* Top Micro Notification Strip */
    e('div', { className: "bg-[#060911] border-b border-[#1A2640] px-4 py-1.5 text-center text-xs text-blue-300 font-semibold flex items-center justify-center gap-2" },
      e('span', { className: "w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse" }),
      '⚡ Hyperlocal Campus Marketplace • Meet on Campus • Verified Students Only'
    ),

    e('div', { className: "max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center gap-3" },
      
      /* Logo + Campus Selector */
      e('div', { className: "flex items-center justify-between w-full md:w-auto gap-4 shrink-0" },
        e('div', { 
          onClick: () => onNavigate('home'), 
          className: "flex items-center gap-2.5 cursor-pointer group" 
        },
          e('div', { className: "w-10 h-10 rounded-xl bg-gradient-to-br from-[#0052FF] to-[#0C1220] border border-[#3874FF] flex items-center justify-center text-[#CCFF00] font-display font-black text-xl shadow-lg shadow-[#0052FF]/20 group-hover:scale-105 transition-transform" }, 'SS'),
          e('div', null,
            e('span', { className: "font-display font-extrabold text-2xl tracking-tight text-white group-hover:text-[#CCFF00] transition-colors" },
              'Student ', e('span', { className: "text-[#CCFF00]" }, 'Shop')
            ),
            e('span', { className: "block text-[10px] text-blue-400 font-sans tracking-wider uppercase font-bold" },
              `● ${currentCampus.name} Hub`
            )
          )
        ),

        /* Campus Selector Dropdown */
        e('div', { className: "relative" },
          e('button', {
            onClick: () => setShowCampusDropdown(!showCampusDropdown),
            className: "flex items-center gap-1.5 bg-[#0C1220] hover:bg-[#111A2E] text-stone-200 px-3 py-1.5 rounded-xl border border-[#1A2640] hover:border-[#0052FF] text-xs font-semibold transition-all shadow-xs"
          },
            e(Icon, { name: "Building2", className: "w-3.5 h-3.5 text-[#3874FF]" }),
            e('span', { className: "max-w-[120px] truncate" }, currentCampus.name),
            e(Icon, { name: "ChevronDown", className: "w-3.5 h-3.5 text-stone-400" })
          ),
          showCampusDropdown && e('div', { className: "absolute top-full left-0 mt-1 w-64 bg-[#0C1220] text-stone-200 rounded-xl shadow-2xl border border-[#1A2640] py-2 z-50 animate-in fade-in duration-150" },
            e('div', { className: "px-3 py-1 text-[11px] font-bold text-stone-400 uppercase tracking-wider" }, 'Select Engineering College'),
            CAMPUSES.map(c => 
              e('button', {
                key: c.id,
                onClick: () => handleCampusSelect(c.id),
                className: `w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[#0052FF]/20 transition-colors ${c.id === currentCampus.id ? 'font-bold text-white bg-[#0052FF]/30' : 'text-stone-300'}`
              },
                e('div', null,
                  e('div', { className: "font-semibold text-white" }, c.name),
                  e('div', { className: "text-[11px] text-stone-400" }, `${c.fullName} • ${c.city}`)
                ),
                c.id === currentCampus.id && e(Icon, { name: "CheckCircle2", className: "w-4 h-4 text-[#CCFF00]" })
              )
            )
          )
        )
      ),

      /* Search Bar */
      e('form', { 
        onSubmit: handleSearchSubmitForm,
        className: "flex-1 w-full flex items-center bg-[#0C1220] rounded-xl border border-[#1A2640] overflow-hidden focus-within:border-[#3874FF] focus-within:ring-2 focus-within:ring-[#0052FF]/30 shadow-md transition-all"
      },
        e('div', { className: "hidden sm:flex items-center px-2.5 py-1 bg-[#060911] border-r border-[#1A2640]" },
          e(Icon, { name: "MapPin", className: "w-3.5 h-3.5 text-[#3874FF] mr-1.5" }),
          e('select', {
            value: currentHostel,
            onChange: handleHostelChange,
            className: "bg-transparent text-stone-300 text-xs font-medium focus:outline-none cursor-pointer pr-1"
          },
            e('option', { value: "All Hostels", className: "bg-[#0C1220] text-white" }, 'All Campus Spots'),
            currentCampus.hostels.map(h => e('option', { key: h, value: h, className: "bg-[#0C1220] text-white" }, h))
          )
        ),
        e('div', { className: "flex-1 flex items-center px-3 py-2 text-white" },
          e(Icon, { name: "Search", className: "w-4 h-4 text-stone-400 mr-2 shrink-0" }),
          e('input', {
            type: "text",
            value: localSearch,
            onChange: (evt) => {
              setLocalSearch(evt.target.value);
              if (onSearchChange) onSearchChange(evt.target.value);
            },
            placeholder: "Find books, calci, drafters, cycles, roommates...",
            className: "w-full bg-transparent text-white placeholder:text-stone-500 text-xs sm:text-sm focus:outline-none"
          })
        ),
        e('button', {
          type: "submit",
          className: "bg-[#0052FF] hover:bg-[#2563EB] text-white px-4 py-2.5 text-xs font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer"
        }, 'Search')
      ),

      /* User Actions */
      e('div', { className: "flex items-center gap-2 shrink-0 self-end md:self-auto" },
        e('button', {
          onClick: () => {
            if (!user) onOpenAuthModal();
            else onNavigate('favorites');
          },
          className: `p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors border border-[#1A2640] ${activeRoute === 'favorites' ? 'bg-[#0052FF]/30 text-[#CCFF00] border-[#0052FF]' : 'bg-[#0C1220] hover:bg-[#111A2E] text-stone-300'}`,
          title: "Saved listings"
        },
          e(Icon, { name: "Heart", className: "w-4 h-4 text-rose-400" }),
          e('span', { className: "hidden lg:inline" }, 'Saved')
        ),

        user ? e('div', { className: "relative" },
          e('button', {
            onClick: () => setShowUserMenu(!showUserMenu),
            className: "flex items-center gap-2 bg-[#0C1220] hover:bg-[#111A2E] p-1.5 pl-2.5 rounded-xl border border-[#1A2640] hover:border-[#0052FF] text-xs transition-colors"
          },
            e('img', { src: user.avatar, alt: user.name || user.email, className: "w-6 h-6 rounded-full object-cover border border-[#CCFF00]" }),
            e('span', { className: "font-semibold text-white max-w-[140px] sm:max-w-[180px] truncate" }, user.name || user.email),
            e(Icon, { name: "ChevronDown", className: "w-3.5 h-3.5 text-stone-400" })
          ),
          showUserMenu && e('div', { className: "absolute right-0 top-full mt-1 w-56 bg-[#0C1220] text-stone-200 rounded-xl shadow-2xl border border-[#1A2640] py-2 z-50 animate-in fade-in" },
            e('div', { className: "px-3 py-2 border-b border-[#1A2640]" },
              e('div', { className: "font-bold text-white text-xs truncate" }, user.name || user.email),
              e('div', { className: "text-[11px] text-stone-400 truncate" }, user.email),
              e('div', { className: "text-[10px] text-[#CCFF00] font-semibold mt-0.5" }, `${user.hostel} Hostel • ${user.year}`)
            ),
            e('button', {
              onClick: () => { setShowUserMenu(false); onNavigate('my-ads'); },
              className: "w-full text-left px-3 py-2 text-xs font-medium text-stone-300 hover:bg-[#111A2E] hover:text-white flex items-center gap-2"
            },
              e(Icon, { name: "Tag", className: "w-4 h-4 text-[#3874FF]" }),
              'My Posted Ads'
            ),
            e('button', {
              onClick: () => { setShowUserMenu(false); onNavigate('favorites'); },
              className: "w-full text-left px-3 py-2 text-xs font-medium text-stone-300 hover:bg-[#111A2E] hover:text-white flex items-center gap-2"
            },
              e(Icon, { name: "Heart", className: "w-4 h-4 text-rose-400" }),
              'Saved Favorites'
            ),
            e('button', {
              onClick: () => {
                setShowUserMenu(false);
                store.logout();
                onNavigate('home');
              },
              className: "w-full text-left px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 border-t border-[#1A2640]"
            },
              e(Icon, { name: "LogOut", className: "w-4 h-4" }),
              'Sign Out'
            )
          )
        ) : e('button', {
          onClick: onOpenAuthModal,
          className: "px-3 py-2 rounded-xl bg-[#0C1220] hover:bg-[#111A2E] text-stone-200 text-xs font-semibold transition-colors border border-[#1A2640] hover:border-[#0052FF]"
        }, 'Log In'),

        /* + SELL Button with Acid Lime Glow and Shimmer Animation */
        e('button', {
          onClick: () => {
            if (!user) onOpenAuthModal();
            else onNavigate('post');
          },
          className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/25 hover:shadow-[#CCFF00]/40 transition-all transform active:scale-95 shimmer-btn cursor-pointer uppercase tracking-wider"
        },
          e(Icon, { name: "PlusCircle", className: "w-4 h-4 stroke-[3]" }),
          e('span', null, '+ SELL')
        )
      )
    )
  );
};
