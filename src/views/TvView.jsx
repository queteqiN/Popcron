import React, { useState, useEffect } from 'react';
import { Play, CheckCircle, Clock } from 'lucide-react';
import { store } from '../lib/store';
import { api } from '../lib/api';
import CarouselRow from '../components/CarouselRow';

export default function TvView({ onShowClick }) {
  const [history, setHistory] = useState([]);
  const [upNext, setUpNext] = useState([]);
  const [comingSoonEpisodes, setComingSoonEpisodes] = useState([]);
  const [upNextLimit, setUpNextLimit] = useState(5);
  const [refreshKey, setRefreshKey] = useState(0);
  const [weeklyStats, setWeeklyStats] = useState({ eps: 0, mins: 0, topShow: null });
  const [upcoming, setUpcoming] = useState([]);

  useEffect(() => {
    const updateData = () => {
      const allHistory = store.getWatchHistory().reverse();
      const userShows = store.getUserShows();
      
      // 1. History
      const tvHistory = [];
      const seenEpisodes = new Set();
      for (let h of allHistory) {
        const showObj = userShows[h.showId];
        if (showObj && showObj.showData && showObj.showData.type === 'tv') {
        const uniqueKey = `${h.showId}_s${h.seasonNum}_e${h.epNum}`;
        if (!seenEpisodes.has(uniqueKey)) {
          seenEpisodes.add(uniqueKey);
          tvHistory.push({ ...h, showData: showObj.showData });
        }
      }
      if (tvHistory.length >= 50) break;
    }
    setHistory(tvHistory);

    // 2. Weekly Stats
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    let wEps = 0;
    let wMins = 0;
    const showCounts = {};
    
    allHistory.forEach(h => {
      const d = new Date(h.watchedAt);
      if (d >= oneWeekAgo) {
        wEps++;
        wMins += h.duration || 45;
        showCounts[h.showId] = (showCounts[h.showId] || 0) + 1;
      }
    });
    
    let topId = null;
    let maxC = 0;
    for (const [id, c] of Object.entries(showCounts)) {
      if (c > maxC) { maxC = c; topId = id; }
    }
    let topShowData = null;
    if (topId && userShows[topId]) {
      topShowData = userShows[topId].showData;
    }
    setWeeklyStats({ eps: wEps, mins: wMins, topShow: topShowData });

    // 3. Up Next and Coming Soon Episodes
    const watchedEps = store.getWatchedEpisodes() || {};
    const nextList = Object.values(userShows)
      .filter(s => s.showData && s.showData.type === 'tv' && s.status !== 'completed' && s.status !== 'dropped' && !s.showData.is_unreleased)
      .map(s => {
         const showId = s.showData.id;
         const watchedKeys = Object.keys(watchedEps).filter(k => k.startsWith(`${showId}_s`));
         let maxS = 1, maxE = 0;
         watchedKeys.forEach(k => {
            const match = k.match(/_s(\d+)_e(\d+)/);
            if (match) {
               const sn = parseInt(match[1]), en = parseInt(match[2]);
               if (sn > maxS || (sn === maxS && en > maxE)) { maxS = sn; maxE = en; }
            }
         });
         
         let nextS = maxS, nextE = maxE + 1;
         
         let season = s.showData.seasons?.find(sz => sz.season_number === nextS);
         if (season && season.episodes && nextE > season.episodes.length) {
            nextS++;
            nextE = 1;
            season = s.showData.seasons?.find(sz => sz.season_number === nextS);
         }

         const nextEpisode = season?.episodes?.find(ep => ep.ep_num === nextE);
         
         let isFuture = false;
         let formattedDate = 'Yakında';
         
         if (nextEpisode?.air_date) {
            const epDate = new Date(nextEpisode.air_date);
            if (!isNaN(epDate.getTime())) {
               if (epDate > new Date()) {
                  isFuture = true;
               }
               formattedDate = epDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
            }
         }

         return {
            id: showId,
            showData: s.showData,
            nextS, nextE,
            lastUpdated: s.lastUpdated,
            isFuture,
            formattedDate,
            episodeTitle: nextEpisode?.title || `${nextS}. Sezon ${nextE}. Bölüm`
         };
      })
      .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated));
      
    setUpNext(nextList.filter(i => !i.isFuture));
    setComingSoonEpisodes(nextList.filter(i => i.isFuture));

    // 4. Upcoming Premieres
    api.getUpcomingMedia('tv').then(data => {
      setUpcoming(data.slice(0, 5));
    });

    };
    
    updateData();
    window.addEventListener('storage', updateData);
    return () => window.removeEventListener('storage', updateData);
  }, [refreshKey]);

  const handleMarkWatched = (e, showId, seasonNum, epNum) => {
    e.stopPropagation();
    store.toggleEpisodeWatched(showId, seasonNum, epNum);
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="w-full h-full pb-24 px-container-mobile md:px-container-desktop overflow-y-auto hide-scrollbar pt-8">
      
      {/* HISTORY */}
      {history.length > 0 && (
        <div className="mb-12">
          <CarouselRow title={
            <span className="flex items-center gap-2">
              <Clock size={24} className="text-primary" /> Son İzlenenler
            </span>
          }>
            {history.map((item, idx) => (
              <div 
                key={`${item.showId}-${item.seasonNum}-${item.epNum}-${idx}`}
                className="cursor-pointer group h-full"
                onClick={() => onShowClick(item.showId, 'tv')}
              >
                <div className="w-full aspect-video rounded-xl overflow-hidden relative border border-white/10 group-hover:border-primary/50 transition-colors shadow-lg mb-3">
                  <img src={item.showData.backdrop || item.showData.poster} alt={item.showData.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <Play className="text-white w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" fill="currentColor" />
                  </div>
                  <div className="absolute top-2 right-2 bg-primary/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-md">
                    İzlendi
                  </div>
                </div>
                <h3 className="font-bold text-sm text-on-surface line-clamp-1 group-hover:text-primary transition-colors">{item.showData.title}</h3>
                <p className="text-xs text-on-surface-variant font-medium mt-0.5">S{item.seasonNum}:E{item.epNum}</p>
              </div>
            ))}
          </CarouselRow>
        </div>
      )}

      {/* TWO COLUMNS LAYOUT FOR DESKTOP - GRID BASED */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 w-full items-start">
        
        {/* LEFT: UP NEXT & COMING SOON */}
        <div className="xl:col-span-2 flex flex-col gap-12 min-w-0">
          
          {/* AVAILABLE TO WATCH */}
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
              <Play size={24} className="text-secondary" /> İzlemeye Devam Et
            </h2>
            
            {upNext.length > 0 ? (
              <div className="flex flex-col gap-3">
                {upNext.slice(0, upNextLimit).map(item => (
                  <div 
                    key={item.id}
                    onClick={() => onShowClick(item.id, 'tv')}
                    className="flex items-center gap-4 p-3 rounded-2xl glass-panel border border-white/5 hover:bg-white/5 transition-all cursor-pointer group hover:border-white/10 hover:shadow-lg"
                  >
                    <div className="w-20 md:w-28 aspect-video rounded-lg overflow-hidden flex-shrink-0 relative">
                      <img src={item.showData.backdrop || item.showData.poster} alt={item.showData.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                    
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <h3 className="font-bold text-base md:text-lg text-on-surface line-clamp-1 group-hover:text-primary transition-colors">{item.showData.title}</h3>
                      <p className="text-sm text-on-surface-variant font-medium mt-1">Sıradaki: Sezon {item.nextS}, Bölüm {item.nextE}</p>
                    </div>
                    
                    <button 
                      onClick={(e) => handleMarkWatched(e, item.id, item.nextS, item.nextE)}
                      className="w-10 h-10 md:w-12 md:h-12 rounded-full border-2 border-white/10 hover:border-primary flex items-center justify-center transition-all group/btn flex-shrink-0 hover:bg-primary/10 mr-2"
                      title="İzlendi Olarak İşaretle"
                    >
                      <CheckCircle size={20} className="text-white/50 group-hover/btn:text-primary transition-colors" />
                    </button>
                  </div>
                ))}
                
                {upNext.length > upNextLimit && (
                  <button 
                    onClick={() => setUpNextLimit(prev => prev + 5)}
                    className="mt-2 py-3 rounded-xl glass-panel text-primary font-bold hover:bg-white/5 border border-white/5 hover:border-primary/50 transition-all flex items-center justify-center gap-2"
                  >
                    Daha Fazla Yükle ({upNext.length - upNextLimit} Dizi Kaldı)
                  </button>
                )}
              </div>
            ) : (
              <div className="glass-panel p-8 rounded-3xl text-center flex flex-col items-center justify-center border border-white/5 w-full">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle size={32} className="text-on-surface-variant" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2">Her Şeyi İzledin!</h3>
                <p className="text-on-surface-variant max-w-md">Şu an izlemeye devam ettiğin bir dizi bulunmuyor.</p>
              </div>
            )}
          </div>

          {/* WAITING FOR NEW EPISODES */}
          {comingSoonEpisodes.length > 0 && (
             <div>
                <h2 className="text-xl md:text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
                  <Clock size={24} className="text-tertiary" /> Yeni Bölüm Bekleyenler
                </h2>
                <div className="flex flex-col gap-3">
                  {comingSoonEpisodes.map(item => (
                    <div 
                      key={item.id}
                      onClick={() => onShowClick(item.id, 'tv')}
                      className="flex items-center gap-4 p-3 rounded-2xl glass-panel border border-white/5 hover:bg-white/5 transition-all cursor-pointer group hover:border-white/10"
                    >
                      <div className="w-20 md:w-28 aspect-video rounded-lg overflow-hidden flex-shrink-0 relative opacity-70">
                        <img src={item.showData.backdrop || item.showData.poster} alt={item.showData.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 grayscale group-hover:grayscale-0" />
                      </div>
                      
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <h3 className="font-bold text-base md:text-lg text-white line-clamp-1">{item.showData.title}</h3>
                        <p className="text-sm text-tertiary font-bold mt-1">Yayın Tarihi: {item.formattedDate}</p>
                      </div>
                      
                      <div className="text-xs font-bold text-white/50 border border-white/10 px-3 py-1.5 rounded-full uppercase mr-2 flex-shrink-0 whitespace-nowrap hidden sm:block">
                        Sıradaki: S{item.nextS} B{item.nextE}
                      </div>
                    </div>
                  ))}
                </div>
             </div>
          )}
          
        </div>

        {/* RIGHT: SIDEBAR */}
        <div className="xl:col-span-1 flex flex-col gap-6 w-full h-full pb-8">
          
          {/* Haftalık Karne */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 shadow-xl flex-1 flex flex-col">
             <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-primary shrink-0">
               <span className="material-symbols-outlined">bar_chart</span>
               Haftalık Seyir Karnesi
             </h3>
             <div className="flex-1 flex flex-col gap-3">
                <div className="bg-[#0A0A0A]/50 p-4 rounded-2xl flex items-center justify-between border border-white/5 shrink-0">
                   <p className="text-xs text-on-surface-variant uppercase tracking-wider font-bold">İzlenen Bölüm</p>
                   <p className="text-xl font-bold text-white">{weeklyStats.eps}</p>
                </div>
                <div className="bg-[#0A0A0A]/50 p-4 rounded-2xl flex items-center justify-between border border-white/5 shrink-0">
                   <p className="text-xs text-on-surface-variant uppercase tracking-wider font-bold">Ekran Süresi</p>
                   <p className="text-xl font-bold text-white">{Math.floor(weeklyStats.mins / 60)}s {weeklyStats.mins % 60}dk</p>
                </div>
                
                <div className="bg-[#0A0A0A]/50 p-4 rounded-2xl relative overflow-hidden group border border-white/5 flex-1 flex flex-col items-center justify-center min-h-[160px]">
                   {weeklyStats.topShow && (weeklyStats.topShow.backdrop || weeklyStats.topShow.poster) && (
                     <div className="absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity">
                       <img src={weeklyStats.topShow.backdrop || weeklyStats.topShow.poster} className="w-full h-full object-cover" />
                       <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/50 to-transparent"></div>
                     </div>
                   )}
                   <div className="relative z-10 flex flex-col items-center pt-2 pb-1 mt-auto">
                     <p className="text-xs text-on-surface-variant uppercase tracking-wider font-bold mb-1 text-center drop-shadow-md">Haftanın Favorisi</p>
                     <p className="text-xl font-bold text-secondary line-clamp-1 text-center drop-shadow-lg">
                       {weeklyStats.topShow ? weeklyStats.topShow.title : 'Henüz Yok'}
                     </p>
                   </div>
                </div>
             </div>
          </div>

          {/* Yaklaşan Prömiyerler */}
          {upcoming.length > 0 && (
             <div className="glass-panel p-6 rounded-3xl border border-white/5 shadow-xl">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-tertiary">
                  <span className="material-symbols-outlined">calendar_month</span>
                  Yaklaşan Prömiyerler
                </h3>
                <div className="flex flex-col gap-4">
                   {upcoming.map(item => (
                      <div key={`uc-${item.id}`} className="flex gap-3 items-center group cursor-pointer" onClick={() => onShowClick(item.id, 'tv')}>
                         <img src={item.poster} className="w-14 h-20 rounded-lg object-cover group-hover:scale-105 transition-transform border border-white/10 shadow-md" />
                         <div className="flex flex-col justify-center">
                            <p className="font-bold text-sm text-white line-clamp-2 group-hover:text-tertiary transition-colors">{item.title}</p>
                            <p className="text-xs text-primary font-bold mt-1">Çok Yakında</p>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          )}

        </div>

      </div>

    </div>
  );
}
