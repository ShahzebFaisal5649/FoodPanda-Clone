import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function ScrollableRow({ children, className = '' }) {
  const containerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  function checkScroll() {
    const el = containerRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }
  }

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      checkScroll();
      el.addEventListener('scroll', checkScroll);
      window.addEventListener('resize', checkScroll);

      const observer = new MutationObserver(checkScroll);
      observer.observe(el, { childList: true, subtree: true });

      return () => {
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
        observer.disconnect();
      };
    }
  }, [children]);

  function scroll(direction) {
    const el = containerRef.current;
    if (el) {
      const scrollAmount = el.clientWidth * 0.75;
      el.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  }

  return (
    <div className="relative group/row w-full">
      {/* Left button */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-20 w-10 h-10 rounded-full flex items-center justify-center bg-white dark:bg-neutral-800 border shadow-lg hover:scale-105 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-all cursor-pointer"
          style={{ borderColor: 'var(--color-border)' }}
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-5 h-5" style={{ color: 'var(--color-brand)' }} />
        </button>
      )}

      {/* Scrollable container */}
      <div
        ref={containerRef}
        className={`flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x ${className}`}
        style={{ scrollBehavior: 'smooth' }}
      >
        {children}
      </div>

      {/* Right button */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-20 w-10 h-10 rounded-full flex items-center justify-center bg-white dark:bg-neutral-800 border shadow-lg hover:scale-105 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-all cursor-pointer"
          style={{ borderColor: 'var(--color-border)' }}
          aria-label="Scroll right"
        >
          <ChevronRight className="w-5 h-5" style={{ color: 'var(--color-brand)' }} />
        </button>
      )}
    </div>
  );
}
