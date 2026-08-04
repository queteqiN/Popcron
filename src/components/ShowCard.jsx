import React from 'react';
import { Play } from 'lucide-react';

export default function ShowCard({ item, type, onClick, nextInfo, onQuickWatch }) {
  if (!item) return null;

  const year = item.exact_release_date 
    ? new Date(item.exact_release_date).getFullYear() 
    : '';

  return (
    <div 
      className="group relative rounded-2xl overflow-hidden glass-panel border border-white/5 movie-card-hover cursor-pointer"
      style={{ aspectRatio: '2/3' }}
      onClick={() => onClick(item.id, type)}
    >
      <img 
        className="absolute inset-0 w-full h-full object-cover" 
        src={item.poster} 
        alt={item.title} 
      />
      
      {/* Gradients */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity"></div>
      
      {/* IMDb Badge */}
      <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md flex items-center gap-1 border border-white/10 shadow-lg">
        <span className="font-label text-tertiary text-xs font-bold">IMDb</span>
        <span className="font-body text-white text-xs font-bold">{item.rating || 'N/A'}</span>
      </div>
      
      {/* Hover Play Button */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-16 h-16 rounded-full bg-primary/20 backdrop-blur-sm flex items-center justify-center border border-primary/50 shadow-glow">
          <Play size={32} className="text-primary ml-1" fill="currentColor" />
        </div>
      </div>
      
      {/* Info Section */}
      <div className="absolute bottom-0 left-0 w-full p-4 transform translate-y-2 group-hover:translate-y-0 transition-transform bg-gradient-to-t from-black to-transparent">
        <h4 className="font-headline text-base md:text-lg font-bold text-white mb-1 line-clamp-1">{item.title}</h4>
        
        {nextInfo ? (
          <div className="flex items-center justify-between gap-2 mt-1">
            <p className="font-body text-xs text-primary font-bold line-clamp-1 bg-black/60 px-2 py-0.5 rounded-full border border-primary/30">
              {nextInfo}
            </p>
            <button
              onClick={onQuickWatch}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-primary border border-white/20 hover:border-primary flex items-center justify-center transition-colors shadow-glow shrink-0 z-10"
              title="İzlendi Olarak İşaretle"
            >
              <span className="material-symbols-outlined text-[16px] text-white">check</span>
            </button>
          </div>
        ) : (
          <p className="font-body text-xs text-on-surface-variant flex flex-wrap gap-2 items-center">
            {year && <span>{year}</span>}
            {year && <span className="w-1 h-1 rounded-full bg-white/30"></span>}
            <span className="text-secondary font-semibold line-clamp-1">{item.genres?.[0] || (type === 'movie' ? 'Film' : 'Dizi')}</span>
          </p>
        )}
      </div>
    </div>
  );
}
