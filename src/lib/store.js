/* ==========================================================================
   BingeTrack - LocalStorage & Supabase State Manager
   Dizi & Film Ayrı Favori Tür Analiz Motoru
   ========================================================================== */
import { supabase } from './supabase';


const STORAGE_KEYS = {
  USER_SHOWS: 'bingetrack_user_shows',
  WATCHED_EPISODES: 'bingetrack_watched_episodes',
  REACTIONS: 'bingetrack_reactions',
  USER_RATINGS: 'bingetrack_user_ratings',
  USER_PROFILE: 'bingetrack_user_profile',
  THEME: 'bingetrack_theme',
  WATCH_HISTORY: 'bingetrack_watch_history'
};

class Store {
  constructor() {
    this.initStore();
    this.syncTimeout = null;
  }

  // --- SUPABASE BULUT SENKRONİZASYONU ---
  async syncToSupabase() {
    // Saniyede çok fazla istek atmasını engellemek için debounce
    if (this.syncTimeout) clearTimeout(this.syncTimeout);
    
    this.syncTimeout = setTimeout(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return; // Kullanıcı giriş yapmamışsa iptal et
      
      const profile_data = this.getUserProfile();
      const shows_data = this.getUserShows();
      const stats_data = {
        watched_episodes: this.getWatchedEpisodes(),
        reactions: this.getReactions(),
        ratings: this.getUserRatings(),
        history: this.getWatchHistory(),
        character_votes: this.getCharacterVotes()
      };

      try {
        await supabase.from('shared_lists').upsert({
          id: session.user.id,
          username: profile_data.username || null,
          profile_data,
          shows_data,
          stats_data,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
        console.log("Buluta senkronize edildi!");
      } catch (err) {
        console.error("Senkronizasyon hatası:", err);
      }
    }, 1500);
  }

  async forceSyncToSupabase() {
    if (this.syncTimeout) clearTimeout(this.syncTimeout);
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    
    const profile_data = this.getUserProfile();
    const shows_data = this.getUserShows();
    const stats_data = {
      watched_episodes: this.getWatchedEpisodes(),
      reactions: this.getReactions(),
      ratings: this.getUserRatings(),
      history: this.getWatchHistory(),
      character_votes: this.getCharacterVotes()
    };

    try {
      await supabase.from('shared_lists').upsert({
        id: session.user.id,
        username: profile_data.username || null,
        profile_data,
        shows_data,
        stats_data,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
      console.log("Buluta ZORUNLU senkronize edildi!");
    } catch (err) {
      console.error("Senkronizasyon hatası:", err);
    }
  }

  async loadFromSupabase() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    
    try {
      const { data, error } = await supabase.from('shared_lists').select('*').eq('id', session.user.id).single();
      
      if (error && error.code === 'PGRST116') {
         // Veritabanında henüz kaydı yoksa (yeni kullanıcı), mevcut local verileri tamamen temizle.
         this.clearAllData();
         console.log("Yeni kullanıcı için temiz sayfa açıldı.");
         return;
      }

      if (data) {
        // Buluttaki veri neyse (boş bile olsa) localStorage'ı EZ!
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(data.profile_data || this.getDefaultProfile()));
        localStorage.setItem(STORAGE_KEYS.USER_SHOWS, JSON.stringify(data.shows_data || {}));
        
        const stats = data.stats_data || {};
        localStorage.setItem(STORAGE_KEYS.WATCHED_EPISODES, JSON.stringify(stats.watched_episodes || {}));
        localStorage.setItem(STORAGE_KEYS.REACTIONS, JSON.stringify(stats.reactions || {}));
        localStorage.setItem(STORAGE_KEYS.USER_RATINGS, JSON.stringify(stats.ratings || {}));
        localStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify(stats.history || []));
        localStorage.setItem('bingetrack_character_votes', JSON.stringify(stats.character_votes || {}));
        
        console.log("Buluttan veriler indirildi ve yerel hafıza ezildi!");
      }
    } catch (e) {
      console.error("Yükleme hatası:", e);
    }
  }

