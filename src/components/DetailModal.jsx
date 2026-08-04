import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Plus, Check, Star, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';
import { store } from '../lib/store';
import { triggerConfetti } from '../lib/confetti';
import CarouselRow from './CarouselRow';
import ShowCard from './ShowCard';

export default function DetailModal({ showId, type, onClose, onShowClick, onActorClick }) {
  const [data, setData] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSeason, setActiveSeason] = useState(1);
  const [visibleEpisodes, setVisibleEpisodes] = useState(20);
  const [globalRating, setGlobalRating] = useState({ average: 0, votes: 0 });
  const scrollRef = useRef(null);
  const seasonsScrollRef = useRef(null);
  
  const scrollSeasons = (direction) => {
    if (seasonsScrollRef.current) {
      const { scrollLeft, clientWidth } = seasonsScrollRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - 150 : scrollLeft + 150;
      seasonsScrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };
  
  const [trackerState, setTrackerState] = useState({
    isBookmarked: false,
    watchedEpisodes: {},
    rating: 0
  });

  // Scroll to top when showId changes
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, 0);
    }
    setActiveSeason(1);
    setVisibleEpisodes(20);
  }, [showId]);

  // Reset visible episodes when season changes
  useEffect(() => {
    setVisibleEpisodes(20);
  }, [activeSeason]);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const details = await api.getShowDetails(showId, type);
        setData(details);
        
        const similarData = await api.getRecommendations(showId, type);
        setSimilar(similarData.slice(0, 10));

        if (details.seasons && details.seasons.length > 0) {
          setActiveSeason(details.seasons[0].season_number);
        }

        const state = {
          isBookmarked: store.isTracked(showId),
          isCompleted: store.getShowStatus(showId) === 'completed',
          isHidden: store.isShowHidden(showId),
          watchedEpisodes: store.getWatchedEpisodes(),
          rating: store.getUserRating(showId)
        };
        setTrackerState(state);

        const gRating = await store.getGlobalRating(showId);
        setGlobalRating(gRating);
      } catch (error) {
        console.error("Error loading modal details", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [showId, type]);

  const handleToggleBookmark = () => {
    if (trackerState.isBookmarked) {
      store.untrackShow(showId);
      setTrackerState(prev => ({ ...prev, isBookmarked: false, isCompleted: false }));
    } else {
      store.trackShow(data);
      setTrackerState(prev => ({ ...prev, isBookmarked: true }));
    }
  };

  const handleToggleMovieWatched = (e) => {
    if (trackerState.isCompleted) {
      // Revert to planned
      store.updateShowStatus(showId, 'plan');
      setTrackerState(prev => ({ ...prev, isCompleted: false, isBookmarked: true }));
    } else {
      store.updateShowStatus(showId, 'completed');
      if (!trackerState.isBookmarked) {
         store.trackShow(data, 'completed');
      }
      store.addWatchHistoryEvent(showId, 1, 1, 120, new Date().toISOString());
      setTrackerState(prev => ({ ...prev, isCompleted: true, isBookmarked: true }));
      if (e) triggerConfetti(e);
    }
  };

  const handleToggleEpisode = (seasonNum, epNum, e) => {
    const isWatched = store.toggleEpisodeWatched(showId, seasonNum, epNum);
    if (isWatched && e) triggerConfetti(e);
    setTrackerState(prev => ({
      ...prev,
      watchedEpisodes: store.getWatchedEpisodes()
    }));
  };

  const handleRatingClick = async (star) => {
    const newRating = await store.setUserRating(showId, star);
    setTrackerState(prev => ({ ...prev, rating: newRating }));
    const gRating = await store.getGlobalRating(showId);
    setGlobalRating(gRating);
  };

  const handleToggleAllSeason = (seasonNum, epCount, e) => {
    // Check if season is already fully watched
    let watchedCount = 0;
    for (let i = 1; i <= epCount; i++) {
      if (trackerState.watchedEpisodes[`${showId}_s${seasonNum}_e${i}`]) {
        watchedCount++;
      }
    }
    
    const isFullyWatched = watchedCount === epCount;

    if (isFullyWatched) {
      if (window.confirm("Bu sezonun izlenme geçmişini silmek istediğinize (Geri Al) emin misiniz?")) {
        // Un-watch all
        for (let i = 1; i <= epCount; i++) {
          if (trackerState.watchedEpisodes[`${showId}_s${seasonNum}_e${i}`]) {
            store.toggleEpisodeWatched(showId, seasonNum, i);
          }
        }
      }
    } else {
      if (window.confirm("Bu sezonun tamamını izlediğinize emin misiniz?")) {
        // Watch all
        let newlyWatched = false;
        for (let i = 1; i <= epCount; i++) {
          if (!trackerState.watchedEpisodes[`${showId}_s${seasonNum}_e${i}`]) {
            store.toggleEpisodeWatched(showId, seasonNum, i);
            newlyWatched = true;
          }
        }
        if (newlyWatched && e) triggerConfetti(e);
      }
    }
    
    setTrackerState(prev => ({
      ...prev,
      watchedEpisodes: store.getWatchedEpisodes()
    }));
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) return null;

  const totalEpisodes = data.type === 'tv' && data.seasons 
    ? data.seasons.reduce((acc, season) => acc + (season.episodes ? season.episodes.length : 0), 0)
    : 0;

  const daysLeft = data.is_unreleased && data.exact_release_date 
    ? Math.ceil((new Date(data.exact_release_date) - new Date()) / (1000 * 60 * 60 * 24)) 
    : null;

  const activeSeasonData = data.type === 'tv' && data.seasons 
    ? data.seasons.find(s => s.season_number === activeSeason) 
    : null;

  const activeSeasonTotalEps = activeSeasonData?.episodes?.length || 0;
  let activeSeasonWatchedEps = 0;
  if (activeSeasonTotalEps > 0) {
    for (let i = 1; i <= activeSeasonTotalEps; i++) {
      if (trackerState.watchedEpisodes[`${showId}_s${activeSeason}_e${i}`]) {
        activeSeasonWatchedEps++;
      }
    }
  }
  const isActiveSeasonFullyWatched = activeSeasonTotalEps > 0 && activeSeasonWatchedEps === activeSeasonTotalEps;

  // Calculate total watched for the whole show
  let totalWatchedCount = 0;
  if (data.type === 'tv' && data.seasons) {
    data.seasons.forEach(s => {
      s.episodes?.forEach(ep => {
        if (trackerState.watchedEpisodes[`${showId}_s${s.season_number}_e${ep.ep_num}`]) {
          totalWatchedCount++;
        }
      });
    });
  }

  let movieWatchedDateStr = null;
  if (data.type === 'movie' && trackerState.isCompleted) {
    const history = store.getWatchHistory();
    const event = history.find(h => String(h.showId) === String(showId));
    if (event && event.watchedAt) {
       movieWatchedDateStr = new Date(event.watchedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    } else {
       const showObj = store.getUserShows()[showId];
       if (showObj && showObj.lastUpdated) {
          movieWatchedDateStr = new Date(showObj.lastUpdated).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
       }
    }
  }

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 md:p-8 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-[1200px] max-h-[90vh] bg-[#0A0A0A] overflow-hidden rounded-[32px] shadow-2xl border border-white/5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Desktop Close Button */}
        <button 
          onClick={onClose}
          className="hidden md:flex absolute top-6 right-6 z-20 w-10 h-10 items-center justify-center bg-white/5 hover:bg-white/10 backdrop-blur-md rounded-full text-white transition-all duration-200"
        >
          <X size={20} />
        </button>

        {/* Mobile Back Button */}
        <div className="md:hidden absolute top-0 left-0 right-0 p-5 pt-8 flex justify-between items-center z-30 pointer-events-none">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:text-primary transition-colors shadow-lg pointer-events-auto border border-white/10"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        </div>

        {/* Content Section - Scrollable */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto hide-scrollbar relative z-10 p-4 md:p-12">
          
          {/* Ambient Modal Backdrop */}
          <div className="absolute inset-0 z-[-1] opacity-20 pointer-events-none">
            <img src={data.backdrop || data.poster} className="w-full h-full object-cover blur-[100px]" alt="" />
          </div>

          {/* Mobile Full-Bleed Poster Header */}
          <div className="block md:hidden relative w-[calc(100%+2rem)] -ml-4 -mt-4 h-[60vh] min-h-[450px] mb-0 shrink-0 rounded-t-[32px] overflow-hidden">
            <img 
              className="absolute inset-0 w-full h-full object-cover" 
              src={data.poster} 
              alt={data.title} 
            />
            {/* Soft Gradient to blend image */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent"></div>
          </div>

          {/* TOP SECTION: Poster (Left) and Details (Right) */}
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 mb-12 relative z-10">
            
            {/* Left: Poster (Desktop Only) */}
            <div className="hidden md:block flex-shrink-0 w-72 mx-auto md:mx-0">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] aspect-[2/3]">
                <img 
                  className="absolute inset-0 w-full h-full object-cover" 
                  src={data.poster} 
                  alt={data.title} 
                />
              </div>
            </div>

            {/* Right: Info */}
            <div className="flex-1 flex flex-col justify-center text-center md:text-left -mt-16 md:mt-0 relative z-20 bg-gradient-to-b from-[#111111]/95 to-[#0A0A0A] backdrop-blur-2xl md:bg-none md:bg-transparent rounded-t-[32px] md:rounded-none p-6 md:p-0 border-t border-white/10 md:border-none shadow-[0_-10px_40px_rgba(0,0,0,0.5)] md:shadow-none mx-0 md:mx-0 min-h-[50vh]">
              <h2 className="font-display text-3xl md:text-5xl font-extrabold text-white mb-4 md:mb-6 drop-shadow-md leading-tight">
                {data.title}
              </h2>

              {/* Badges Row */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-6">
                {!data.is_unreleased && (
                  <>
                    <div className="px-4 py-1.5 glass-panel text-tertiary text-sm font-bold rounded-full flex items-center gap-1.5 shadow-lg border border-white/5">
                      <Star size={14} className="fill-current" />
                      IMDb: {data.rating}/10
                    </div>
                    <div className="px-4 py-1.5 glass-panel text-primary text-sm font-bold rounded-full flex items-center gap-1.5 shadow-lg border border-white/5">
                      <span className="material-symbols-outlined text-[14px]">water_drop</span>
                      Popcron Puanı: {globalRating.average > 0 ? `${globalRating.average}/5 (${globalRating.votes} Oy)` : 'Henüz Oylanmadı'}
                    </div>
                  </>
                )}
                <div className="px-4 py-1.5 glass-panel text-white text-sm font-bold rounded-full shadow-lg border border-white/5">
                  {data.genres?.join(', ')}
                </div>
                {data.type === 'tv' && (
                  <div className="px-4 py-1.5 glass-panel text-secondary text-sm font-bold rounded-full shadow-lg border border-white/5">
                    {data.seasons?.length || 1} Sezon &bull; {totalWatchedCount}/{totalEpisodes} Bölüm İzlendi
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 mb-4">
                <p className="font-label text-sm text-tertiary font-bold uppercase tracking-wider">
                  {data.status || (data.type === 'movie' ? 'Sinema Filmi' : 'Devam Ediyor')}
                </p>
                {daysLeft !== null && daysLeft > 0 && (
                  <span className="px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full font-bold text-xs uppercase tracking-wider animate-pulse shadow-glow">
                    Çıkmasına {daysLeft} Gün Kaldı
                  </span>
                )}
              </div>

              <p className="font-body text-base text-on-surface-variant mb-8 leading-relaxed max-w-3xl">
                {data.overview}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-6 mb-6">
                
                {data.type === 'movie' && (
                  <button 
                    onClick={!data.is_unreleased ? handleToggleMovieWatched : undefined}
                    disabled={data.is_unreleased}
                    className={`w-full md:w-auto justify-center px-8 py-3.5 rounded-xl md:rounded-full font-bold transition-all flex items-center gap-2 ${
                      data.is_unreleased
                        ? 'bg-white/5 text-white/30 cursor-not-allowed border border-white/10'
                        : trackerState.isCompleted 
                          ? 'bg-primary/20 text-primary border border-primary/50 shadow-[0_0_15px_rgba(142,68,173,0.3)]' 
                          : 'glass-panel text-white hover:bg-white/10 border border-white/10 hover:border-white/30 shadow-lg transform hover:-translate-y-1'
                    }`}
                  >
                    <Check size={20} />
                    {data.is_unreleased ? 'Henüz Çıkmadı' : trackerState.isCompleted ? 'İzlendi' : 'İzledim Olarak İşaretle'}
                  </button>
                )}

                {data.type === 'movie' && trackerState.isCompleted && movieWatchedDateStr ? (
                  <p className="text-sm text-primary font-bold opacity-80 flex items-center justify-center md:justify-start gap-2 px-2">
                    <span className="material-symbols-outlined text-[16px]">calendar_month</span> {movieWatchedDateStr} tarihinde izlendi
                  </p>
                ) : (
                  <div className="flex gap-3">
                    <button 
                      onClick={handleToggleBookmark}
                      className={`flex-1 justify-center px-8 py-3.5 rounded-xl md:rounded-full font-bold transition-all flex items-center gap-2 ${
                        trackerState.isBookmarked 
                          ? 'glass-panel text-primary border border-white/5' 
                          : 'bg-primary hover:bg-primary-container text-on-primary shadow-glow transform hover:-translate-y-1'
                      }`}
                    >
                      {trackerState.isBookmarked ? <Check size={20} /> : <Plus size={20} />}
                      {trackerState.isBookmarked ? 'Listede' : 'Listeye Ekle'}
                    </button>

                    {trackerState.isBookmarked && (
                      <button 
                        onClick={() => {
                           const newState = store.toggleShowVisibility(showId);
                           setTrackerState(prev => ({ ...prev, isHidden: newState }));
                        }}
                        className={`p-3.5 rounded-xl md:rounded-full font-bold transition-all flex items-center justify-center border shrink-0 ${
                          trackerState.isHidden 
                            ? 'bg-secondary/20 text-secondary border-secondary/50 shadow-[0_0_15px_rgba(210,20,58,0.3)]' 
                            : 'glass-panel text-on-surface-variant hover:text-white border-white/5 hover:border-white/20 hover:bg-white/10'
                        }`}
                        title={trackerState.isHidden ? "Bu yapım gizli listende" : "Listede herkese açık"}
                      >
                        {trackerState.isHidden ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    )}
                  </div>
                )}
                
                {!data.is_unreleased && (
                  <div className="glass-panel px-6 py-3 rounded-xl md:rounded-full flex items-center justify-center md:justify-start gap-3">
                    <span className="text-on-surface-variant text-sm font-medium">Puanın:</span>
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(star => (
                        <Star 
                          key={star} 
                          size={20} 
                          onClick={() => handleRatingClick(star)}
                          className={`cursor-pointer transition-colors ${trackerState.rating >= star ? 'text-tertiary fill-current drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]' : 'text-on-surface-variant/30 hover:text-tertiary/50'}`} 
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM SECTION: Full Width Items */}
          <div className="flex flex-col gap-10">
            
            {/* Cast Section */}
            {data.cast && data.cast.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-on-surface mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">group</span> 
                  Başrol Oyuncuları
                </h3>
                <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4 snap-x">
                  {data.cast.map(actor => (
                    <div 
                      key={actor.id} 
                      onClick={() => onActorClick && onActorClick(actor.id)}
                      className="flex-shrink-0 w-[120px] text-center cursor-pointer group snap-start"
                    >
                      <div className="w-[100px] h-[100px] mx-auto rounded-full overflow-hidden mb-3 border-2 border-white/10 group-hover:border-primary transition-all shadow-lg group-hover:shadow-glow group-hover:scale-105">
                        <img 
                          className="w-full h-full object-cover bg-surface-container-high"
                          src={actor.profile_path || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200"}
                          alt={actor.name}
                        />
                      </div>
                      <p className="font-bold text-on-surface text-sm line-clamp-1 group-hover:text-primary transition-colors mt-2">{actor.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TV Show Seasons & Episodes */}
            {data.type === 'tv' && data.seasons && data.seasons.length > 0 && (
              <div className="mt-4">
                {/* Season Tabs */}
                <div className="relative group/seasons">
                  <div 
                    ref={seasonsScrollRef}
                    className="flex gap-2 overflow-x-auto hide-scrollbar pb-4 mb-6 border-b border-white/5 pr-8 md:pr-16 snap-x"
                  >
                    {data.seasons.map(season => (
                      <button
                        key={season.season_number}
                        onClick={() => setActiveSeason(season.season_number)}
                        className={`min-w-[110px] flex-shrink-0 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all overflow-hidden text-ellipsis text-center snap-start ${
                          activeSeason === season.season_number 
                            ? 'bg-primary/20 text-primary border border-primary/50 shadow-[0_0_15px_rgba(142,68,173,0.3)]' 
                            : 'text-tertiary hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {season.season_number}. Sezon
                      </button>
                    ))}
                  </div>
                  
                  {/* Fade Edges and Buttons */}
                  <div className="absolute top-0 right-0 h-10 w-16 bg-gradient-to-l from-[#0A0A0A] to-transparent pointer-events-none flex justify-end">
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); scrollSeasons('left'); }}
                    className="absolute top-0 left-0 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:text-primary hover:bg-white/10 transition-colors opacity-0 group-hover/seasons:opacity-100 shadow-xl"
                  >
                    <span className="material-symbols-outlined font-bold text-xl">chevron_left</span>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); scrollSeasons('right'); }}
                    className="absolute top-0 right-0 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:text-primary hover:bg-white/10 transition-colors opacity-0 group-hover/seasons:opacity-100 shadow-xl"
                  >
                    <span className="material-symbols-outlined font-bold text-xl">chevron_right</span>
                  </button>
                </div>

                <div className="glass-panel p-5 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 rounded-xl">
                  {data.is_unreleased ? (
                    <>
                      <p className="font-label-sm text-[14px] text-on-surface flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">schedule</span>
                        Henüz Yayınlanmadı (Yakında)
                      </p>
                      <div className="px-6 py-2.5 rounded-full font-label-sm text-label-sm bg-white/5 text-on-surface/50 border border-white/5 cursor-not-allowed">
                        Tüm Sezonu İzledim
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 w-full">
                        <p className="font-label-sm text-[14px] text-on-surface mb-2">Sezon {activeSeason} İlerlemesi: {activeSeasonWatchedEps}/{activeSeasonTotalEps}</p>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary transition-all duration-700 ease-out shadow-[0_0_10px_rgba(142,68,173,0.8)]"
                            style={{ width: `${activeSeasonTotalEps > 0 ? (activeSeasonWatchedEps / activeSeasonTotalEps) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => {
                          const hasFutureEpisodes = activeSeasonData?.episodes?.some(ep => ep.air_date && new Date(ep.air_date) > new Date());
                          if (hasFutureEpisodes) {
                            alert("Bu sezonda henüz yayınlanmamış bölümler var. Tüm sezon izlendi olarak işaretlenemez.");
                            return;
                          }
                          handleToggleAllSeason(activeSeason, activeSeasonTotalEps, e);
                        }}
                        className={`px-6 py-2.5 rounded-full font-label-sm text-label-sm flex items-center gap-2 transition-colors shrink-0 ${
                          (activeSeasonData?.episodes?.some(ep => ep.air_date && new Date(ep.air_date) > new Date()))
                            ? 'bg-white/5 text-on-surface/50 border border-white/5 cursor-not-allowed'
                            : isActiveSeasonFullyWatched 
                              ? 'bg-white/10 text-on-surface hover:bg-white/20' 
                              : 'glass-panel text-on-surface hover:bg-white/10 border border-white/10 hover:border-primary'
                        }`}
                      >
                        {isActiveSeasonFullyWatched ? <X size={18} /> : <Check size={18} />}
                        {isActiveSeasonFullyWatched ? 'Tüm Sezonu Geri Al' : 'Tüm Sezonu İzledim'}
                      </button>
                    </>
                  )}
                </div>

                {/* Episodes List */}
                <div className="pb-12">
                  {activeSeasonData && activeSeasonData.episodes && activeSeasonData.episodes.length > 0 ? (
                    <div className="flex flex-col gap-3">
                      {activeSeasonData.episodes.slice(0, visibleEpisodes).map((ep) => {
                        const watchedData = trackerState.watchedEpisodes[`${showId}_s${activeSeason}_e${ep.ep_num}`];
                        const isWatched = !!watchedData;
                        const watchedDateStr = watchedData && watchedData.watchedAt ? new Date(watchedData.watchedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
                        
                        let formattedDate = ep.air_date || 'Bilinmiyor';
                        let isFutureEpisode = false;
                        if (ep.air_date) {
                          const d = new Date(ep.air_date);
                          if (!isNaN(d.getTime())) {
                            if (d > new Date()) {
                              isFutureEpisode = true;
                            }
                            formattedDate = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
                          }
                        }
                        
                        const isDisabled = data.is_unreleased || isFutureEpisode;
                        
                        return (
                          <div 
                            key={ep.ep_num} 
                            onClick={(e) => !isDisabled && handleToggleEpisode(activeSeason, ep.ep_num, e)}
                            className={`flex items-center justify-between p-4 rounded-2xl transition-all group ${isDisabled ? 'opacity-50' : 'cursor-pointer'} border ${isWatched ? 'bg-primary/5 border-primary/20' : 'glass-panel border-white/5 hover:bg-white/5 hover:border-white/10'}`}
                          >
                            <div className="flex-1 pr-4">
                              <h4 className="font-bold text-white text-base mb-1">{ep.ep_num}. {ep.title}</h4>
                              <p className="text-sm text-on-surface-variant line-clamp-2 leading-relaxed">
                                {ep.duration} dk &bull; Yayın: {formattedDate}
                              </p>
                              {isWatched && watchedDateStr && (
                                <p className="text-xs text-primary font-bold mt-1 opacity-80 flex items-center gap-1">
                                  <Check size={12} strokeWidth={3} /> {watchedDateStr} tarihinde izlendi
                                </p>
                              )}
                            </div>
                            
                            {/* Checkmark or Label */}
                            {!isDisabled ? (
                              <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors ml-4 flex-shrink-0 ${isWatched ? 'border-primary bg-primary/20' : 'border-white/10 group-hover:border-primary/50'}`}>
                                  {isWatched && <Check size={18} className="text-primary font-bold" strokeWidth={3} />}
                              </div>
                            ) : (
                              <div className="ml-4 text-xs font-bold text-on-surface-variant/50 border border-white/10 px-3 py-1 rounded-full uppercase flex-shrink-0">
                                Yakında
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {activeSeasonData.episodes.length > visibleEpisodes && (
                        <button 
                          onClick={() => setVisibleEpisodes(prev => prev + 20)}
                          className="mt-4 py-3 rounded-xl glass-panel text-primary font-bold hover:bg-white/5 border border-white/5 hover:border-primary/50 transition-all flex items-center justify-center gap-2"
                        >
                          <Plus size={18} />
                          Daha Fazla Bölüm Göster ({activeSeasonData.episodes.length - visibleEpisodes} bölüm kaldı)
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-on-surface-variant py-8 glass-panel rounded-xl">
                      Bu sezon için bölüm bilgisi bulunmuyor.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Similar Shows Carousel (Moved Below Episodes) */}
            {similar && similar.length > 0 && (
              <div className="mt-8 border-t border-white/5 pt-8">
                <CarouselRow title="Benzer Yapımlar">
                  {similar.map(item => (
                    <ShowCard key={`similar-${item.id}`} item={item} type={item.type || type} onClick={onShowClick} />
                  ))}
                </CarouselRow>
              </div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
}
