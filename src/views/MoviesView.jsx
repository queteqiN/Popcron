import React, { useState, useEffect } from 'react';
import { Film, CheckCircle, Clock, Trash2 } from 'lucide-react';
import { store } from '../lib/store';
import CarouselRow from '../components/CarouselRow';

export default function MoviesView({ onShowClick }) {
  const [history, setHistory] = useState([]);
  const [planToWatch, setPlanToWatch] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const updateData = () => {
      const userShows = store.getUserShows();
      
      // 1. Get History (Son İzlenen Filmler)
    // Film history can be derived from either watch history or just completed shows.
    // Let's use completed shows sorted by lastUpdated.
    const watchedMovies = Object.values(userShows)
      .filter(s => s.showData && s.showData.type === 'movie' && s.status === 'completed')
      .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated))
      .slice(0, 50); // Limit to 50
      
    setHistory(watchedMovies);

    // 2. Get Plan to Watch (İzlenecekler)
    const planned = Object.values(userShows)
      .filter(s => s.showData && s.showData.type === 'movie' && (s.status === 'plan' || s.status === 'watching'))
      .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
      
    setPlanToWatch(planned);
    };

    updateData();
    window.addEventListener('storage', updateData);
    return () => window.removeEventListener('storage', updateData);
  }, [refreshKey]);

  const handleMarkWatched = (e, showId) => {
    e.stopPropagation();
    store.updateShowStatus(showId, 'completed');
    store.addWatchHistoryEvent(showId, 1, 1, 120, new Date().toISOString());
    setRefreshKey(k => k + 1);
  };
  
  const handleRemove = (e, showId) => {
    e.stopPropagation();
    if(window.confirm('Bu filmi listeden çıkarmak istediğinize emin misiniz?')) {
      store.untrackShow(showId);
      setRefreshKey(k => k + 1);
    }
  };

  return (
    <div className="w-full h-full pb-24 px-container-mobile md:px-container-desktop overflow-y-auto hide-scrollbar pt-8">
      
      {/* HISTORY - Yatay Kaydırma */}
      {history.length > 0 && (
        <div className="mb-12">
          <CarouselRow title={
            <span className="flex items-center gap-2">
              <Clock size={24} className="text-green-400" /> Son İzlenen Filmler
            </span>
          }>
            {history.map((item) => (
              <div 
                key={`hist-${item.showData.id}`}
                className="cursor-pointer group h-full"
                onClick={() => onShowClick(item.showData.id, 'movie')}
              >
                <div className="w-full aspect-[2/3] rounded-xl overflow-hidden relative border border-white/10 group-hover:border-green-400/50 transition-colors shadow-lg mb-3">
                  <img src={item.showData.poster} alt={item.showData.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-2 right-2 bg-green-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-md">
                    İzlendi
                  </div>
                </div>
                <h3 className="font-bold text-sm text-on-surface line-clamp-1 group-hover:text-green-400 transition-colors">{item.showData.title}</h3>
              </div>
            ))}
          </CarouselRow>
        </div>
      )}

      {/* PLAN TO WATCH - Dikey Liste */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
          <Film size={24} className="text-primary" /> İzlenecek Filmler
        </h2>
        
        {planToWatch.length > 0 ? (
          <div className="flex flex-col gap-4 max-w-4xl">
            {planToWatch.map(item => (
              <div 
                key={item.showData.id}
                onClick={() => onShowClick(item.showData.id, 'movie')}
                className="flex items-center gap-4 p-4 rounded-2xl glass-panel border border-white/5 hover:bg-white/5 transition-all cursor-pointer group hover:border-white/10 hover:shadow-lg"
              >
                <div className="w-20 md:w-24 aspect-[2/3] rounded-lg overflow-hidden flex-shrink-0 relative">
                  <img src={item.showData.poster} alt={item.showData.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h3 className="font-bold text-base md:text-lg text-on-surface line-clamp-1 group-hover:text-primary transition-colors">{item.showData.title}</h3>
                  <p className="text-sm text-on-surface-variant font-medium mt-1">
                    {item.showData.genres?.slice(0, 3).join(', ')}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 mr-2">
                  <button 
                    onClick={(e) => handleMarkWatched(e, item.showData.id)}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full border-2 border-white/10 hover:border-green-400 flex items-center justify-center transition-all group/btn hover:bg-green-400/10"
                    title="İzlendi Olarak İşaretle"
                  >
                    <CheckCircle size={20} className="text-white/50 group-hover/btn:text-green-400 transition-colors" />
                  </button>
                  <button 
                    onClick={(e) => handleRemove(e, item.showData.id)}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full border-2 border-white/10 hover:border-red-400 flex items-center justify-center transition-all group/btn hover:bg-red-400/10"
                    title="Listeden Çıkar"
                  >
                    <Trash2 size={20} className="text-white/50 group-hover/btn:text-red-400 transition-colors" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-8 rounded-3xl text-center flex flex-col items-center justify-center border border-white/5 w-full">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4">
              <Film size={32} className="text-on-surface-variant" />
            </div>
            <h3 className="text-xl font-bold text-on-surface mb-2">Listen Bomboş!</h3>
            <p className="text-on-surface-variant max-w-md">Şu an izlemeyi planladığın bir film bulunmuyor. Yeni bir film bulmak için Keşfet veya Arama bölümüne göz at.</p>
          </div>
        )}
      </div>

    </div>
  );
}
