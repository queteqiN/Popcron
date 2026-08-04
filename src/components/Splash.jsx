import React from 'react';
import Logo from './Logo';

export default function Splash() {
  return (
    <div id="splash-screen" className="fixed inset-0 z-[9999] bg-background flex flex-col items-center justify-center transition-opacity duration-500 ease-in-out">
      <div className="flex flex-col items-center gap-6 animate-pulse">
        <Logo iconSize={80} textClass="text-6xl" direction="col" />
        <div className="flex flex-col items-center text-center -mt-2">
          <span className="font-label-sm text-on-surface-variant text-sm uppercase tracking-[0.3em]">Dizi & Film Rehberi</span>
        </div>
      </div>
    </div>
  );
}
