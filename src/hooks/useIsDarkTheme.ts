/**
 * useIsDarkTheme Hook
 *
 * Tracks whether the page is currently in dark mode by watching the `dark`
 * class on `document.documentElement`. This is distinct from
 * `usePrefersColorSchemeDark()` which monitors the OS-level preference;
 * this hook reflects the user's in-app toggle.
 *
 * Uses `useSyncExternalStore` for snapshot-consistent reads and to avoid the
 * extra render that the `useEffect + useState` pattern requires on mount.
 *
 * @example
 * ```tsx
 * function Component() {
 *   const isDark = useIsDarkTheme();
 *   return <div>{isDark ? 'Dark Mode' : 'Light Mode'}</div>;
 * }
 * ```
 */

import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let lastIsDark = false;

/** Reads the live theme class; safe to call without any subscription. */
export function getIsDarkTheme(): boolean {
  return document.documentElement.classList.contains('dark');
}

function getServerSnapshot(): boolean {
  return false;
}

function handleClassMutation() {
  // `<html>` also toggles unrelated classes (theme-transition, scroll locks);
  // only wake subscribers when the dark flag itself flips.
  const isDark = getIsDarkTheme();
  if (isDark === lastIsDark) return;
  lastIsDark = isDark;
  listeners.forEach((listener) => listener());
}

/**
 * Subscribes to dark-mode changes. All subscribers share one
 * MutationObserver, which is disconnected when the last one leaves.
 */
export function subscribeToDarkTheme(listener: () => void): () => void {
  // FIXED: Share one observer across every consumer (theme toggle, comments,
  // each embedded tweet) instead of creating an observer per component.
  const subscription = () => listener();
  listeners.add(subscription);
  if (!observer) {
    lastIsDark = getIsDarkTheme();
    observer = new MutationObserver(handleClassMutation);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  return () => {
    if (!listeners.delete(subscription) || listeners.size > 0) return;
    observer?.disconnect();
    observer = null;
  };
}

/**
 * Hook for detecting current page theme.
 *
 * @returns Whether the page is currently in dark mode
 */
export function useIsDarkTheme(): boolean {
  return useSyncExternalStore(
    subscribeToDarkTheme,
    getIsDarkTheme,
    getServerSnapshot,
  );
}
