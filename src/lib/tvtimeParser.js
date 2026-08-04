import * as XLSX from 'xlsx';
import { api } from './api';
import { store } from './store';

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export async function parseTVTimeExcel(file, onProgress, onComplete) {
  const reader = new FileReader();
  
  reader.onload = async (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      const moviesData = workbook.Sheets['Filmler'] ? XLSX.utils.sheet_to_json(workbook.Sheets['Filmler']) : [];
      const showsData = workbook.Sheets['Diziler'] ? XLSX.utils.sheet_to_json(workbook.Sheets['Diziler']) : [];
      
      // Extract unique titles (process all records)
      const uniqueMovies = [...new Set(moviesData.map(m => m.Title))];
      
      // For TV shows, group episodes by Title
      const showGroups = {};
      showsData.forEach(ep => {
        if (!showGroups[ep.Title]) {
          showGroups[ep.Title] = [];
        }
        showGroups[ep.Title].push(ep);
      });
      
      const uniqueShows = Object.keys(showGroups);
      
      const totalItems = uniqueMovies.length + uniqueShows.length;
      let processed = 0;
      let notFound = [];
      let importedCount = { movies: 0, episodes: 0, watchlist: 0 };
      
      // 1. Process Movies sequentially
      for (const movieTitle of uniqueMovies) {
        onProgress(`Film aranıyor: ${movieTitle}`, processed, totalItems);
        const searchResults = await api.searchShows(movieTitle);
        const movieResults = searchResults.filter(r => r.type === 'movie');
        let match = movieResults.find(r => r.title?.toLowerCase() === movieTitle.toLowerCase() || r.original_title?.toLowerCase() === movieTitle.toLowerCase());
        if (!match) match = movieResults[0];
        
        if (match) {
          const movieRecords = moviesData.filter(m => m.Title === movieTitle);
          const isWatched = movieRecords.some(m => m['Is Watched'] === true || m['Is Watched'] === 'true' || m['Is Watched'] === 1);
          
          if (isWatched) {
            if (store.getShowStatus(match.id) !== 'completed') {
              const watchedRecords = movieRecords.filter(m => m['Is Watched'] === true || m['Is Watched'] === 'true' || m['Is Watched'] === 1);
              const latestWatch = watchedRecords[0]['Watched At']; 
              const parsedDate = parseDateString(latestWatch);
              
              store.trackShow(match, 'completed');
              store.addWatchHistoryEvent(match.id, 1, 1, 120, parsedDate.toISOString());
              importedCount.movies++;
            }
          } else {
            if (store.getShowStatus(match.id) !== 'completed' && store.getShowStatus(match.id) !== 'watching') {
              store.trackShow(match, 'plan_to_watch');
              importedCount.watchlist++;
            }
          }
        } else {
          notFound.push(`Film: ${movieTitle}`);
        }
        
        processed++;
        await delay(250); // API Rate Limit önlemi
      }
      
      // 2. Process TV Shows sequentially
      for (const showTitle of uniqueShows) {
        onProgress(`Dizi aranıyor: ${showTitle}`, processed, totalItems);
        const searchResults = await api.searchShows(showTitle);
        const tvResults = searchResults.filter(r => r.type === 'tv');
        let match = tvResults.find(r => r.title?.toLowerCase() === showTitle.toLowerCase() || r.original_title?.toLowerCase() === showTitle.toLowerCase());
        if (!match) match = tvResults[0];
        
        if (match) {
          const episodes = showGroups[showTitle];
          const hasWatchedAny = episodes.some(ep => ep['Is Watched'] === true || ep['Is Watched'] === 'true' || ep['Is Watched'] === 1);
          
          if (hasWatchedAny) {
            store.trackShow(match, store.getShowStatus(match.id) || 'watching');
            let addedAny = false;
            
            episodes.forEach(ep => {
              const isEpWatched = ep['Is Watched'] === true || ep['Is Watched'] === 'true' || ep['Is Watched'] === 1;
              if (isEpWatched) {
                const s = parseInt(ep.Season);
                const e = parseInt(ep.Episode);
                if (!store.isEpisodeWatched(match.id, s, e)) {
                  const parsedDate = parseDateString(ep['Watched At']);
                  store.toggleEpisodeWatched(match.id, s, e, 45, parsedDate.toISOString());
                  importedCount.episodes++;
                  addedAny = true;
                }
              }
            });
            
            if (addedAny) {
              store.trackShow(match, store.getShowStatus(match.id) || 'watching'); 
            }
          } else {
            if (!store.getShowStatus(match.id)) {
              store.trackShow(match, 'plan_to_watch');
              importedCount.watchlist++;
            }
          }
        } else {
          notFound.push(`Dizi: ${showTitle}`);
        }
        
        processed++;
        await delay(250);
      }
      
      onComplete({
        success: true,
        importedCount,
        notFound,
        message: `${importedCount.movies} film, ${importedCount.episodes} bölüm içe aktarıldı. ${importedCount.watchlist} yapım izleme listesine eklendi!`
      });
      
    } catch (error) {
      console.error("Parse error:", error);
      onComplete({ success: false, error: error.message });
    }
  };
  
  reader.readAsArrayBuffer(file);
}

// Helpers
function parseDateString(dateStr) {
  if (!dateStr) return new Date();
  try {
    const parts = dateStr.split(/[.\s:]+/);
    if (parts.length >= 5) {
      // DD.MM.YYYY HH:MM
      const day = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1;
      const year = parseInt(parts[2]);
      const hours = parseInt(parts[3]);
      const mins = parseInt(parts[4]);
      return new Date(year, month, day, hours, mins);
    }
    return new Date(dateStr);
  } catch (e) {
    return new Date();
  }
}
