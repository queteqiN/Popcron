import React from 'react';
import { Popcorn } from 'lucide-react';

export default function Logo({ className = "", iconSize = 28, textClass = "text-2xl", direction = "row" }) {
  return (
    <div className={`flex ${direction === 'col' ? 'flex-col items-center justify-center' : 'items-center'} gap-3 select-none ${className}`}>
      <div className="relative flex items-center justify-center">
        {/* Glow effect behind icon */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#8B5CF6] to-[#F59E0B] blur-md opacity-50 rounded-full"></div>
        
        {/* Actual Icon with Gradient */}
        <div className="relative bg-gradient-to-tr from-[#8B5CF6] to-[#F59E0B] rounded-xl p-2 shadow-lg">
          <Popcorn size={iconSize} className="text-white" strokeWidth={2.5} />
        </div>
      </div>
      <h1 className={`font-display font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/70 drop-shadow-sm ${textClass}`}>
        Popcron
      </h1>
    </div>
  );
}