  getDefaultProfile() {
    return {
      name: 'Sinema Sever',
      username: '',
      bio: 'Dizi ve film tutkunu. 🍿',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      banner: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=1200&auto=format&fit=crop&q=80'
    };
  }

  // Veriyi hem yerel hafızaya (RAM) hem de buluta (Supabase) yazan yardımcı fonksiyon
  _save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
    this.syncToSupabase();
  }

  initStore() {
    if (!localStorage.getItem(STORAGE_KEYS.USER_SHOWS)) {
      localStorage.setItem(STORAGE_KEYS.USER_SHOWS, JSON.stringify({}));
    }

    if (!localStorage.getItem(STORAGE_KEYS.WATCHED_EPISODES)) {
      localStorage.setItem(STORAGE_KEYS.WATCHED_EPISODES, JSON.stringify({}));
    }

    if (!localStorage.getItem(STORAGE_KEYS.WATCH_HISTORY)) {
      localStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.REACTIONS)) {
      localStorage.setItem(STORAGE_KEYS.REACTIONS, JSON.stringify({}));
    }

    if (!localStorage.getItem(STORAGE_KEYS.USER_RATINGS)) {
      localStorage.setItem(STORAGE_KEYS.USER_RATINGS, JSON.stringify({}));
    }

    if (!localStorage.getItem(STORAGE_KEYS.USER_PROFILE)) {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify({
        name: 'Sinema Sever',
        username: '',
        bio: 'Dizi ve film tutkunu. 🍿',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
        banner: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=1200&auto=format&fit=crop&q=80'
      }));
    }
  }

  getUserShows() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_SHOWS)) || {};
    } catch (e) {
      return {};
    }
  }

  isTracked(showId) {
    const shows = this.getUserShows();
    return !!shows[showId];
  }

  getShowStatus(showId) {
    const shows = this.getUserShows();
    return shows[showId] ? shows[showId].status : null;
  }

  trackShow(showData, status = 'watching') {
    const shows = this.getUserShows();
    shows[showData.id] = {
      showData: showData,
      status: status,
      addedAt: shows[showData.id]?.addedAt || new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };
    this._save(STORAGE_KEYS.USER_SHOWS, shows);
  }

  untrackShow(showId) {
    const shows = this.getUserShows();
    delete shows[showId];
    this._save(STORAGE_KEYS.USER_SHOWS, shows);
  }

  updateShowStatus(showId, status) {
    const shows = this.getUserShows();
    if (shows[showId]) {
      shows[showId].status = status;
      this._save(STORAGE_KEYS.USER_SHOWS, shows);
    }
  }

  toggleShowVisibility(showId) {
    const shows = this.getUserShows();
    if (shows[showId]) {
      shows[showId].isHidden = !shows[showId].isHidden;
      this._save(STORAGE_KEYS.USER_SHOWS, shows);
      return shows[showId].isHidden;
    }
    return false;
  }
  
  isShowHidden(showId) {
     const shows = this.getUserShows();
     return shows[showId]?.isHidden || false;
  }

  getWatchedEpisodes() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.WATCHED_EPISODES)) || {};
    } catch (e) {
      return {};
    }
  }

  getWatchHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.WATCH_HISTORY)) || [];
    } catch (e) {
      return [];
    }
  }

  addWatchHistoryEvent(showId, seasonNum, epNum, duration, timestamp) {
    const history = this.getWatchHistory();
    const date = timestamp ? new Date(timestamp) : new Date();
    const formattedDate = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    
    history.push({
      showId,
      seasonNum,
      epNum,
      duration: parseInt(duration) || 45,
      watchedAt: timestamp || date.toISOString(),
      dateStr: formattedDate // Gün/Ay/Yıl formatı
    });
    this._save(STORAGE_KEYS.WATCH_HISTORY, history);
  }

  isEpisodeWatched(showId, seasonNum, epNum) {
    const key = `${showId}_s${seasonNum}_e${epNum}`;
    const watched = this.getWatchedEpisodes();
    return !!watched[key];
  }

  toggleEpisodeWatched(showId, seasonNum, epNum, duration = 45, customWatchedAt = null) {
    const key = `${showId}_s${seasonNum}_e${epNum}`;
    const watched = this.getWatchedEpisodes();
    const shows = this.getUserShows();

    if (watched[key] && !customWatchedAt) {
      delete watched[key];
      this._save(STORAGE_KEYS.WATCHED_EPISODES, watched);
      
      const history = this.getWatchHistory();
      const filtered = history.filter(h => !(String(h.showId) === String(showId) && h.seasonNum === seasonNum && h.epNum === epNum));
      this._save(STORAGE_KEYS.WATCH_HISTORY, filtered);
      
      return false;
    } else {
      const watchedAt = customWatchedAt || new Date().toISOString();
      watched[key] = {
        watchedAt: watchedAt,
        duration: parseInt(duration) || 45
      };
      if (shows[showId]) {
        shows[showId].lastUpdated = new Date().toISOString();
        this._save(STORAGE_KEYS.USER_SHOWS, shows);
      }
      this._save(STORAGE_KEYS.WATCHED_EPISODES, watched);
      
      this.addWatchHistoryEvent(showId, seasonNum, epNum, duration, watchedAt);
      
      return true;
    }
  }

  markSeasonWatched(showId, seasonNum, episodes) {
    const watched = this.getWatchedEpisodes();
    const shows = this.getUserShows();
    episodes.forEach(ep => {
      const key = `${showId}_s${seasonNum}_e${ep.ep_num}`;
      if (!watched[key]) {
        const watchedAt = new Date().toISOString();
        watched[key] = {
          watchedAt: watchedAt,
          duration: parseInt(ep.duration) || 45
        };
        this.addWatchHistoryEvent(showId, seasonNum, ep.ep_num, ep.duration, watchedAt);
      }
    });
    if (shows[showId]) {
      shows[showId].lastUpdated = new Date().toISOString();
      this._save(STORAGE_KEYS.USER_SHOWS, shows);
    }
    this._save(STORAGE_KEYS.WATCHED_EPISODES, watched);
  }

  unmarkSeasonWatched(showId, seasonNum, episodes) {
    const watched = this.getWatchedEpisodes();
    episodes.forEach(ep => {
      const key = `${showId}_s${seasonNum}_e${ep.ep_num}`;
      delete watched[key];
    });
    this._save(STORAGE_KEYS.WATCHED_EPISODES, watched);
  }

  // --- GERİ ALINABİLİR TEPKİ MOTORU ---
  getReactions() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.REACTIONS)) || {};
    } catch (e) {
      return {};
    }
  }

  toggleReaction(showId, seasonNum, epNum, emoji) {
    const key = `${showId}_s${seasonNum}_e${epNum}`;
    const reactions = this.getReactions();
    if (reactions[key] === emoji) {
      delete reactions[key];
      this._save(STORAGE_KEYS.REACTIONS, reactions);
      return null;
    } else {
      reactions[key] = emoji;
      this._save(STORAGE_KEYS.REACTIONS, reactions);
      return emoji;
    }
  }

  getEpisodeReaction(showId, seasonNum, epNum) {
    const key = `${showId}_s${seasonNum}_e${epNum}`;
    const reactions = this.getReactions();
    return reactions[key] || null;
  }

  // --- KİŞİSEL PUANLAMA MOTORU ---
  getUserRatings() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_RATINGS)) || {};
    } catch (e) {
      return {};
    }
  }

  getUserRating(showId) {
    const ratings = this.getUserRatings();
    return ratings[showId] || 0;
  }

  async setUserRating(showId, rating) {
    const ratings = this.getUserRatings();
    let newRating = null;
    if (ratings[showId] === rating) {
      delete ratings[showId];
    } else {
      ratings[showId] = rating;
      newRating = rating;
    }
    this._save(STORAGE_KEYS.USER_RATINGS, ratings);

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      if (newRating !== null) {
        await supabase.from('global_ratings').upsert({
          show_id: String(showId),
          user_id: session.user.id,
          rating: newRating,
          updated_at: new Date().toISOString()
        }, { onConflict: 'show_id, user_id' });
      } else {
        await supabase.from('global_ratings').delete().match({
          show_id: String(showId),
          user_id: session.user.id
        });
      }
    }
    return newRating || 0;
  }

  async getGlobalRating(showId) {
    const { data, error } = await supabase
      .from('global_ratings_view')
      .select('average_rating, total_votes')
      .eq('show_id', String(showId))
      .maybeSingle();
      
    if (error || !data) return { average: 0, votes: 0 };
    return { average: data.average_rating, votes: data.total_votes };
  }

  // --- KARAKTER OYLAMASI ---
  getCharacterVotes() {
    try {
      return JSON.parse(localStorage.getItem('bingetrack_character_votes')) || {};
    } catch (e) {
      return {};
    }
  }

  toggleCharacterVote(showId, characterId, voteType) {
    const key = `${showId}_c${characterId}`;
    const votes = this.getCharacterVotes();
    
    if (votes[key] === voteType) {
      delete votes[key];
    } else {
      votes[key] = voteType;
    }
    this._save('bingetrack_character_votes', votes);
    return votes[key] || null;
  }

  getCharacterVote(showId, characterId) {
    const key = `${showId}_c${characterId}`;
    return this.getCharacterVotes()[key] || null;
  }

  // --- DİZİ VE FİLM AYRI DİNAMİK FAVORİ TÜR ANALİZİ ---
  getStats() {
    const watched = this.getWatchedEpisodes();
    const shows = this.getUserShows();

    let tvMinutes = 0;
    let tvEpisodes = 0;
    let tvCount = 0; // Completed TV Shows
    let movieMinutes = 0;
    let movieCount = 0;

    const tvGenreCounts = {};
    const movieGenreCounts = {};

    Object.entries(watched).forEach(([key, item]) => {
      const showId = key.split('_')[0];
      const trackedObj = shows[showId];
      const show = trackedObj ? trackedObj.showData : null;
      const isMovie = show && show.type === 'movie';

      if (!isMovie) {
        tvEpisodes += 1;
        tvMinutes += item.duration || 45;

        const genres = show?.genres || ["TV Dizisi"];
        genres.forEach(g => {
          tvGenreCounts[g] = (tvGenreCounts[g] || 0) + 1;
        });
      }
    });

    Object.values(shows).forEach(trackedObj => {
      if (trackedObj.status === 'completed') {
        if (trackedObj.showData.type === 'movie') {
          movieCount += 1;
          movieMinutes += trackedObj.showData.runtime || 120; // Avg 120 mins fallback
          
          const genres = trackedObj.showData.genres || ["Sinema Filmi"];
          genres.forEach(g => {
            movieGenreCounts[g] = (movieGenreCounts[g] || 0) + 1;
          });
        } else if (trackedObj.showData.type === 'tv') {
          tvCount += 1; // Completed TV show
        }
      }
    });

    const totalMinutes = tvMinutes + movieMinutes;
    const totalDays = Math.floor(totalMinutes / (24 * 60));
    const totalHours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const remainingMinutes = totalMinutes % 60;

    const tvDays = Math.floor(tvMinutes / (24 * 60));
    const tvHours = Math.floor((tvMinutes % (24 * 60)) / 60);

    const movieDays = Math.floor(movieMinutes / (24 * 60));
    const movieHours = Math.floor((movieMinutes % (24 * 60)) / 60);

    let tvTracked = 0;
    let movieTracked = 0;
    let completedCount = 0;
    let droppedCount = 0;

    Object.values(shows).forEach(s => {
      if (s.showData.type === 'movie') movieTracked += 1;
      else tvTracked += 1;

      if (s.status === 'completed') completedCount += 1;
      if (s.status === 'dropped') droppedCount += 1;
    });

    return {
      tvCount,
      totalMinutes,
      totalDays,
      totalHours,
      remainingMinutes,
      tvMinutes,
      tvEpisodes,
      tvDays,
      tvHours,
      tvTracked,
      tvGenreCounts,
      movieMinutes,
      movieCount,
      movieDays,
      movieHours,
      movieTracked,
      movieGenreCounts,
      completedCount,
      droppedCount
    };
  }

  getBadges() {
    const stats = this.getStats();
    return [
      { icon: "🎬", title: "İlk Adım", desc: "İlk bölümünü izledin", unlocked: (stats.tvEpisodes + stats.movieCount) >= 1 },
      { icon: "🍿", title: "Dizi Kurdu", desc: "10+ bölüm izledin", unlocked: stats.tvEpisodes >= 10 },
      { icon: "🎥", title: "Sinema Sever", desc: "5+ film tamamladın", unlocked: stats.movieCount >= 5 },
      { icon: "🌙", title: "Gece Kuşu", desc: "50+ bölüm tamamlandı", unlocked: stats.tvEpisodes >= 50 },
      { icon: "🔥", title: "Maratoncu", desc: "100+ bölüm ve 2 gün izleme", unlocked: stats.tvEpisodes >= 100 && stats.totalDays >= 2 },
      { icon: "🏆", title: "Dizi Ustası", desc: "En az 10 yapım tamamlandı", unlocked: stats.completedCount >= 10 },
      { icon: "💎", title: "Elmas Üye", desc: "500+ bölüm izleme", unlocked: stats.tvEpisodes >= 500 },
      { icon: "👽", title: "Bilimkurgu Aşığı", desc: "20+ film izlendi", unlocked: stats.movieCount >= 20 },
      { icon: "👑", title: "Popcron Kralı", desc: "Toplam 30 gün izleme süresi", unlocked: stats.totalDays >= 30 }
    ];
  }

  getUserProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_PROFILE));
      if (p) return p;
    } catch (e) {}
    return this.getDefaultProfile();
  }

  async updateUserProfile(data) {
    const current = this.getUserProfile();
    const updated = { ...current, ...data };
    
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
    window.dispatchEvent(new Event('profileUpdated'));
    await this.forceSyncToSupabase();
    
    // Kullanıcı adını Supabase Dashboard "Display name" sütununa yansıtmak için
    await supabase.auth.updateUser({
      data: {
        display_name: updated.name || updated.username,
        full_name: updated.name,
        username: updated.username
      }
    });

    return updated;
  }

  // --- RESİM YÜKLEME (SUPABASE STORAGE) ---
  async uploadImage(file, bucket) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) throw new Error("Giriş yapmalısınız.");

    const fileExt = file.name.split('.').pop();
    const fileName = `${session.user.id}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  // --- KULLANICI ADI KONTROLÜ ---
  async checkUsernameAvailable(username) {
    if (!username) return false;
    const { data: { session } } = await supabase.auth.getSession();
    const { data, error } = await supabase
      .from('shared_lists')
      .select('id')
      .eq('username', username)
      .maybeSingle();
      
    // If no one has it, it's available. If someone has it but it's me, it's available.
    if (!data) return true;
    if (session?.user && data.id === session.user.id) return true;
    
    return false;
  }



  async clearWatchHistory() {
    localStorage.setItem(STORAGE_KEYS.USER_SHOWS, JSON.stringify({}));
    localStorage.setItem(STORAGE_KEYS.WATCHED_EPISODES, JSON.stringify({}));
    localStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.REACTIONS, JSON.stringify({}));
    localStorage.setItem(STORAGE_KEYS.USER_RATINGS, JSON.stringify({}));
    localStorage.removeItem('bingetrack_character_votes');
    await this.forceSyncToSupabase();
  }

  clearAllData() {
    localStorage.removeItem(STORAGE_KEYS.USER_SHOWS);
    localStorage.removeItem(STORAGE_KEYS.WATCHED_EPISODES);
    localStorage.removeItem(STORAGE_KEYS.REACTIONS);
    localStorage.removeItem(STORAGE_KEYS.USER_RATINGS);
    localStorage.removeItem(STORAGE_KEYS.WATCH_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    this.initStore();
  }
}

export const store = new Store();
