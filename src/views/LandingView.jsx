import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import Logo from '../components/Logo';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Star, TrendingUp, MonitorPlay, Loader2, AlertCircle, CheckCircle2, User } from 'lucide-react';
import { validateEmail } from '../lib/emailValidator';
import { validateUsernameAllowed } from '../lib/reservedUsernames';
import { store } from '../lib/store';

export default function LandingView({ onLogin }) {
  const [bgShows, setBgShows] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.getTrendingShows().then(shows => {
      const withBackdrops = shows.filter(s => s.backdrop && !s.backdrop.includes('unsplash'));
      // Get top 5 visually stunning backdrops
      setBgShows(withBackdrops.slice(0, 5));
    });
  }, []);

  useEffect(() => {
    if (bgShows.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % bgShows.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [bgShows]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isForgotPassword) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/`,
        });
        if (resetError) throw resetError;
        setMessage('Şifre sıfırlama bağlantısı e-postanıza gönderildi. Lütfen gelen kutunuzu kontrol edin.');
      } else if (isLogin) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        onLogin(data.session);
      } else {
        // 1. E-posta Geçerlilik ve Kullanılabilirlik Kontrolü
        const emailRes = validateEmail(email);
        if (!emailRes.valid) {
          setError(emailRes.reason);
          setIsLoading(false);
          return;
        }

        // 2. Kullanıcı Adı Format ve Yasaklı Liste Kontrolü
        const cleanedUsername = username.toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
        const usernameRes = validateUsernameAllowed(cleanedUsername);
        if (!usernameRes.allowed) {
          setError(usernameRes.reason);
          setIsLoading(false);
          return;
        }

        // 3. Kullanıcı Adı Alınmış Mı Kontrolü
        const isAvailable = await store.checkUsernameAvailable(cleanedUsername);
        if (!isAvailable) {
          setError('Bu kullanıcı adı başka biri tarafından alınmış. Lütfen başka bir tane seçin.');
          setIsLoading(false);
          return;
        }

        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: cleanedUsername,
              display_name: cleanedUsername,
              full_name: cleanedUsername
            }
          }
        });
        if (authError) throw authError;

        // Yerel profili hemen güncelleyelim
        store.updateUserProfile({ name: cleanedUsername, username: cleanedUsername });

        if (data.session) {
          onLogin(data.session);
        } else {
          setMessage('Kayıt başarılı! Giriş yapmak için e-postanıza gönderilen doğrulama bağlantısına tıklayın.');
        }
      }
    } catch (err) {
      let trMsg = err.message;
      if (err.message.includes('Invalid login credentials')) {
        trMsg = 'E-posta adresi veya şifre hatalı.';
      } else if (err.message.includes('User already registered')) {
        trMsg = 'Bu e-posta adresi zaten kayıtlı.';
      } else if (err.message.includes('Password should be at least')) {
        trMsg = 'Şifre en az 6 karakter olmalıdır.';
      }
      setError(trMsg);
    } finally {
      setIsLoading(false);
    }
  };



  const defaultBg = "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1280&q=80";
  const currentBg = bgShows.length > 0 ? bgShows[currentIndex].backdrop : defaultBg;
  const currentShow = bgShows.length > 0 ? bgShows[currentIndex] : null;

  return (
    <div className="h-screen w-full flex items-center justify-center bg-background overflow-hidden relative font-body">
      {/* Background Layer with Crossfade */}
      <div className="fixed inset-0 z-0">
        {/* Visual Side (Full Width) */}
        <div className="w-full h-full relative overflow-hidden">
          {bgShows.map((show, idx) => (
            <div 
              key={idx}
              className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out ${idx === currentIndex ? 'opacity-100 scale-105' : 'opacity-0 scale-100'}`}
              style={{ 
                backgroundImage: `url('${show.backdrop}')`,
                transitionProperty: 'opacity, transform',
                transitionDuration: '1.5s, 10s' 
              }}
            />
          ))}
          
          {/* Gradient Overlays for smooth blending - Solid/Dark on Left, Transparent on Right */}
          {/* Mobile gets full dark overlay, Desktop gets left-to-right gradient */}
          <div className="absolute inset-0 bg-background/80 lg:hidden"></div>
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent w-3/4"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-80"></div>
          
          {/* Atmospheric Glows */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
          <div className="absolute bottom-1/4 -right-12 w-64 h-64 bg-secondary/10 blur-[100px] rounded-full pointer-events-none"></div>
          
          {/* Movie Info Overlay */}
          {currentShow && (
            <div className="hidden lg:block absolute bottom-12 right-12 text-right transition-opacity duration-500 max-w-md z-10">
              <h3 className="text-2xl font-display font-bold text-white drop-shadow-md">{currentShow.title}</h3>
              <div className="flex items-center justify-end gap-2 text-sm text-white/70 mt-1 drop-shadow-md">
                 <Star size={14} className="text-tertiary" /> {currentShow.rating} 
                 <span className="mx-2">•</span> 
                 {currentShow.release_date}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Canvas */}
      <main className="relative z-10 w-full max-w-screen-2xl h-full flex flex-col lg:flex-row px-6 lg:px-20 items-center justify-center lg:justify-start">
        
        {/* Login Container */}
        <div className="w-full max-w-md">
          {/* Branding Header */}
          <header className="mb-10 animate-fade-in-up">
            <div className="mb-6">
              <Logo iconSize={32} textClass="text-4xl" />
            </div>
            <h2 className="text-2xl font-display font-bold text-on-surface mb-2">
              {isForgotPassword ? 'Şifreni mi unuttun?' : isLogin ? 'Tekrar hoş geldin,' : 'Maceraya başla,'}
            </h2>
            <p className="text-on-surface-variant font-body">
              {isForgotPassword ? 'Sorun değil, hemen sana bir sıfırlama bağlantısı gönderelim.' : isLogin ? 'Binlerce hikaye ve evren seni bekliyor.' : 'İzlediğin her şeyi takip et, Popcron topluluğuna katıl.'}
            </p>
          </header>

          {/* Form */}
          <div className="bg-surface-container-low/60 backdrop-blur-xl border border-white/5 p-8 rounded-2xl shadow-glass animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            
            {error && (
              <div className="mb-4 p-3.5 rounded-xl bg-secondary/15 border border-secondary/30 text-secondary text-sm flex items-center gap-2.5 animate-fade-in-up">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mb-4 p-3.5 rounded-xl bg-tertiary/15 border border-tertiary/30 text-tertiary text-sm flex items-center gap-2.5 animate-fade-in-up">
                <CheckCircle2 size={18} className="shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              
              {/* Username Field (Only for Signup) */}
              {!isLogin && !isForgotPassword && (
                <div className="space-y-1.5 focus-within:text-primary transition-colors animate-fade-in-up">
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-on-surface-variant/80 ml-1">Kullanıcı Adı</label>
                  <div className="relative flex items-center group">
                    <User className="absolute left-4 text-on-surface-variant/50 group-focus-within:text-primary transition-colors" size={20} />
                    <input 
                      type="text" 
                      required
                      tabIndex={1}
                      value={username}
                      onChange={(e) => {
                        const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                        setUsername(val);
                      }}
                      className="w-full bg-surface-container/50 border border-outline-variant/30 text-on-surface rounded-xl pl-12 pr-4 py-3.5 focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/30 transition-all outline-none" 
                      placeholder="kullanici_adi" 
                    />
                  </div>
                </div>
              )}

              {/* Email Field */}
              <div className="space-y-1.5 focus-within:text-primary transition-colors">
                <label className="block text-[10px] uppercase tracking-widest font-bold text-on-surface-variant/80 ml-1">E-posta Adresi</label>
                <div className="relative flex items-center group">
                  <Mail className="absolute left-4 text-on-surface-variant/50 group-focus-within:text-primary transition-colors" size={20} />
                  <input 
                    type="email" 
                    required
                    tabIndex={2}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-surface-container/50 border border-outline-variant/30 text-on-surface rounded-xl pl-12 pr-4 py-3.5 focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/30 transition-all outline-none" 
                    placeholder="ornek@mail.com" 
                  />
                </div>
              </div>

              {/* Password Field */}
              {!isForgotPassword && (
                <div className="space-y-1.5 focus-within:text-primary transition-colors">
                  <div className="flex justify-between items-center px-1">
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-on-surface-variant/80">Şifre</label>
                    {isLogin && (
                      <button 
                        type="button" 
                        tabIndex={5}
                        onClick={() => { setIsForgotPassword(true); setError(null); setMessage(null); }}
                        className="text-[10px] uppercase tracking-widest font-bold text-primary hover:text-primary-container transition-colors"
                      >
                        Unuttum?
                      </button>
                    )}
                  </div>
                <div className="relative flex items-center group">
                  <Lock className="absolute left-4 text-on-surface-variant/50 group-focus-within:text-primary transition-colors" size={20} />
                  <input 
                    type={showPassword ? "text" : "password"}
                    required
                    tabIndex={3}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-surface-container/50 border border-outline-variant/30 text-on-surface rounded-xl pl-12 pr-12 py-3.5 focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/30 transition-all outline-none" 
                    placeholder="••••••••" 
                  />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 text-on-surface-variant/50 hover:text-on-surface transition-colors focus:outline-none"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button 
                type="submit" 
                tabIndex={4}
                disabled={isLoading}
                className="w-full mt-2 py-4 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#F59E0B] hover:opacity-90 text-white font-bold tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-[#8B5CF6]/25 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 disabled:pointer-events-none"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <>
                    <span>{isForgotPassword ? 'Bağlantı Gönder' : isLogin ? 'Giriş Yap' : 'Kayıt Ol'}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              {/* Google OAuth Button */}
              {!isForgotPassword && (
                <div className="mt-4 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                   <div className="relative flex items-center py-4">
                     <div className="flex-grow border-t border-white/10"></div>
                     <span className="flex-shrink-0 mx-4 text-on-surface-variant/50 text-[10px] font-bold uppercase tracking-widest">Veya</span>
                     <div className="flex-grow border-t border-white/10"></div>
                   </div>
                   <button 
                     type="button"
                     onClick={async () => {
                       await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
                     }}
                     className="w-full py-3.5 rounded-xl glass-panel text-white font-bold flex items-center justify-center gap-3 hover:bg-white/10 transition-all border border-white/10 shadow-lg group"
                   >
                     <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                     </svg>
                     Google ile Devam Et
                   </button>
                </div>
              )}
            </form>


          </div>

          {/* Footer Links */}
          <footer className="mt-8 text-center animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <p className="text-on-surface-variant font-body">
              {isForgotPassword ? (
                <>
                  <button 
                    type="button"
                    onClick={() => { setIsForgotPassword(false); setIsLogin(true); setError(null); setMessage(null); }}
                    className="text-[#F59E0B] font-bold hover:underline underline-offset-4 decoration-[#F59E0B]/30 transition-all focus:outline-none"
                  >
                    Giriş sayfasına dön
                  </button>
                </>
              ) : isLogin ? (
                <>
                  Hesabın yok mu? 
                  <button 
                    type="button"
                    onClick={() => { setIsLogin(false); setError(null); setMessage(null); }}
                    className="text-[#F59E0B] font-bold hover:underline underline-offset-4 decoration-[#F59E0B]/30 transition-all ml-2 focus:outline-none"
                  >
                    Ücretsiz katıl
                  </button>
                </>
              ) : (
                <>
                  Zaten üye misin?
                  <button 
                    type="button"
                    onClick={() => { setIsLogin(true); setError(null); setMessage(null); }}
                    className="text-[#F59E0B] font-bold hover:underline underline-offset-4 decoration-[#F59E0B]/30 transition-all ml-2 focus:outline-none"
                  >
                    Giriş yap
                  </button>
                </>
              )}
            </p>
          </footer>
        </div>

      </main>

      {/* Global Footer for Landing */}
      <div className="absolute bottom-6 left-0 w-full px-6 lg:px-20 z-20 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-widest font-bold text-on-surface-variant/40 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
        <div>&copy; {new Date().getFullYear()} POPCRON. TÜM HAKLARI SAKLIDIR.</div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-on-surface transition-colors flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">policy</span> Gizlilik</a>
          <a href="#" className="hover:text-on-surface transition-colors flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">gavel</span> Şartlar</a>
          <a href="#" className="hover:text-on-surface transition-colors flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">help</span> Yardım</a>
        </div>
      </div>
    </div>
  );
}
