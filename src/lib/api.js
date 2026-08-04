/* ==========================================================================
   BingeTrack - Multi-Source Master API Service
   5 Yıldızlı Topluluk Puanı Hesabı & Arama Yönetimi
   ========================================================================== */

import { store } from './store';
const TMDB_KEYS = [
  "4e44d9029b1270a757cddc766a1bcb63",
  "3fd094458216cf63155700e12d45c589",
  "a8b725305b82d80f4b305d15f94a085b",
  "256673bf54032a13539824ed2e336d39"
];

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w780";
const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

const INITIAL_MOCK_SHOWS = [
  { id: 66732, title: "Stranger Things", type: "tv", poster: "https://image.tmdb.org/t/p/w780/49WJfeN0moxb9IPfGn8b2ZZ5k.jpg", backdrop: "https://image.tmdb.org/t/p/original/56v2KjBlU4aDtYCRmR8zK7M83L.jpg", overview: "Gelecekteki dünyada doğaüstü olaylar.", genres: ["Bilim-Kurgu"], rating: 8.7, exact_release_date: "2016-07-15" }
];

const TMDB_GENRES = {
  28: 'Aksiyon', 12: 'Macera', 16: 'Animasyon', 35: 'Komedi', 80: 'Suç', 99: 'Belgesel', 18: 'Dram', 10751: 'Aile', 14: 'Fantastik', 36: 'Tarih', 27: 'Korku', 10402: 'Müzik', 9648: 'Gizem', 10749: 'Romantik', 878: 'Bilim-Kurgu', 10770: 'TV Filmi', 53: 'Gerilim', 10752: 'Savaş', 37: 'Vahşi Batı',
  10759: 'Aksiyon', 10762: 'Çocuk', 10763: 'Haber', 10764: 'Reality', 10765: 'Bilim-Kurgu', 10766: 'Pembe Dizi', 10767: 'Talk Show', 10768: 'Savaş'
};

const IMDB_SCORES = {
  278: 9.3, // Esaretin Bedeli / The Shawshank Redemption
  238: 9.2, // The Godfather / Baba
  155: 9.0, // The Dark Knight / Kara Şövalye
  240: 9.0, // The Godfather Part II
  122: 9.0, // The Lord of the Rings: The Return of the King
  680: 8.9, // Pulp Fiction / Ucuz Roman
  429: 8.8, // The Good, the Bad and the Ugly
  13: 8.8,  // Forrest Gump
  550: 8.8, // Fight Club / Dövüş Kulübü
  27205: 8.8, // Inception / Başlangıç
  157336: 8.7, // Interstellar / Yıldızlararası
  66732: 8.7, // Stranger Things
  1396: 9.5, // Breaking Bad
};

class ApiService {
  constructor() {
    this.keyIndex = 0;
    this.showCache = new Map();
    this.imageBaseUrl = null;
    this.genres = { movie: {}, tv: {} };
  }

  _filterWatched(shows) {
    if (!shows || !store) return shows;
    try {
      return shows.filter(show => store.getShowStatus(show.id) !== 'completed');
    } catch (e) {
      return shows;
    }
  }

  getApiKey() {
    return TMDB_KEYS[this.keyIndex] || TMDB_KEYS[0];
  }

  async getConfig() {
    try {
      const res = await fetch(`${TMDB_BASE_URL}/configuration?api_key=${this.getApiKey()}`);
      if (res.ok) {
        const data = await res.json();
        this.imageBaseUrl = data.images.secure_base_url;
      }
    } catch (e) {}
  }

  async getGenres(type = 'movie') {
    try {
      const res = await fetch(`${TMDB_BASE_URL}/genre/${type}/list?api_key=${this.getApiKey()}&language=tr-TR`);
      if (res.ok) {
        const data = await res.json();
        data.genres.forEach(g => {
          this.genres[type][g.id] = g.name;
        });
      }
    } catch (e) {}
  }

  normalizeQuery(str) {
    if (!str) return "";
    return str
      .replace(/\s*\(\d{4}\)$/, '')
      .replace(/ı/g, 'i').replace(/İ/g, 'I')
      .replace(/ş/g, 's').replace(/Ş/g, 'S')
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
      .replace(/ç/g, 'c').replace(/Ç/g, 'C')
      .replace(/ö/g, 'o').replace(/Ö/g, 'O')
      .replace(/ü/g, 'u').replace(/Ü/g, 'U');
  }

