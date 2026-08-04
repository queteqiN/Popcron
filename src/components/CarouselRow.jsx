import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function CarouselRow({ title, children }) {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === 'left' 
        ? scrollLeft - clientWidth + 100 
        : scrollLeft + clientWidth - 100;
      
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <section className="relative group/carousel">
      <div className="flex items-center justify-between mb-6 px-1">
        <h3 className="font-headline text-2xl font-bold text-on-surface">{title}</h3>
        <div className="flex gap-2">
          <button 
            onClick={() => scroll('left')}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-on-surface hover:text-primary hover:bg-white/10 transition-colors opacity-0 group-hover/carousel:opacity-100 disabled:opacity-30"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={() => scroll('right')}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-on-surface hover:text-primary hover:bg-white/10 transition-colors opacity-0 group-hover/carousel:opacity-100 disabled:opacity-30"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      
      {/* Scrollable Container */}
      <div 
        ref={scrollRef}
        className="flex overflow-x-auto gap-4 md:gap-6 hide-scrollbar snap-x snap-mandatory pb-4 px-1"
      >
        {React.Children.map(children, (child) => (
          <div className="snap-start flex-shrink-0 w-36 sm:w-48 md:w-56 lg:w-64">
            {child}
          </div>
        ))}
      </div>
    </section>
  );
}
