import React, { useState, useEffect, useRef } from 'react';
import { Search, Bell, X, Loader, Settings, LogOut } from 'lucide-react';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import { store } from '../lib/store';
import Logo from './Logo';

export default function TopNav({ onShowClick, onSearch, onLogoClick }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop');
  const searchRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    
    const loadProfile = () => {
      const p = store.getUserProfile();
      if (p && p.avatar) setUserAvatar(p.avatar);
    };
    loadProfile();
    
    window.addEventListener('storage', loadProfile);
    window.addEventListener('profileUpdated', loadProfile);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('storage', loadProfile);
      window.removeEventListener('profileUpdated', loadProfile);
    };
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length > 2) {
        setIsSearching(true);
        setShowDropdown(true);
        const data = await api.searchShows(query);
        setResults(data.slice(0, 8)); // Limit to top 8 results for dropdown
        setIsSearching(false);
      } else {
        setResults([]);
        setShowDropdown(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  return (
    <header className="sticky top-0 right-0 w-full z-40 bg-gradient-to-b from-background via-background/90 to-transparent flex items-center justify-between px-container-mobile md:px-container-desktop pt-8 pb-4 backdrop-blur-sm gap-4">
      
      {/* Mobile Logo (Hidden when search is open on mobile) */}
      {!isMobileSearchOpen && (
        <div className="md:hidden flex-shrink-0 cursor-pointer" onClick={onLogoClick}>
          <Logo iconSize={24} textClass="text-xl" />
        </div>
      )}

      {/* Search Bar - Centered on Desktop, Full Width on Mobile when open */}
      <div className={`flex-1 flex justify-center w-full relative ${isMobileSearchOpen ? 'block' : 'hidden md:flex'}`} ref={searchRef}>
        <div className={`relative w-full max-w-lg glass-panel flex items-center px-4 py-2 transition-all ${showDropdown ? 'rounded-t-2xl border-b border-white/5' : 'rounded-full focus-within:ring-2 focus-within:ring-primary focus-within:border-primary'}`}>
          
          {/* Mobile Back/Close Search Button */}
          {isMobileSearchOpen && (
            <button 
              onClick={() => { setIsMobileSearchOpen(false); setQuery(''); setResults([]); setShowDropdown(false); }}
              className="md:hidden text-on-surface-variant hover:text-white mr-3 flex-shrink-0"
            >
              <X size={20} />
            </button>
          )}

          {!isMobileSearchOpen && (
            <Search size={20} className="text-on-surface-variant mr-3 flex-shrink-0" />
          )}
          <input
            className="w-full bg-transparent border-none text-on-surface text-sm focus:ring-0 placeholder:text-on-surface-variant/50 font-body outline-none" 
            placeholder="Dizi veya film ara..." 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (query.length > 2) setShowDropdown(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.length > 2 && onSearch) {
                setShowDropdown(false);
                onSearch(query);
              }
            }}
          />
          {query.length > 0 && (
            <button 
              onClick={() => { setQuery(''); setResults([]); setShowDropdown(false); }}
              className="ml-2 text-on-surface-variant hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Search Dropdown */}
        {showDropdown && (
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-full max-w-lg bg-surface/95 backdrop-blur-xl border border-white/10 rounded-b-2xl shadow-2xl overflow-hidden z-50">
            {isSearching ? (
              <div className="flex items-center justify-center p-8 text-on-surface-variant">
                <Loader size={24} className="animate-spin text-primary" />
              </div>
            ) : results.length > 0 ? (
              <ul className="max-h-[60vh] overflow-y-auto hide-scrollbar">
                {results.map((item) => (
                  <li 
                    key={item.id} 
                    className="p-3 border-b border-white/5 hover:bg-white/5 cursor-pointer flex items-center gap-4 transition-colors group"
                    onClick={() => {
                      if (onShowClick) onShowClick(item.id, item.type);
                      setShowDropdown(false);
                      setQuery('');
                    }}
                  >
                    <img 
                      src={item.poster} 
                      alt={item.title} 
                      className="w-12 h-16 object-cover rounded-md shadow-md group-hover:shadow-glow transition-all"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-white truncate">{item.title}</h4>
                      <p className="text-xs text-tertiary font-label uppercase tracking-widest mt-1">
                        {item.type === 'movie' ? 'Sinema Filmi' : 'Dizi'} • {item.release_date}
                      </p>
                    </div>
                  </li>
                ))}
                
                {results.length === 8 && onSearch && (
                  <div 
                    className="p-4 bg-white/5 text-center border-t border-white/10 hover:bg-white/10 cursor-pointer text-sm font-bold text-primary transition-colors flex items-center justify-center gap-2"
                    onClick={() => {
                      setShowDropdown(false);
                      onSearch(query);
                    }}
                  >
                    <Search size={16} />
                    "{query}" için tüm sonuçları gör
                  </div>
                )}
              </ul>
            ) : (
              <div className="p-6 text-center text-on-surface-variant text-sm">
                "{query}" için sonuç bulunamadı.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Icons */}
      <div className={`flex items-center gap-4 md:gap-6 ml-2 md:ml-6 flex-shrink-0 ${isMobileSearchOpen ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Mobile Search Toggle */}
        <button 
          onClick={() => setIsMobileSearchOpen(true)}
          className="md:hidden flex items-center justify-center w-10 h-10 text-on-surface-variant hover:text-white transition-colors"
        >
          <Search size={24} />
        </button>

        <div className="relative" ref={profileRef}>
          <div 
            onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            className="w-10 h-10 rounded-full overflow-hidden border border-white/10 cursor-pointer hover:border-primary transition-colors bg-surface-container-high"
          >
            <img 
              alt="User profile" 
              className="w-full h-full object-cover" 
              src={userAvatar} 
            />
          </div>

          {showProfileDropdown && (
            <div className="absolute top-full right-0 mt-3 w-48 bg-surface-container-high/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-glass overflow-hidden z-50 animate-fade-in-up" style={{ animationDuration: '0.2s' }}>
              <div className="p-2">
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-on-surface hover:bg-white/10 transition-colors">
                  <Settings size={18} className="text-on-surface-variant" />
                  Ayarlar
                </button>
                <div className="h-px bg-white/10 my-1 w-full mx-auto" />
                <button 
                  onClick={async () => {
                    await supabase.auth.signOut();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-secondary hover:bg-secondary/15 transition-colors group"
                >
                  <LogOut size={18} className="text-secondary/70 group-hover:text-secondary transition-colors" />
                  Çıkış Yap
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
