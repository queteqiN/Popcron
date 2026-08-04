import React from 'react';
import { Home, Tv, Film, User } from 'lucide-react';

export default function MobileNav({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'home', icon: Home, label: 'Keşfet' },
    { id: 'tv', icon: Tv, label: 'Diziler' },
    { id: 'movies', icon: Film, label: 'Filmler' },
    { id: 'profile', icon: User, label: 'Profil' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 rounded-t-xl bg-surface-container-low/60 backdrop-blur-2xl border-t border-white/5 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] flex justify-around items-center px-2 py-3 pb-6" id="bottom-nav">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center transition-all active:scale-90 duration-150 px-3 py-2 rounded-xl ${
              isActive 
                ? 'text-primary bg-primary/10 shadow-glow' 
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon size={20} className={`mb-1 ${isActive ? 'fill-primary/20 text-primary' : ''}`} strokeWidth={isActive ? 2.5 : 2} />
            <span className="font-label text-[10px] uppercase tracking-widest">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
