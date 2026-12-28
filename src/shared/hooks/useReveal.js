import { useEffect } from 'react';

/** Fades sections marked data-reveal up as they enter the screen, including ones rendered later. */
export function useReveal(key) {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    const watch = () => document.querySelectorAll('[data-reveal]:not(.watched)').forEach((el) => { el.classList.add('watched'); seen.observe(el); });
    watch();
    const later = new MutationObserver(watch);
    later.observe(document.body, { childList: true, subtree: true });
    return () => { seen.disconnect(); later.disconnect(); };
  }, [key]);
}
