import React, { useState, useEffect } from 'react';
import { X, Calendar, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import ShowCard from './ShowCard';

export default function ActorModal({ actorId, onClose, onShowClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(10);

  useEffect(() => {
    async function loadActor() {
      try {
        setLoading(true);
        const details = await api.getPersonDetails(actorId);
        setData(details);
      } catch (error) {
        console.error("Error loading actor details:", error);
      } finally {
        setLoading(false);
      }
    }
    
    if (actorId) loadActor();
    
    document.body.style.overflow = 'hidden';
    return () => document.body.style.overflow = '';
  }, [actorId]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div 
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 md:p-8 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-4xl max-h-[90vh] bg-[#0A0A0A] overflow-hidden rounded-[32px] shadow-2xl border border-white/5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 z-20 w-10 h-10 flex items-center justify-center bg-white/5 hover:bg-white/10 backdrop-blur-md rounded-full text-white transition-all duration-200"
        >
          <X size={20} />
        </button>

        <div className="flex-1 overflow-y-auto hide-scrollbar relative z-10">
          
          {/* Ambient Modal Backdrop */}
          <div className="absolute inset-0 z-[-1] opacity-10 pointer-events-none">
            <img src={data.profile_path} className="w-full h-full object-cover blur-[100px]" alt="" />
          </div>
          {/* Profile Header */}
          <div className="relative pt-12 md:pt-16 px-6 md:px-10 pb-8 bg-gradient-to-b from-surface-container-high/50 to-transparent">
            <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start">
              <div className="flex-shrink-0 w-32 h-32 md:w-48 md:h-48 rounded-full overflow-hidden border-4 border-surface-container-high shadow-2xl">
                {data.profile_path ? (
                  <img src={data.profile_path} alt={data.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-surface-container-high flex items-center justify-center text-4xl text-on-surface-variant font-bold">
                    {data.name.charAt(0)}
                  </div>
                )}
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <h1 className="font-display-lg text-3xl md:text-5xl font-extrabold text-on-surface mb-4">
                  {data.name}
                </h1>
                
                <div className="flex flex-col md:flex-row gap-2 md:gap-6 text-on-surface-variant text-sm mb-6 items-center md:items-start">
                  {data.birthday && (
                    <span className="flex items-center gap-1.5 font-medium glass-panel px-3 py-1.5 rounded-full">
                      <Calendar size={16} className="text-tertiary" /> 
                      {new Date(data.birthday).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                  )}
                  {data.place_of_birth && (
                    <span className="flex items-center gap-1.5 font-medium glass-panel px-3 py-1.5 rounded-full">
                      <MapPin size={16} className="text-secondary" /> 
                      {data.place_of_birth}
                    </span>
                  )}
                </div>

                <div className="text-left">
                  <h3 className="font-bold text-on-surface mb-2">Biyografi</h3>
                  <p className="font-body-md text-on-surface-variant text-sm leading-relaxed max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {data.biography}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Known For Section */}
          <div className="px-6 md:px-10 pb-10">
            <h2 className="font-headline-lg-mobile text-2xl font-bold text-on-surface mb-6">
              Yer Aldığı Yapımlar
            </h2>
            
            {data.shows && data.shows.length > 0 ? (
              <div className="flex flex-col items-center">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 w-full">
                  {data.shows.slice(0, visibleCount).map(show => (
                    <ShowCard 
                      key={`${show.type}-${show.id}`} 
                      item={show} 
                      type={show.type} 
                      onClick={(id, type) => {
                        onClose();
                        onShowClick(id, type);
                      }} 
                    />
                  ))}
                </div>
                {visibleCount < data.shows.length && (
                  <button 
                    onClick={() => setVisibleCount(prev => prev + 10)}
                    className="mt-8 px-8 py-3 rounded-full font-bold text-sm bg-white/5 hover:bg-white/10 text-on-surface border border-white/10 transition-all shadow-lg hover:shadow-glow"
                  >
                    Daha Fazla Yükle ({data.shows.length - visibleCount} kaldı)
                  </button>
                )}
              </div>
            ) : (
              <p className="text-on-surface-variant italic">Bilinen bir yapım bulunamadı.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
