import React, { useState } from 'react';
import { Film, Tv } from 'lucide-react';
import { store } from '../lib/store';
import ShowCard from '../components/ShowCard';

export default function LibraryView({ onShowClick }) {
  const [mainTab, setMainTab] = useState('movies'); // 'movies' or 'tv'
  const [subTab, setSubTab] = useState('watchlist'); // movies: 'watchlist', 'watched' | tv: 'continuing', 'completed', 'stale'

  const showsDict = store.getUserShows() || {};
  const bookmarks = Object.values(showsDict).map(s => s.showData).filter(Boolean);
  const watchedEps = store.getWatchedEpisodes() || {};

  // Helper to check if TV show is completed or stale
  // Assuming total episodes logic would need API data, we'll mock it for the library logic.
  // In a real app, we'd store total_episodes when bookmarking.
  const isShowCompleted = (show) => {
    if (!watchedEps) return false;
    // Mock logic: if they watched 10+ episodes, call it completed for now.
    const count = Object.keys(watchedEps).filter(key => key.startsWith(`${show.id}-`)).length;
    return count > 10;
  };

  const isShowStale = (show) => {
    // Mock logic: randomly flag as stale or check timestamp if we had one.
    return false; // To keep it simple
  };

  const movies = bookmarks.filter(b => b.type === 'movie');
  const tvShows = bookmarks.filter(b => b.type === 'tv');

  let displayItems = [];
  
  const [refreshKey, setRefreshKey] = useState(0);

  // Parse next episode for each tv show
  const tvShowsWithNextInfo = tvShows.map(s => {
       const showId = s.id;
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
       if (nextE > 10) { // mock 10 eps per season
          nextS++;
          nextE = 1;
       }
       return {
         ...s,
         nextS,
         nextE,
         nextInfo: `S${nextS}:E${nextE} - Sıradaki`
       };
  });

  if (mainTab === 'movies') {
    if (subTab === 'watchlist') {
      displayItems = movies; // Assume all are in watchlist
    } else if (subTab === 'watched') {
      displayItems = []; // Add logic for watched movies if needed
    }
  } else {
    if (subTab === 'continuing') {
      displayItems = tvShowsWithNextInfo.filter(s => !isShowCompleted(s) && !isShowStale(s));
    } else if (subTab === 'completed') {
      displayItems = tvShowsWithNextInfo.filter(s => isShowCompleted(s));
    } else if (subTab === 'stale') {
      displayItems = tvShowsWithNextInfo.filter(s => isShowStale(s));
    }
  }

  const handleMainTabChange = (tab) => {
    setMainTab(tab);
    setSubTab(tab === 'movies' ? 'watchlist' : 'continuing');
  };

  return (
    <div className="px-container-mobile md:px-container-desktop py-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h2 className="font-headline text-3xl font-bold text-on-surface">Kitaplığım</h2>
        
        <div className="glass-panel rounded-full p-1 flex">
          <button
            onClick={() => handleMainTabChange('movies')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full font-label-sm uppercase tracking-wider transition-all ${
              mainTab === 'movies' ? 'bg-primary text-on-primary shadow-glow font-bold' : 'text-on-surface-variant hover:text-white'
            }`}
          >
            <Film size={16} /> Filmler
          </button>
          <button
            onClick={() => handleMainTabChange('tv')}
            className={`flex items-center gap-2 px-6 py-2 rounded-full font-label-sm uppercase tracking-wider transition-all ${
              mainTab === 'tv' ? 'bg-primary text-on-primary shadow-glow font-bold' : 'text-on-surface-variant hover:text-white'
            }`}
          >
            <Tv size={16} /> Diziler
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex overflow-x-auto hide-scrollbar gap-3 mb-8 pb-2">
        {mainTab === 'movies' ? (
          <>
            <button
              onClick={() => setSubTab('watchlist')}
              className={`whitespace-nowrap px-6 py-2 rounded-full font-label text-sm uppercase tracking-wider transition-all ${
                subTab === 'watchlist' ? 'glass-panel border border-primary/50 text-primary shadow-glow font-bold' : 'glass-panel text-on-surface-variant hover:text-white'
              }`}
            >
              Listemdekiler
            </button>
            <button
              onClick={() => setSubTab('watched')}
              className={`whitespace-nowrap px-6 py-2 rounded-full font-label text-sm uppercase tracking-wider transition-all ${
                subTab === 'watched' ? 'glass-panel border border-primary/50 text-primary shadow-glow font-bold' : 'glass-panel text-on-surface-variant hover:text-white'
              }`}
            >
              İzlendi
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setSubTab('continuing')}
              className={`whitespace-nowrap px-6 py-2 rounded-full font-label text-sm uppercase tracking-wider transition-all ${
                subTab === 'continuing' ? 'glass-panel border border-primary/50 text-primary shadow-glow font-bold' : 'glass-panel text-on-surface-variant hover:text-white'
              }`}
            >
              Devam Edenler
            </button>
            <button
              onClick={() => setSubTab('completed')}
              className={`whitespace-nowrap px-6 py-2 rounded-full font-label text-sm uppercase tracking-wider transition-all ${
                subTab === 'completed' ? 'glass-panel border border-primary/50 text-primary shadow-glow font-bold' : 'glass-panel text-on-surface-variant hover:text-white'
              }`}
            >
              Tamamlananlar
            </button>
            <button
              onClick={() => setSubTab('stale')}
              className={`whitespace-nowrap px-6 py-2 rounded-full font-label text-sm uppercase tracking-wider transition-all ${
                subTab === 'stale' ? 'glass-panel border border-primary/50 text-primary shadow-glow font-bold' : 'glass-panel text-on-surface-variant hover:text-white'
              }`}
            >
              Uzun Süredir İzlenmeyenler
            </button>
          </>
        )}
      </div>

      {displayItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant glass-panel rounded-2xl border border-white/5">
          <span className="material-symbols-outlined text-6xl mb-4 opacity-50">video_library</span>
          <p className="text-lg">Bu listede henüz hiçbir yapım bulunmuyor.</p>
          <p className="text-sm opacity-70 mt-2">Daha fazla içerik keşfetmek için Ana Sayfaya göz atın.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {displayItems.map(item => (
            <ShowCard 
              key={`${item.type}-${item.id}`} 
              item={item} 
              type={item.type} 
              onClick={onShowClick} 
              nextInfo={item.nextInfo}
              onQuickWatch={(e) => {
                e.stopPropagation();
                if (item.type === 'tv' && item.nextS && item.nextE) {
                  store.toggleEpisodeWatched(item.id, item.nextS, item.nextE);
                  setRefreshKey(k => k + 1);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
