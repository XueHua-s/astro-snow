import { useEffect, useState, type RefObject } from 'react';

export interface ScrollFadeState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

const EDGE_EPSILON = 4;

/**
 * Tracks horizontal overflow edges for a scroll strip without calling setState
 * synchronously inside useEffect (React Compiler ESLint compliant).
 */
export function useScrollFade(
  ref: RefObject<HTMLElement | null>,
  depKey: string | number,
): ScrollFadeState {
  const [state, setState] = useState<ScrollFadeState>({
    canScrollLeft: false,
    canScrollRight: false,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const node = ref.current;
      if (!node) return;
      const maxScroll = Math.max(0, node.scrollWidth - node.clientWidth);
      const canScrollLeft = node.scrollLeft > EDGE_EPSILON;
      const canScrollRight =
        maxScroll > EDGE_EPSILON && node.scrollLeft < maxScroll - EDGE_EPSILON;
      setState((prev) =>
        prev.canScrollLeft === canScrollLeft &&
        prev.canScrollRight === canScrollRight
          ? prev
          : { canScrollLeft, canScrollRight },
      );
    };

    const rafId = window.requestAnimationFrame(measure);
    el.addEventListener('scroll', measure, { passive: true });
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(el);

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [ref, depKey]);

  return state;
}