  shuffle(array) {
    let currentIndex = array.length, randomIndex;
    const newArr = [...array];
    while (currentIndex !== 0) {
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [newArr[currentIndex], newArr[randomIndex]] = [newArr[randomIndex], newArr[currentIndex]];
    }
    return newArr;
  }

  // --- Popüler Kült Diziler ---
  async getPopularTvShows(page = 1) {
    const key = this.getApiKey();
    try {
      const [res1, res2] = await Promise.all([
        fetch(`${TMDB_BASE_URL}/tv/popular?api_key=${key}&language=tr-TR&page=${page}`),
        fetch(`${TMDB_BASE_URL}/tv/popular?api_key=${key}&language=tr-TR&page=${page + 1}`)
      ]);
      let results = [];
      if (res1.ok) {
        const d1 = await res1.json();
        results.push(...d1.results.map(r => ({ ...r, media_type: 'tv' })));
      }
      if (res2.ok) {
        const d2 = await res2.json();
        results.push(...d2.results.map(r => ({ ...r, media_type: 'tv' })));
      }
      const filtered = results.filter(item => 
        item.vote_count >= 100 && 
        !item.name.includes("Coronation") && 
        !item.name.includes("EastEnders") &&
        !item.name.includes("Tagesschau") &&
        !item.name.includes("News") &&
        !item.name.includes("WWE")
      );
      const formatted = this.formatTmdbShows(filtered);
      if (formatted.length > 0) return this.shuffle(this._filterWatched(formatted));
    } catch (e) {}
    return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS.filter(s => s.type !== 'movie')));
  }

  // --- Popüler Kült Filmler ---
  async getPopularMovies(page = 1) {
    const key = this.getApiKey();
    try {
      const [res1, res2] = await Promise.all([
        fetch(`${TMDB_BASE_URL}/movie/top_rated?api_key=${key}&language=tr-TR&page=${page}&vote_count.gte=500`),
        fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${key}&language=tr-TR&page=${page}&vote_count.gte=500`)
      ]);
      let results = [];
      if (res1.ok) {
        const d1 = await res1.json();
        results.push(...d1.results.map(r => ({ ...r, media_type: 'movie' })));
      }
      if (res2.ok) {
        const d2 = await res2.json();
        results.push(...d2.results.map(r => ({ ...r, media_type: 'movie' })));
      }
      const formatted = this.formatTmdbShows(results);
      if (formatted.length > 0) return this.shuffle(this._filterWatched(formatted));
    } catch (e) {}
    return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS.filter(s => s.type === 'movie')));
  }

  // --- GELECEK VE BEKLENEN YAPIMLAR ---
  async getUpcomingMedia(typeFilter = 'all') {
    const key = this.getApiKey();
    let results = [];
    const todayStr = new Date().toISOString().split('T')[0];

    if (typeFilter === 'all' || typeFilter === 'movies') {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/discover/movie?api_key=${key}&language=tr-TR&page=1&primary_release_date.gte=${todayStr}&sort_by=popularity.desc`);
        if (res.ok) {
          const data = await res.json();
          const movies = data.results
            .filter(m => m.poster_path)
            .map(r => ({
              ...r,
              media_type: 'movie',
              upcoming_tag: r.release_date ? `Vizyon: ${r.release_date}` : 'Yakında Vizyonda 🎬'
            }));
          results.push(...this.formatTmdbShows(movies));
        }
      } catch (e) {}
    }

    if (typeFilter === 'all' || typeFilter === 'shows') {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/discover/tv?api_key=${key}&language=tr-TR&page=1&first_air_date.gte=${todayStr}&sort_by=popularity.desc`);
        if (res.ok) {
          const data = await res.json();
          const tvs = data.results.filter(item => item.poster_path && !item.name.includes("WWE"))
          .map(r => ({
            ...r,
            media_type: 'tv',
            upcoming_tag: r.first_air_date ? `Yayın: ${r.first_air_date}` : 'Yakında 🗓️'
          }));
          results.push(...this.formatTmdbShows(tvs));
        }
      } catch (e) {}
    }

    return this.shuffle(this._filterWatched(results));
  }

  // --- Tür ve Medya Tipi Bazlı Çekici ---
  async getShowsByGenre(genreId, mediaType = 'all') {
    const p1 = Math.floor(Math.random() * 3) + 1;
    const p2 = p1 + 1;
    if (!genreId || genreId === 'all') {
      if (mediaType === 'tv') return (await this.getPopularTvShows(p1)).slice(0, 21);
      if (mediaType === 'movie') return (await this.getPopularMovies(p1)).slice(0, 21);
      return (await this.getTrendingShows()).slice(0, 21);
    }

    const key = this.getApiKey();
    const gId = parseInt(genreId);

    const tvGenreMap = {
      878: 10765,
      28: 10759,
      27: 10765,
      14: 10765
    };

    const tvGenreId = tvGenreMap[gId] || gId;
    let shows = [];

    try {
      if (mediaType === 'movie' || mediaType === 'all') {
        const [mRes1, mRes2] = await Promise.all([
          fetch(`${TMDB_BASE_URL}/discover/movie?api_key=${key}&language=tr-TR&with_genres=${gId}&sort_by=vote_count.desc&vote_average.gte=6.0&page=${p1}`),
          fetch(`${TMDB_BASE_URL}/discover/movie?api_key=${key}&language=tr-TR&with_genres=${gId}&sort_by=vote_count.desc&vote_average.gte=6.0&page=${p2}`)
        ]);
        if (mRes1.ok) {
          const mData = await mRes1.json();
          shows.push(...this.formatTmdbShows(mData.results.map(r => ({ ...r, media_type: 'movie' }))));
        }
        if (mRes2.ok) {
          const mData = await mRes2.json();
          shows.push(...this.formatTmdbShows(mData.results.map(r => ({ ...r, media_type: 'movie' }))));
        }
      }

      if (mediaType === 'tv' || mediaType === 'all') {
        const [tvRes1, tvRes2] = await Promise.all([
          fetch(`${TMDB_BASE_URL}/discover/tv?api_key=${key}&language=tr-TR&with_genres=${tvGenreId}&sort_by=vote_count.desc&vote_average.gte=6.0&page=${p1}`),
          fetch(`${TMDB_BASE_URL}/discover/tv?api_key=${key}&language=tr-TR&with_genres=${tvGenreId}&sort_by=vote_count.desc&vote_average.gte=6.0&page=${p2}`)
        ]);
        if (tvRes1.ok) {
          const tvData = await tvRes1.json();
          shows.push(...this.formatTmdbShows(tvData.results.filter(t => !t.name.includes("Tagesschau")).map(r => ({ ...r, media_type: 'tv' }))));
        }
        if (tvRes2.ok) {
          const tvData = await tvRes2.json();
          shows.push(...this.formatTmdbShows(tvData.results.filter(t => !t.name.includes("Tagesschau")).map(r => ({ ...r, media_type: 'tv' }))));
        }
      }
    } catch (e) {}

    if (shows.length === 0) {
      if (mediaType === 'movie') return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS.filter(s => s.type === 'movie')));
      if (mediaType === 'tv') return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS.filter(s => s.type !== 'movie')));
      return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS));
    }
    
    // Filter out duplicate IDs that TMDB might return across pages
    const uniqueShows = [];
    const seenIds = new Set();
    for (const s of shows) {
      if (!seenIds.has(s.id)) {
        seenIds.add(s.id);
        uniqueShows.push(s);
      }
    }

    return this.shuffle(this._filterWatched(uniqueShows)).slice(0, 21);
  }

  // Keşfet & Trendler
  async getTrendingShows() {
    let shows = [];
    const key = this.getApiKey();

    try {
      const [tvRes1, tvRes2, movieRes1, movieRes2] = await Promise.all([
        fetch(`${TMDB_BASE_URL}/tv/popular?api_key=${key}&language=tr-TR&page=1`),
        fetch(`${TMDB_BASE_URL}/tv/popular?api_key=${key}&language=tr-TR&page=2`),
        fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${key}&language=tr-TR&page=1`),
        fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${key}&language=tr-TR&page=2`)
      ]);

      const processMovies = async (res) => {
        if (res.ok) {
          const data = await res.json();
          const movies = data.results.filter(m => m.vote_count >= 200).map(r => ({ ...r, media_type: 'movie' }));
          shows.push(...this.formatTmdbShows(movies));
        }
      };
      
      const processTv = async (res) => {
        if (res.ok) {
          const data = await res.json();
          const tvs = data.results.filter(t => t.vote_count >= 100 && !t.name.includes("WWE") && !t.name.includes("Tagesschau")).map(r => ({ ...r, media_type: 'tv' }));
          shows.push(...this.formatTmdbShows(tvs));
        }
      };

      await Promise.all([
        processMovies(movieRes1),
        processMovies(movieRes2),
        processTv(tvRes1),
        processTv(tvRes2)
      ]);
    } catch (e) {}

    if (shows.length === 0) {
      return this.shuffle(this._filterWatched(INITIAL_MOCK_SHOWS));
    }

    return this.shuffle(this._filterWatched(shows));
  }

  // --- AKILLI DEVAM FİLMİ & SERİ ÖNERİ MOTORU ---
  async getRecommendations(showId, type = 'movie') {
    const key = this.getApiKey();

    if (type === 'movie') {
      try {
        const movieDetailRes = await fetch(`${TMDB_BASE_URL}/movie/${showId}?api_key=${key}&language=tr-TR`);
        if (movieDetailRes.ok) {
          const movieDetail = await movieDetailRes.json();
          
          if (movieDetail.belongs_to_collection) {
            const collectionId = movieDetail.belongs_to_collection.id;
            const collectionRes = await fetch(`${TMDB_BASE_URL}/collection/${collectionId}?api_key=${key}&language=tr-TR`);
            
            if (collectionRes.ok) {
              const collectionData = await collectionRes.json();
              if (collectionData.parts && collectionData.parts.length > 0) {
                const collectionParts = collectionData.parts
                  .filter(p => p.id !== parseInt(showId))
                  .map(p => ({ ...p, media_type: 'movie' }));
                
                collectionParts.sort((a, b) => {
                  const dateA = a.release_date || '2099';
                  const dateB = b.release_date || '2099';
                  return dateA.localeCompare(dateB);
                });

                const collectionShows = this.formatTmdbShows(collectionParts);
                if (collectionShows.length >= 10) {
                  return this._filterWatched(collectionShows).slice(0, 10);
                }

                const recRes = await fetch(`${TMDB_BASE_URL}/movie/${showId}/recommendations?api_key=${key}&language=tr-TR&page=1`);
                if (recRes.ok) {
                  const recData = await recRes.json();
                  const recShows = this.formatTmdbShows(recData.results.map(r => ({ ...r, media_type: 'movie' })))
                    .filter(r => r.id !== parseInt(showId) && !collectionShows.some(cs => cs.id === r.id));
                  
                  return this._filterWatched([...collectionShows, ...recShows]).slice(0, 10);
                }

                return collectionShows;
              }
            }
          }

          const cleanTitle = movieDetail.title || movieDetail.original_title || '';
          const baseKeyword = cleanTitle.replace(/\s*\d+$/, '').replace(/:\s*.*$/, '').trim();
          
          if (baseKeyword.length > 3 && baseKeyword !== cleanTitle) {
            const searchRes = await fetch(`${TMDB_BASE_URL}/search/movie?api_key=${key}&language=tr-TR&query=${encodeURIComponent(baseKeyword)}`);
            if (searchRes.ok) {
              const searchData = await searchRes.json();
              const seriesMovies = searchData.results
                .filter(m => m.id !== parseInt(showId) && m.poster_path)
                .map(m => ({ ...m, media_type: 'movie' }));
              
              if (seriesMovies.length > 0) {
                return this._filterWatched(this.formatTmdbShows(seriesMovies)).slice(0, 10);
              }
            }
          }
        }
      } catch (e) {}
    }

    const endpoint = type === 'movie' ? 'movie' : 'tv';
    try {
      const res = await fetch(`${TMDB_BASE_URL}/${endpoint}/${showId}/recommendations?api_key=${key}&language=tr-TR&page=1`);
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          return this.shuffle(this._filterWatched(this.formatTmdbShows(data.results.map(r => ({ ...r, media_type: type }))))).slice(0, 10);
        }
      }
    } catch (e) {}

    const trending = await this.getTrendingShows();
    return trending.slice(0, 10);
  }

  // Akıllı Arama
  async searchShows(query) {
    if (!query || query.trim() === '') return [];
    
    const rawQuery = query.trim();
    const cleanTitle = rawQuery.replace(/\s*\(\d{4}\)$/, '');
    const normalizedQuery = this.normalizeQuery(cleanTitle);

    const searchQueries = Array.from(new Set([
      cleanTitle,
      rawQuery,
      normalizedQuery
    ]));

    let allResults = [];
    const seenIds = new Set();

    for (const q of searchQueries) {
      if (allResults.length > 0) break; // Bulunca aramayı durdur (Rate limit koruması)

      try {
        const key = this.getApiKey();
        const res = await fetch(`${TMDB_BASE_URL}/search/multi?api_key=${key}&language=tr-TR&query=${encodeURIComponent(q)}&include_adult=false`);
        
        if (res.ok) {
          const data = await res.json();
          if (data.results && data.results.length > 0) {
            const formatted = this.formatTmdbShows(data.results);
            formatted.forEach(item => {
              if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                allResults.push(item);
              }
            });
          }
        }
      } catch (e) {}
    }

    return allResults;
  }

  // --- IŞIK HIZINDA DETAY ÇEKİCİ ---
  async getShowDetails(showId, type = null) {
    const cacheKey = `${showId}_${type || 'auto'}`;
    if (this.showCache.has(cacheKey)) {
      return this.showCache.get(cacheKey);
    }

    const mockShow = INITIAL_MOCK_SHOWS.find(s => s.id === parseInt(showId));
    if (mockShow) {
      this.showCache.set(cacheKey, mockShow);
      return mockShow;
    }

    const key = this.getApiKey();
    let result = null;

    if (type === 'movie') {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/movie/${showId}?api_key=${key}&language=tr-TR&append_to_response=credits`);
        if (res.ok) {
          const data = await res.json();
          result = this.formatTmdbMovieDetails(data);
        }
      } catch (e) {}
    } else if (type === 'tv') {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/tv/${showId}?api_key=${key}&language=tr-TR&append_to_response=credits`);
        if (res.ok) {
          const data = await res.json();
          result = await this.formatTmdbTvDetails(data, key);
        }
      } catch (e) {}
    }

    if (!result) {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/tv/${showId}?api_key=${key}&language=tr-TR&append_to_response=credits`);
        if (res.ok) {
          const data = await res.json();
          if (data.name && data.number_of_episodes !== undefined) {
            result = await this.formatTmdbTvDetails(data, key);
          }
        }
      } catch (e) {}
    }

    if (!result) {
      try {
        const res = await fetch(`${TMDB_BASE_URL}/movie/${showId}?api_key=${key}&language=tr-TR&append_to_response=credits`);
        if (res.ok) {
          const data = await res.json();
          result = this.formatTmdbMovieDetails(data);
        }
      } catch (e) {}
    }

    if (!result) result = INITIAL_MOCK_SHOWS[0];

    this.showCache.set(cacheKey, result);
    return result;
  }


  // --- Formatlama Fonksiyonları ---
  formatTmdbShows(results) {
    const uniqueIds = new Set();
    const uniqueResults = [];
    
    for (const item of results) {
      if (!uniqueIds.has(item.id)) {
        uniqueIds.add(item.id);
        uniqueResults.push(item);
      }
    }

    return uniqueResults
      .filter(item => item.poster_path || item.backdrop_path || item.profile_path)
      .map(item => {
        if (item.media_type === 'person') {
          return {
            id: item.id,
            title: item.name,
            type: 'person',
            rating: 0,
            community_rating_5: 0,
            is_unreleased: false,
            genres: ['Oyuncu'],
            overview: item.known_for_department || 'Oyuncu',
            poster: item.profile_path ? `${TMDB_IMAGE_BASE}${item.profile_path}` : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=780&q=80",
            backdrop: null,
            release_date: 'Oyuncu',
            status: 'Oyuncu'
          };
        }

        const isMovie = item.media_type === 'movie' || (!item.first_air_date && item.release_date);
        
        let releasePill = item.upcoming_tag || null;
        if (!releasePill) {
          if (isMovie) releasePill = item.release_date ? item.release_date.substring(0, 4) : 'Film';
          else releasePill = item.first_air_date ? item.first_air_date.substring(0, 4) : 'Dizi';
        }

        let isFuture = false;
        if (item.release_date && new Date(item.release_date) > new Date()) isFuture = true;
        if (item.first_air_date && new Date(item.first_air_date) > new Date()) isFuture = true;

        let ratingVal = 0;
        if (!isFuture && item.vote_average && item.vote_average > 0) {
          ratingVal = IMDB_SCORES[item.id] || (Math.round(item.vote_average * 10) / 10);
        }
        const communityRating5 = Math.min(Math.round((ratingVal / 2) * 10) / 10, 5.0);

        return {
          id: item.id,
          title: item.title || item.name || item.original_title || item.original_name || "İsimsiz",
          original_title: item.original_title || item.original_name || item.title || item.name,
          type: isMovie ? "movie" : "tv",
          rating: ratingVal,
          community_rating_5: communityRating5,
          is_unreleased: isFuture,
          genres: item.genre_ids && item.genre_ids.length > 0 
            ? [...new Set(item.genre_ids.map(id => TMDB_GENRES[id]).filter(Boolean))] 
            : (isMovie ? ["Sinema Filmi"] : ["TV Dizisi"]),
          genre_ids: item.genre_ids || [],
          overview: item.overview || "Özet bilgisi henüz eklenmemiş.",
          poster: item.poster_path ? `${TMDB_IMAGE_BASE}${item.poster_path}` : "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=780&q=80",
          backdrop: item.backdrop_path ? `${TMDB_BACKDROP_BASE}${item.backdrop_path}` : "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=2560&q=100",
          release_date: releasePill,
          exact_release_date: isMovie ? item.release_date : item.first_air_date,
          total_seasons: item.number_of_seasons || null,
          status: isMovie ? "Sinema Filmi" : "Devam Ediyor"
        };
      });
  }

  async formatTmdbTvDetails(data, key) {
    const validSeasons = (data.seasons || []).filter(s => s.season_number > 0);
    const totalSeasons = validSeasons.length;

    const seasons = validSeasons.map(s => {
      const eps = [];
      const epCount = s.episode_count || 1;
      for (let i = 1; i <= epCount; i++) {
        eps.push({
          ep_num: i,
          title: `Bölüm ${i}`,
          duration: data.episode_run_time?.[0] || 45,
          air_date: s.air_date || data.first_air_date || 'Bilinmiyor'
        });
      }
      return {
        season_number: s.season_number,
        episodes: eps
      };
    });
    
    seasons.sort((a, b) => a.season_number - b.season_number);
    let isFuture = false;
    if (data.first_air_date && new Date(data.first_air_date) > new Date()) isFuture = true;

    let ratingVal = 0;
    if (!isFuture && data.vote_average && data.vote_average > 0) {
      ratingVal = IMDB_SCORES[data.id] || (Math.round(data.vote_average * 10) / 10);
    }
    const communityRating5 = Math.min(Math.round((ratingVal / 2) * 10) / 10, 5.0);

    const cast = data.credits?.cast
      ? data.credits.cast.slice(0, 6).map(c => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profile_path: c.profile_path ? `${TMDB_IMAGE_BASE}${c.profile_path}` : null
        }))
      : [];

    return {
      id: data.id,
      title: data.name || data.original_name,
      type: "tv",
      rating: ratingVal,
      community_rating_5: communityRating5,
      genres: data.genres ? data.genres.map(g => g.name) : ["TV Dizisi"],
      overview: data.overview || "Özet bulunmuyor.",
      poster: data.poster_path ? `${TMDB_IMAGE_BASE}${data.poster_path}` : "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=780&q=80",
      backdrop: data.backdrop_path ? `${TMDB_BACKDROP_BASE}${data.backdrop_path}` : "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=2560&q=100",
      status: data.status === "Ended" ? "Tamamlandı" : "Devam Ediyor",
      exact_release_date: data.first_air_date,
      total_seasons: totalSeasons,
      cast,
      seasons
    };
  }

  formatTmdbMovieDetails(data) {
    let isFuture = false;
    if (data.release_date && new Date(data.release_date) > new Date()) isFuture = true;

    let ratingVal = 0;
    if (!isFuture && data.vote_average && data.vote_average > 0) {
      ratingVal = IMDB_SCORES[data.id] || (Math.round(data.vote_average * 10) / 10);
    }
    const communityRating5 = Math.min(Math.round((ratingVal / 2) * 10) / 10, 5.0);

    const cast = data.credits?.cast
      ? data.credits.cast.slice(0, 6).map(c => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profile_path: c.profile_path ? `${TMDB_IMAGE_BASE}${c.profile_path}` : null
        }))
      : [];

    return {
      id: data.id,
      title: data.title || data.original_title,
      type: "movie",
      rating: ratingVal,
      community_rating_5: communityRating5,
      is_unreleased: isFuture,
      genres: data.genres ? data.genres.map(g => g.name) : ["Sinema Filmi"],
      overview: data.overview || "Özet bilgisi henüz eklenmemiş.",
      poster: data.poster_path ? `${TMDB_IMAGE_BASE}${data.poster_path}` : "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=780&q=80",
      backdrop: data.backdrop_path ? `${TMDB_BACKDROP_BASE}${data.backdrop_path}` : "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=2560&q=100",
      status: "Sinema Filmi",
      exact_release_date: data.release_date,
      total_seasons: 1,
      cast,
      seasons: [
        {
          season_number: 1,
          episodes: [
            {
              ep_num: 1,
              title: `${data.title || 'Film'} (Filmi İzledim)`,
              duration: data.runtime || 120,
              air_date: data.release_date || '2024-01-01'
            }
          ]
        }
      ]
    };
  }

  async getPersonDetails(personId) {
    const key = this.getApiKey();
    try {
      const res = await fetch(`${TMDB_BASE_URL}/person/${personId}?api_key=${key}&language=tr-TR&append_to_response=combined_credits`);
      if (res.ok) {
        const data = await res.json();
        const castCredits = data.combined_credits?.cast || [];
        const badGenres = [10767, 99, 10763, 10764]; // Talk Show, Doc, News, Reality
        const filteredCredits = castCredits.filter(item => {
          if (!item.poster_path) return false;
          if (item.character && item.character.toLowerCase().includes('self')) return false;
          if (item.genre_ids && item.genre_ids.some(g => badGenres.includes(g))) return false;
          return true;
        });

        const formattedCredits = this.formatTmdbShows(
          filteredCredits.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))
        );
        return {
          id: data.id,
          name: data.name,
          biography: data.biography || "Biyografi bilgisi henüz eklenmemiş.",
          profile_path: data.profile_path ? `${TMDB_IMAGE_BASE}${data.profile_path}` : null,
          known_for_department: data.known_for_department || "Oyunculuk",
          birthday: data.birthday || null,
          place_of_birth: data.place_of_birth || null,
          shows: formattedCredits
        };
      }
    } catch (e) {}

    // Fallback for mock person if API call fails
    const mockPersonMap = {
      17419: { name: "Bryan Cranston", birthday: "1956-03-07", place_of_birth: "Canoga Park, California, ABD" },
      84497: { name: "Aaron Paul", birthday: "1979-08-27", place_of_birth: "Emmett, Idaho, ABD" },
      13524: { name: "Anna Gunn", birthday: "1968-08-11", place_of_birth: "Santa Fe, New Mexico, ABD" },
      14344: { name: "Dean Norris", birthday: "1963-04-08", place_of_birth: "South Bend, Indiana, ABD" },
      22002: { name: "Betsy Brandt", birthday: "1973-03-14", place_of_birth: "Bay City, Michigan, ABD" },
      14345: { name: "RJ Mitte", birthday: "1992-08-21", place_of_birth: "Jackson, Mississippi, ABD" },
      1356210: { name: "Millie Bobby Brown", birthday: "2004-02-19", place_of_birth: "Marbella, İspanya" },
      1190668: { name: "Timothée Chalamet", birthday: "1995-12-27", place_of_birth: "New York City, ABD" }
    };
    const mockInfo = mockPersonMap[personId] || {};

    return {
      id: personId,
      name: mockInfo.name || "Oyuncu Bilgisi",
      birthday: mockInfo.birthday || "1980-01-01",
      place_of_birth: mockInfo.place_of_birth || "California, ABD",
      biography: "Oyuncu biyografisine şu anda ulaşılamıyor.",
      profile_path: null,
      shows: INITIAL_MOCK_SHOWS
    };
  }
}

export const api = new ApiService();
