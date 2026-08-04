import React, { useState, useEffect } from 'react';
import { Play, Download, MoreHorizontal, Plus, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import ShowCard from '../components/ShowCard';
import CarouselRow from '../components/CarouselRow';

let cachedHomeData = null;

export default function HomeView({ onShowClick }) {
  const [trending, setTrending] = useState([]);
  const [popularTv, setPopularTv] = useState([]);
  const [popularMovies, setPopularMovies] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeGenre, setActiveGenre] = useState("Tümü");
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const [pullY, setPullY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async (forceRefresh = false) => {
    try {
      if (!cachedHomeData || trending.length === 0) setLoading(true);
      if (!forceRefresh && cachedHomeData) {
        setTrending(cachedHomeData.trending);
        setPopularTv(cachedHomeData.popularTv);
        setPopularMovies(cachedHomeData.popularMovies);
        setUpcoming(cachedHomeData.upcoming);
        setLoading(false);
        return;
      }
      
      const [trendData, tvData, movieData, upcomingData] = await Promise.all([
        api.getTrendingShows(),
        api.getPopularTvShows(),
        api.getPopularMovies(),
        api.getUpcomingMedia('all')
      ]);
      
      const newData = {
        trending: trendData.slice(0, 30),
        popularTv: tvData.slice(0, 30),
        popularMovies: movieData.slice(0, 30),
        upcoming: upcomingData.slice(0, 30)
      };
      
      cachedHomeData = newData;
      setTrending(newData.trending);
      setPopularTv(newData.popularTv);
      setPopularMovies(newData.popularMovies);
      setUpcoming(newData.upcoming);
      
    } catch (error) {
      console.error("Error loading home data", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  useEffect(() => {
    if (trending.length === 0 || isHovered) return;
    const interval = setInterval(() => {
      setActiveHeroIndex(prev => (prev + 1) % Math.min(5, trending.length));
    }, 6000);
    return () => clearInterval(interval);
  }, [trending, isHovered]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData(true);
  };

  const handleTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;
    
    if (isLeftSwipe) {
      setActiveHeroIndex(prev => (prev + 1) % trending.slice(0, 5).length);
    }
    if (isRightSwipe) {
      setActiveHeroIndex(prev => prev === 0 ? trending.slice(0, 5).length - 1 : prev - 1);
    }
  };

  // Custom Pull-to-Refresh Logic
  const handlePageTouchStart = (e) => {
    const mainContent = document.getElementById('main-content');
    if (mainContent && mainContent.scrollTop <= 5 && !isRefreshing) {
      setTouchStart(e.targetTouches[0].clientY);
      setIsPulling(true);
      setPullY(0);
    }
  };

  const handlePageTouchMove = (e) => {
    if (!isPulling || !touchStart) return;
    const currentY = e.targetTouches[0].clientY;
    const diff = currentY - touchStart;
    
    if (diff > 0) {
      // Daha yumuşak parabolik direnç
      const resistance = diff < 100 ? diff * 0.5 : 50 + (diff - 100) * 0.15;
      setPullY(Math.min(resistance, 120)); 
    } else {
      setPullY(0);
    }
  };

  const handlePageTouchEnd = async () => {
    if (!isPulling) return;
    setIsPulling(false);
    
    if (pullY > 60) {
      setIsRefreshing(true);
      setPullY(60); // Loading pozisyonunda tut
      await loadData(true);
      setPullY(0);
    } else {
      setPullY(0);
    }
    
    setTouchStart(null);
  };

  if (loading && trending.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const heroItem = trending.length > 0 ? trending[activeHeroIndex] : null;
  const heroItems = trending.slice(0, 5);

  return (
    <div 
      className="pb-24 animate-in fade-in duration-500 min-h-full"
      onTouchStart={handlePageTouchStart}
      onTouchMove={handlePageTouchMove}
      onTouchEnd={handlePageTouchEnd}
    >
      {/* Pull to Refresh Indicator */}
      <div 
        className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center ${isPulling ? '' : 'transition-all duration-300 ease-out'}`}
        style={{ 
          transform: `translate(-50%, ${pullY > 0 ? pullY : -100}px)`,
          opacity: pullY > 0 ? Math.min(pullY / 60, 1) : 0
        }}
      >
        <div className={`w-10 h-10 bg-surface-container-high rounded-full shadow-glass border border-white/10 flex items-center justify-center text-primary ${isRefreshing ? 'animate-pulse' : ''}`}>
          {isRefreshing ? <RefreshCw className="animate-spin" size={20} /> : <RefreshCw size={20} style={{ transform: `rotate(${Math.min(pullY * 4, 360)}deg)` }} />}
        </div>
      </div>

      <div className={`px-container-mobile md:px-container-desktop pb-24 max-w-screen-2xl mx-auto w-full pt-8 relative ${isPulling ? '' : 'transition-transform duration-300 ease-out'}`} style={{ transform: `translateY(${isRefreshing ? 60 : pullY}px)` }}>
        <div className="hidden md:flex justify-end mb-4">
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing || loading}
            className="glass-panel text-on-surface hover:text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 transition-all hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isRefreshing || loading ? "animate-spin" : ""} />
            Önerileri Yenile
          </button>
        </div>

      {/* Hero Section */}
      {heroItem && (
        <section 
          className="relative w-full rounded-3xl overflow-hidden glass-panel mb-16 group cursor-pointer min-h-[550px] aspect-[3/4] sm:aspect-square md:aspect-[21/9] md:min-h-[500px]"
          onClick={() => onShowClick(heroItem.id, heroItem.type)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {heroItems.map((item, index) => (
            <img 
              key={item.id}
              className={`absolute inset-0 w-full h-full object-cover object-top md:object-center transition-opacity duration-1000 ${
                index === activeHeroIndex ? 'opacity-80 group-hover:opacity-100 z-0' : 'opacity-0 -z-10'
              }`}
              src={item.backdrop || item.poster} 
              alt={item.title} 
            />
          ))}
          
          {/* Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/50 md:from-background md:via-background/80 to-transparent z-10 pointer-events-none"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/60 md:from-background md:via-transparent to-transparent opacity-90 z-10 pointer-events-none"></div>
          
          <div className="relative h-full flex flex-col justify-end p-6 md:p-12 max-w-3xl z-20">
            {/* Desktop Tags */}
            <div className="hidden md:flex flex-wrap items-center gap-3 mb-4 animate-in fade-in slide-in-from-bottom-4 duration-700" key={`tags-desktop-${heroItem.id}`}>
              <div className="bg-secondary/20 text-secondary backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1 border border-secondary/20">
                <span className="text-xl">🔥</span>
                <span className="font-label text-xs uppercase tracking-wider font-bold">Popüler</span>
              </div>
              <span className="px-3 py-1 glass-panel rounded-full font-label text-xs uppercase tracking-wider text-on-surface-variant">
                {heroItem.type === 'movie' ? 'Film' : 'Dizi'}
              </span>
            </div>

            {/* Mobile Tags */}
            <div className="flex md:hidden flex-wrap items-center gap-3 mb-4 animate-in fade-in slide-in-from-bottom-4 duration-700" key={`tags-mobile-${heroItem.id}`}>
              <div className="bg-[#40000a]/90 text-[#ffb4ab] px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg border border-[#ffb4ab]/20">
                <span className="text-sm">🔥</span>
                <span className="font-label text-xs uppercase tracking-wider font-extrabold">POPÜLER</span>
              </div>
              <span className="bg-black/60 border border-white/10 px-4 py-1.5 rounded-full font-label text-xs uppercase tracking-wider text-white backdrop-blur-md">
                {heroItem.type === 'movie' ? 'FİLM' : 'DİZİ'}
              </span>
            </div>
            
            <h2 className="font-display text-4xl md:text-6xl font-extrabold text-white mb-3 md:mb-4 tracking-tighter drop-shadow-md line-clamp-2 md:line-clamp-2 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 pb-1 md:pb-2 leading-tight" key={`title-${heroItem.id}`}>
              {heroItem.title}
            </h2>
            
            <p className="font-body text-sm md:text-base text-on-surface-variant mb-6 md:mb-8 max-w-xl leading-relaxed text-shadow line-clamp-3 md:line-clamp-3 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200" key={`overview-${heroItem.id}`}>
              {heroItem.overview}
            </p>
            
            <div className="flex flex-col md:flex-row flex-wrap items-stretch md:items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300" key={`btn-${heroItem.id}`}>
              <button 
                 onClick={(e) => {
                   e.stopPropagation();
                   import('../lib/store').then(({store}) => {
                     if (store.isTracked(heroItem.id)) {
                       store.untrackShow(heroItem.id);
                     } else {
                       store.trackShow(heroItem);
                     }
                   });
                 }}
                 className="w-full md:w-auto bg-primary hover:bg-primary-container text-white px-6 md:px-8 py-3.5 md:py-4 rounded-2xl md:rounded-xl font-label text-sm uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_0_20px_rgba(142,68,173,0.3)] hover:shadow-[0_0_30px_rgba(142,68,173,0.5)] transform hover:-translate-y-1"
              >
                <Plus size={20} />
                LİSTEYE EKLE
              </button>
            </div>
          </div>
          
          {/* Dots Indicator */}
          {heroItems.length > 1 && (
            <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 hidden md:flex items-center gap-2 z-30" onClick={(e) => e.stopPropagation()}>
              {heroItems.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveHeroIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeHeroIndex ? 'w-8 bg-primary shadow-[0_0_10px_rgba(142,68,173,0.8)]' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Carousels */}
      <div className="space-y-12 md:space-y-16">
        <CarouselRow title="Trendler">
          {trending.slice(1).map(item => (
            <ShowCard key={`trend-${item.type}-${item.id}`} item={item} type={item.type} onClick={onShowClick} />
          ))}
        </CarouselRow>

        <CarouselRow title="Popüler Diziler">
          {popularTv.map(item => (
            <ShowCard key={`tv-${item.id}`} item={item} type="tv" onClick={onShowClick} />
          ))}
        </CarouselRow>

        <CarouselRow title="Popüler Filmler">
          {popularMovies.map(item => (
            <ShowCard key={`movie-${item.id}`} item={item} type="movie" onClick={onShowClick} />
          ))}
        </CarouselRow>
        
        {upcoming && upcoming.length > 0 && (
          <CarouselRow title="Beklenen Diziler ve Filmler">
            {upcoming.map(item => (
              <ShowCard key={`upcoming-${item.id}`} item={item} type={item.type} onClick={onShowClick} />
            ))}
          </CarouselRow>
        )}
      </div>

      </div>
    </div>
  );
}
