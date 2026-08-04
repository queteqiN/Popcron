import React, { useState, useEffect } from 'react';
import { Home, Tv, Film, User, Share2, Play, CheckCircle } from 'lucide-react';
import { store } from '../lib/store';
import { triggerConfetti } from '../lib/confetti';
import Logo from './Logo';

export default function Sidebar({ activeTab, setActiveTab, onShowClick, onLogoClick }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [randomList, setRandomList] = useState([]);

  useEffect(() => {
    const updateLists = () => {
      const shows = store.getUserShows() || {};
      const uncompletedTracked = Object.values(shows)
        .filter(s => s.status === 'plan_to_watch')
        .map(s => s.showData)
        .filter(Boolean);
      const shuffled = [...uncompletedTracked].sort(() => 0.5 - Math.random());
      setRandomList(shuffled.slice(0, 4));
      setRefreshKey(k => k + 1);
    };

    updateLists();
    window.addEventListener('storage', updateLists);
    return () => window.removeEventListener('storage', updateLists);
  }, []);

  const tabs = [
    { id: 'home', icon: Home, label: 'Keşfet' },
    { id: 'tv', icon: Tv, label: 'Diziler' },
    { id: 'movies', icon: Film, label: 'Filmler' },
    { id: 'profile', icon: User, label: 'Profil' },
  ];

  const showsDict = store.getUserShows() || {};
  const watchedEps = store.getWatchedEpisodes() || {};
  
  const continueWatching = Object.values(showsDict)
    .filter(s => s.showData && s.showData.type === 'tv' && s.status !== 'completed')
    .map(s => {
       const showId = s.showData.id;
       const watchedKeys = Object.keys(watchedEps).filter(k => k.startsWith(`${showId}_s`));
       let maxS = 1;
       let maxE = 0;
       watchedKeys.forEach(k => {
          const match = k.match(/_s(\d+)_e(\d+)/);
          if (match) {
             const sn = parseInt(match[1]);
             const en = parseInt(match[2]);
             if (sn > maxS || (sn === maxS && en > maxE)) {
                maxS = sn;
                maxE = en;
             }
          }
       });
       
       let nextS = maxS;
       let nextE = maxE + 1;
       // Dışarıdan aktarılan dizilerde sezon sayısını bilemediğimiz için rastgele sezon artırmıyoruz.
       return {
          id: showId,
          type: 'tv',
          title: s.showData.title,
          info: `S${nextS}:E${nextE} - Sıradaki`,
          image: s.showData.backdrop || s.showData.poster,
          nextS,
          nextE,
          completed: false
       };
    }).slice(0, 4);

  return (
    <nav className="fixed left-0 top-0 h-full w-sidebar-width bg-surface-container-low/80 backdrop-blur-xl border-r border-white/10 shadow-2xl flex flex-col py-base z-40 hidden md:flex">
      <div className="px-container-desktop py-8 cursor-pointer" onClick={onLogoClick}>
        <Logo />
      </div>
      
      <div className="flex-1 overflow-y-auto mt-4 px-4 flex flex-col gap-2 hide-scrollbar pb-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-4 pl-4 py-3 rounded-r-lg group transition-all duration-300 w-full text-left ${
                isActive 
                  ? 'text-primary font-bold border-l-4 border-primary bg-primary/5 scale-95' 
                  : 'text-on-surface-variant font-body-md hover:text-on-surface border-l-4 border-transparent hover:bg-white/5'
              }`}
            >
              <Icon className={`w-5 h-5 group-hover:scale-110 transition-transform ${isActive ? 'fill-primary/20' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <div className="mt-8">
          <h3 className="font-label-sm text-label-sm text-on-surface-variant mb-4 uppercase tracking-wider opacity-60 px-2">İzlemeye Devam Et</h3>
          <div className="flex flex-col gap-4">
            {continueWatching.map(item => (
              <div 
                key={item.id} 
                className="flex items-center gap-3 group px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
              >
                <div 
                  onClick={() => onShowClick && onShowClick(item.id, item.type)}
                  className="w-16 h-10 rounded-md overflow-hidden relative flex-shrink-0 border border-white/10 group-hover:border-primary/50 transition-colors cursor-pointer"
                >
                  <img className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src={item.image} alt={item.title} />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="text-white w-4 h-4" fill="currentColor" />
                  </div>
                </div>
                
                <div 
                  onClick={() => onShowClick && onShowClick(item.id, item.type)}
                  className="flex flex-col flex-1 min-w-0 cursor-pointer"
                >
                  <span className={`text-sm font-semibold line-clamp-1 group-hover:text-primary transition-colors ${item.completed ? 'text-on-surface/80' : 'text-on-surface'}`}>
                    {item.title}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-on-surface-variant line-clamp-1">{item.info}</span>
                  </div>
                </div>
                
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    const isWatched = store.toggleEpisodeWatched(item.id, item.nextS, item.nextE);
                    if (isWatched) triggerConfetti(e);
                    setRefreshKey(k => k + 1);
                  }}
                  className="w-8 h-8 rounded-full border-2 border-white/10 hover:border-primary flex items-center justify-center transition-all cursor-pointer group/btn"
                  title="İzlendi Olarak İşaretle"
                >
                  <CheckCircle size={14} className="text-white/50 group-hover/btn:text-primary" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {randomList.length > 0 && (
          <div className="mt-8">
            <h3 className="font-label-sm text-label-sm text-on-surface-variant mb-4 uppercase tracking-wider opacity-60 px-2">Listenden Öneriler</h3>
            <div className="flex flex-col gap-4">
              {randomList.map(item => (
                <div 
                  key={`random-${item.id}`} 
                  className="flex items-center gap-3 group px-2 py-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                  onClick={() => onShowClick && onShowClick(item.id, item.type)}
                >
                  <div className="w-10 h-14 rounded-md overflow-hidden relative flex-shrink-0 border border-white/10 group-hover:border-primary/50 transition-colors">
                    <img className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src={item.poster || item.backdrop} alt={item.title} />
                  </div>
                  
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-sm font-semibold line-clamp-1 group-hover:text-primary transition-colors text-on-surface">
                      {item.title}
                    </span>
                    <span className="text-xs text-on-surface-variant line-clamp-1">
                      {item.type === 'movie' ? 'Film' : 'Dizi'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
