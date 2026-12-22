import { useCallback, useSyncExternalStore } from 'react';

interface SharedMediaEntry {
  media: MediaQueryList;
  listeners: Set<() => void>;
  handler: () => void;
}

// FIXED: Deduplicate MediaQueryList listeners per query string across all React
// consumers instead of attaching a separate native listener per hook call.
const sharedMediaPool = new Map<string, SharedMediaEntry>();

function subscribeMediaQuery(query: string, listener: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  let entry = sharedMediaPool.get(query);
  if (!entry) {
    const media = window.matchMedia(query);
    const listeners = new Set<() => void>();
    const handler = () => {
      for (const cb of listeners) cb();
    };
    media.addEventListener('change', handler);
    entry = { media, listeners, handler };
    sharedMediaPool.set(query, entry);
  }
  entry.listeners.add(listener);
  return () => {
    const current = sharedMediaPool.get(query);
    if (!current) return;
    current.listeners.delete(listener);
    if (current.listeners.size === 0) {
      current.media.removeEventListener('change', current.handler);
      sharedMediaPool.delete(query);
    }
  };
}

function getMediaQuerySnapshot(query: string): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    sharedMediaPool.get(query)?.media.matches ??
    window.matchMedia(query).matches
  );
}

const getServerSnapshot = () => false;

/**
 * Shared project-scoped media-query hook with SSR-safe `false` snapshot and
 * deduplicated native `MediaQueryList` listeners per query string.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeMediaQuery(query, onStoreChange),
    [query],
  );
  const getSnapshot = useCallback(() => getMediaQuerySnapshot(query), [query]);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Mobile (max-width: 768px) */
export function useIsMobile(): boolean {
  return useMediaQuery('(max-width: 768px)');
}

/** Tablet (max-width: 992px) */
export const TABLET_MEDIA_QUERY = '(max-width: 992px)';

export function useIsTablet(): boolean {
  return useMediaQuery(TABLET_MEDIA_QUERY);
}

/** User prefers dark color scheme */
export function usePrefersColorSchemeDark(): boolean {
  return useMediaQuery('(prefers-color-scheme: dark)');
}

/** User prefers reduced motion for accessibility */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
