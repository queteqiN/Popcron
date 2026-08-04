import React, { useState, useEffect, useRef } from 'react';
import { Clock, Tv, Film, Trophy, Edit3, X, Check, Activity, Share2, LogOut, Trash2, Upload, AlertCircle } from 'lucide-react';
import { store } from '../lib/store';
import { supabase } from '../lib/supabase';
import { parseTVTimeExcel } from '../lib/tvtimeParser';

export default function ProfileView() {
  const [stats, setStats] = useState(null);
  const [badges, setBadges] = useState([]);
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', username: '', bio: '', avatar: '', banner: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [importState, setImportState] = useState({ active: false, progress: 0, text: '', notFound: [], completeMessage: null });
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadStats();
    window.addEventListener('storage', loadStats);
    return () => window.removeEventListener('storage', loadStats);
  }, []);

  const loadStats = () => {
    setStats(store.getStats());
    setBadges(store.getBadges());
    const p = store.getUserProfile();
    setProfile(p);
    setEditForm(p);
  };

  const handleSaveProfile = async () => {
    setSaveError(null);
    setIsSaving(true);
    
    // Clean username (no spaces, lowercase, no Turkish chars)
    let cleanedUsername = editForm.username?.toLowerCase().replace(/[^a-z0-9_]/g, '') || '';
    
    if (cleanedUsername) {
      const isAvailable = await store.checkUsernameAvailable(cleanedUsername);
      if (!isAvailable) {
        setSaveError('Bu kullanıcı adı alınmış. Lütfen başka bir tane seçin.');
        setIsSaving(false);
        return;
      }
    }

    const newForm = { ...editForm, username: cleanedUsername };
    await store.updateUserProfile(newForm);
    setIsEditing(false);
    setIsSaving(false);
    loadStats();
  };

  const handleFileUpload = async (e, field) => {
    const file = e.target.files[0];
    if (!file) return;

    if (field === 'avatar') setUploadingAvatar(true);
    if (field === 'banner') setUploadingBanner(true);

    try {
      const url = await store.uploadImage(file, field === 'avatar' ? 'avatars' : 'banners');
      setEditForm(prev => ({ ...prev, [field]: url }));
    } catch (err) {
      setSaveError('Resim yüklenirken bir hata oluştu.');
    } finally {
      if (field === 'avatar') setUploadingAvatar(false);
      if (field === 'banner') setUploadingBanner(false);
    }
  };

  const handleImportExcel = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setImportState({ active: true, progress: 0, text: 'Dosya okunuyor...', notFound: [], completeMessage: null });
    
    parseTVTimeExcel(
      file,
      (text, current, total) => {
        setImportState(prev => ({ ...prev, text, progress: Math.round((current / total) * 100) }));
      },
      (result) => {
        if (result.success) {
          setImportState(prev => ({ 
            ...prev, 
            active: false, 
            completeMessage: result.message, 
            notFound: result.notFound 
          }));
          loadStats();
          store.forceSyncToSupabase();
        } else {
          setImportState(prev => ({ ...prev, active: false, completeMessage: 'Hata: ' + result.error }));
        }
        // Reset file input
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    );
  };

  if (!stats || !profile) return null;

  return (
    <div className="w-full h-full pb-24 pt-20 px-container-mobile md:px-container-desktop overflow-y-auto hide-scrollbar">
      {/* Profile Header */}
      <div className="relative w-full h-56 md:h-72 rounded-[32px] overflow-hidden mb-12 shadow-2xl group border border-white/5">
        <div className="absolute inset-0 z-0">
          <img src={profile.banner} alt="Profile Banner" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-background/60 to-transparent"></div>
        </div>
        
        <button 
          onClick={() => setIsEditing(true)}
          className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center glass-panel text-white rounded-full hover:bg-white/20 transition-all shadow-glow opacity-0 group-hover:opacity-100"
        >
          <Edit3 size={18} />
        </button>
        
        <div className="absolute bottom-0 left-0 w-full p-5 md:p-8 z-10 flex flex-row items-center md:items-end gap-4 md:gap-6 text-left">
          <div className="w-24 h-24 md:w-36 md:h-36 rounded-full overflow-hidden border-[3px] md:border-4 border-background shadow-2xl flex-shrink-0 relative group/avatar">
            <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 flex flex-col items-start justify-center md:pb-2">
            <h1 className="text-2xl md:text-5xl font-extrabold text-white mb-0.5 md:mb-2 drop-shadow-xl tracking-tight leading-tight">{profile.name}</h1>
            {profile.username && <p className="text-primary font-bold text-sm md:text-lg mb-1 md:mb-2 drop-shadow-md tracking-wide">@{profile.username}</p>}
            <p className="text-white/80 font-medium text-xs md:text-lg drop-shadow-md max-w-2xl line-clamp-2 md:line-clamp-none leading-relaxed">{profile.bio}</p>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
          <Activity size={24} className="text-primary" /> İstatistikler
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <div className="bg-surface-container-high/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 flex flex-col hover:bg-surface-container-high transition-all shadow-lg hover:shadow-primary/5 hover:-translate-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant mb-4">
              <Clock size={20} className="text-blue-400" />
              <span className="text-sm font-bold uppercase tracking-wider">Toplam Süre</span>
            </div>
            <div className="flex items-baseline gap-1 mt-auto flex-wrap">
              <span className="text-4xl md:text-5xl font-extrabold text-white">{stats.totalDays}</span>
              <span className="text-sm text-on-surface-variant font-medium mr-2">gün</span>
              <span className="text-3xl md:text-4xl font-extrabold text-white">{stats.totalHours}</span>
              <span className="text-sm text-on-surface-variant font-medium mr-2">saat</span>
              <span className="text-2xl md:text-3xl font-extrabold text-white">{stats.remainingMinutes}</span>
              <span className="text-sm text-on-surface-variant font-medium">dk</span>
            </div>
          </div>
          
          <div className="bg-surface-container-high/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 flex flex-col hover:bg-surface-container-high transition-all shadow-lg hover:shadow-primary/5 hover:-translate-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant mb-4">
              <Tv size={20} className="text-primary" />
              <span className="text-sm font-bold uppercase tracking-wider">İzlenen Bölüm</span>
            </div>
            <div className="flex items-baseline gap-1 mt-auto">
              <span className="text-4xl md:text-5xl font-extrabold text-white">{stats.tvEpisodes}</span>
              <span className="text-sm text-on-surface-variant font-medium">bölüm</span>
            </div>
          </div>

          <div className="bg-surface-container-high/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 flex flex-col hover:bg-surface-container-high transition-all shadow-lg hover:shadow-primary/5 hover:-translate-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant mb-4">
              <Film size={20} className="text-green-500" />
              <span className="text-sm font-bold uppercase tracking-wider">İzlenen Film</span>
            </div>
            <div className="flex items-baseline gap-1 mt-auto">
              <span className="text-4xl md:text-5xl font-extrabold text-white">{stats.movieCount}</span>
              <span className="text-sm text-on-surface-variant font-medium">film</span>
            </div>
          </div>

          <div className="bg-surface-container-high/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 flex flex-col hover:bg-surface-container-high transition-all shadow-lg hover:shadow-primary/5 hover:-translate-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant mb-4">
              <Trophy size={20} className="text-yellow-500" />
              <span className="text-sm font-bold uppercase tracking-wider">Biten Dizi</span>
            </div>
            <div className="flex items-baseline gap-1 mt-auto">
              <span className="text-4xl md:text-5xl font-extrabold text-white">{stats.tvCount || 0}</span>
              <span className="text-sm text-on-surface-variant font-medium">dizi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
          <Trophy size={24} className="text-yellow-400" /> Başarımlar (Rozetler)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge, idx) => (
            <div 
              key={idx} 
              className={`p-5 rounded-3xl border flex items-center gap-5 transition-all duration-300 ${
                badge.unlocked 
                  ? 'bg-gradient-to-br from-surface-container-high/80 to-surface-container-lowest border-primary/30 shadow-[0_10px_30px_rgba(142,68,173,0.15)] hover:scale-[1.03]' 
                  : 'bg-surface-container-lowest/30 border-white/5 opacity-40 grayscale'
              }`}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl flex-shrink-0 shadow-inner ${badge.unlocked ? 'bg-primary/20 shadow-glow' : 'bg-surface'}`}>
                {badge.icon}
              </div>
              <div>
                <h4 className={`font-extrabold text-base mb-1 ${badge.unlocked ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {badge.title}
                </h4>
                <p className="text-xs text-on-surface-variant/90 leading-relaxed font-medium">{badge.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Settings & Danger Zone */}
      <div className="mb-12 mt-12 border-t border-white/10 pt-10">
        <h2 className="text-xl font-bold text-on-surface mb-6 flex items-center gap-2">
           Hesap Ayarları
        </h2>
        
        {/* Import Section */}
        <div className="mb-6 p-6 rounded-3xl bg-primary/10 border border-primary/20 shadow-lg">
           <h3 className="text-lg font-bold text-primary mb-2 flex items-center gap-2">
             <Upload size={20} /> Geçmişi İçe Aktar (TV Time)
           </h3>
           <p className="text-sm text-on-surface-variant mb-4">
             TV Time'dan aldığın <code>.xlsx</code> (Excel) dosyanı yükleyerek tüm film ve dizi izleme geçmişini Popcron'a aktarabilirsin. 
             (Daha önce eklediğin veriler silinmez, sadece eksikler tamamlanır.)
           </p>
           <input 
             type="file" 
             accept=".xlsx, .xls" 
             className="hidden" 
             ref={fileInputRef}
             onChange={handleImportExcel}
           />
           <button 
             onClick={() => fileInputRef.current?.click()}
             className="px-6 py-3 rounded-xl bg-primary text-white font-bold shadow-glow hover:bg-primary-container transition-all"
           >
             Excel Dosyası Seç
           </button>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
           <button 
             onClick={async () => {
               if (window.confirm("Tüm listeni, izleme geçmişini ve puanlarını tamamen sıfırlamak istediğine emin misin? Bu işlem geri alınamaz!")) {
                 await store.clearWatchHistory();
                 alert("Tüm verilerin başarıyla sıfırlandı.");
                 window.location.reload();
               }
             }}
             className="px-6 py-4 rounded-xl glass-panel text-secondary border border-secondary/20 hover:bg-secondary/10 transition-all font-bold flex items-center gap-3 shadow-lg"
           >
             <Trash2 size={20} /> Tüm Verileri Sıfırla
           </button>
           
           <button 
             onClick={async () => {
               if (window.confirm("Çıkış yapmak istediğine emin misin?")) {
                 store.clearAllData();
                 await supabase.auth.signOut();
                 window.location.reload();
               }
             }}
             className="px-6 py-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-white border border-white/10 transition-all font-bold flex items-center gap-3 shadow-lg"
           >
             <LogOut size={20} /> Çıkış Yap
           </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container max-w-md w-full rounded-3xl border border-white/10 p-6 md:p-8 shadow-2xl relative">
            <button onClick={() => setIsEditing(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors">
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-white mb-6">Profili Düzenle</h2>
            
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">İsim</label>
                <input 
                  type="text" 
                  value={editForm.name} 
                  onChange={e => setEditForm({...editForm, name: e.target.value})}
                  className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">Bio</label>
                <textarea 
                  value={editForm.bio} 
                  onChange={e => setEditForm({...editForm, bio: e.target.value})}
                  className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors resize-none h-24"
                ></textarea>
              </div>
              
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">Kullanıcı Adı</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">@</span>
                    <input 
                      type="text" 
                      value={editForm.username || ''} 
                      onChange={e => {
                        const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                        setEditForm({...editForm, username: val});
                      }}
                      placeholder="sadece_harf_ve_rakam"
                      className="w-full bg-background border border-white/10 rounded-xl pl-9 pr-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>
              </div>

              {saveError && (
                <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm">
                  {saveError}
                </div>
              )}
              <div className="flex gap-3 md:gap-4">
                <div className="flex-1 min-w-0">
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block whitespace-nowrap overflow-hidden text-ellipsis">Profil Fotoğrafı</label>
                  <label className="w-full bg-background border border-white/10 hover:border-primary/50 cursor-pointer rounded-xl px-2 md:px-4 py-3 text-white flex items-center justify-center gap-1.5 md:gap-2 transition-colors text-sm">
                    {uploadingAvatar ? <span className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></span> : <Edit3 size={16} className="shrink-0" />}
                    <span className="whitespace-nowrap overflow-hidden text-ellipsis">{uploadingAvatar ? 'Yükleniyor...' : 'Fotoğraf Seç'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'avatar')} />
                  </label>
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block whitespace-nowrap overflow-hidden text-ellipsis">Arka Plan</label>
                  <label className="w-full bg-background border border-white/10 hover:border-primary/50 cursor-pointer rounded-xl px-2 md:px-4 py-3 text-white flex items-center justify-center gap-1.5 md:gap-2 transition-colors text-sm">
                    {uploadingBanner ? <span className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></span> : <Edit3 size={16} className="shrink-0" />}
                    <span className="whitespace-nowrap overflow-hidden text-ellipsis">{uploadingBanner ? 'Yükleniyor...' : 'Arka Plan Seç'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'banner')} />
                  </label>
                </div>
              </div>
              
              <button 
                onClick={handleSaveProfile}
                disabled={isSaving || uploadingAvatar || uploadingBanner}
                className="w-full mt-4 bg-primary hover:bg-primary-container disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-glow transition-all flex items-center justify-center gap-2"
              >
                {isSaving ? <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span> : <Check size={20} />} 
                {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Importer Modals */}
      {importState.active && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-surface-container max-w-md w-full rounded-3xl border border-primary/30 p-8 shadow-[0_0_50px_rgba(142,68,173,0.3)] text-center">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center justify-center gap-2">
              <Upload className="animate-bounce text-primary" /> İçe Aktarılıyor...
            </h2>
            <p className="text-on-surface-variant mb-6">{importState.text}</p>
            <div className="w-full bg-white/10 h-4 rounded-full overflow-hidden mb-2">
              <div 
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${importState.progress}%` }}
              ></div>
            </div>
            <p className="text-xs font-bold text-primary">{importState.progress}% Tamamlandı</p>
            <p className="text-xs text-on-surface-variant/50 mt-4">Lütfen sekmeyi kapatma veya sayfayı yenileme. TMDB sınırlarına takılmamak için işlem yavaş ilerleyebilir.</p>
          </div>
        </div>
      )}

      {importState.completeMessage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface-container max-w-lg w-full rounded-3xl border border-white/10 p-8 shadow-2xl relative">
            <button onClick={() => setImportState(prev => ({...prev, completeMessage: null, notFound: []}))} className="absolute top-4 right-4 text-on-surface-variant hover:text-white p-2">
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-white mb-4">İçe Aktarma Tamamlandı! 🎉</h2>
            <p className="text-lg text-primary font-bold mb-6">{importState.completeMessage}</p>
            
            {importState.notFound.length > 0 && (
              <div className="mt-4 text-left">
                <h4 className="font-bold text-on-surface-variant flex items-center gap-2 mb-2">
                  <AlertCircle size={16} className="text-secondary" /> TMDB'de Bulunamayanlar ({importState.notFound.length}):
                </h4>
                <div className="bg-background/50 border border-white/5 rounded-xl p-4 max-h-40 overflow-y-auto custom-scrollbar text-sm text-on-surface-variant font-mono">
                  {importState.notFound.map((item, idx) => (
                    <div key={idx} className="mb-1 whitespace-nowrap overflow-hidden text-ellipsis">{item}</div>
                  ))}
                </div>
                <p className="text-xs text-on-surface-variant mt-2 italic">Not: İsim farklılıklarından dolayı bulunamamış olabilir. Bunları manuel aratıp eklemen gerekebilir.</p>
              </div>
            )}
            
            <button 
              onClick={() => setImportState(prev => ({...prev, completeMessage: null, notFound: []}))}
              className="w-full mt-6 bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl transition-all"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
