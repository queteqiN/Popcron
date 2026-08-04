import React, { useState, useEffect } from 'react';
import Splash from './components/Splash';
import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import TopNav from './components/TopNav';
import HomeView from './views/HomeView';
import TvView from './views/TvView';
import MoviesView from './views/MoviesView';
import ProfileView from './views/ProfileView';
import DetailModal from './components/DetailModal';
import ActorModal from './components/ActorModal';
import SearchView from './views/SearchView';
import LandingView from './views/LandingView';
import { supabase } from './lib/supabase';
import { store } from './lib/store';

function App() {
  const [session, setSession] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [isStoreLoaded, setIsStoreLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalShowId, setModalShowId] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [modalActorId, setModalActorId] = useState(null);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      if (mounted) setShowSplash(false);
    }, 1300);

    const initAuth = async () => {
      const { data: { session: initialSession } } = await supabase.auth.getSession();
      if (initialSession) {
         await store.loadFromSupabase();
      }
      if (mounted) {
         setSession(initialSession);
         setIsStoreLoaded(true);
      }
    };
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'SIGNED_IN') {
         if (mounted) setIsStoreLoaded(false);
         await store.loadFromSupabase();
      } else if (event === 'SIGNED_OUT') {
         if (mounted) setIsStoreLoaded(false);
      }
      
      if (mounted) {
         setSession(newSession);
         if (newSession) setIsStoreLoaded(true);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const isAuthenticated = !!session;

  const openModal = (id, type) => {
    if (!document.startViewTransition) {
      setModalShowId(id);
      setModalType(type);
      return;
    }
    document.startViewTransition(() => {
      setModalShowId(id);
      setModalType(type);
    });
  };

  const closeModal = () => {
    if (!document.startViewTransition) {
      setModalShowId(null);
      setModalType(null);
      return;
    }
    document.startViewTransition(() => {
      setModalShowId(null);
      setModalType(null);
    });
  };

  const openActorModal = (actorId) => {
    setModalActorId(actorId);
  };

  const closeActorModal = () => {
    setModalActorId(null);
  };

  return (
    <div className="font-body-md text-on-surface bg-background antialiased flex h-screen overflow-hidden relative">
      
      {/* Ambient Background Lights */}
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/10 blur-[120px] pointer-events-none z-0"></div>
      
      {(showSplash || (isAuthenticated && !isStoreLoaded)) && <Splash />}
      
      {!isAuthenticated ? (
        <LandingView onLogin={() => {}} />
      ) : isStoreLoaded ? (
        <>
          <MobileNav activeTab={activeTab} setActiveTab={setActiveTab} />
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onShowClick={openModal} onLogoClick={() => setActiveTab('home')} />
          
          <main className="flex-1 md:ml-sidebar-width relative overflow-y-auto hide-scrollbar h-full flex flex-col pb-20 md:pb-0 z-10" id="main-content">
            <TopNav 
              onShowClick={openModal} 
              onSearch={(query) => {
                setSearchQuery(query);
                setActiveTab('search');
              }}
              onLogoClick={() => setActiveTab('home')}
            />
            
            {activeTab === 'home' && <HomeView onShowClick={openModal} />}
            {activeTab === 'tv' && <TvView onShowClick={openModal} />}
            {activeTab === 'movies' && <MoviesView onShowClick={openModal} />}
            {activeTab === 'profile' && <ProfileView onShowClick={openModal} />}
            {activeTab === 'search' && <SearchView query={searchQuery} onShowClick={openModal} onActorClick={openActorModal} />}
          </main>
        </>
      ) : null}

      {modalShowId && (
        <DetailModal 
          showId={modalShowId} 
          type={modalType} 
          onClose={closeModal} 
          onShowClick={openModal}
          onActorClick={openActorModal} 
        />
      )}

      {modalActorId && (
        <ActorModal 
          actorId={modalActorId} 
          onClose={closeActorModal} 
          onShowClick={openModal} 
        />
      )}
    </div>
  );
}

export default App;
