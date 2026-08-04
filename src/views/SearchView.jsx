import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import ShowCard from '../components/ShowCard';
import { Loader } from 'lucide-react';

export default function SearchView({ query, onShowClick, onActorClick }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSearch() {
      if (!query || query.length < 3) {
        setResults([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await api.searchShows(query);
        setResults(data);
      } catch (error) {
        console.error("Arama hatası:", error);
      } finally {
        setLoading(false);
      }
    }
    loadSearch();
  }, [query]);

  return (
    <div className="px-container-mobile md:px-container-desktop py-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-headline text-3xl font-bold text-on-surface">
          <span className="text-primary">"{query}"</span> için sonuçlar
        </h2>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader size={40} className="animate-spin text-primary" />
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {results.map((item) => (
            <ShowCard 
              key={`search-${item.id}`} 
              item={item} 
              type={item.type || 'movie'} 
              onClick={(id, type) => type === 'person' && onActorClick ? onActorClick(id) : onShowClick(id, type)} 
            />
          ))}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
          <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant">search_off</span>
          </div>
          <h3 className="text-xl font-bold text-on-surface mb-2">Sonuç Bulunamadı</h3>
          <p className="text-on-surface-variant max-w-md">
            Aradığınız kelimeyle eşleşen bir dizi, film veya oyuncu bulamadık. Lütfen farklı kelimelerle tekrar deneyin.
          </p>
        </div>
      )}
    </div>
  );
}
