import { useCallback, useEffect, useRef } from 'react';
import { useEventListener, useThrottleFn } from '@reactuses/core';
import { Routes } from '@constants/router';

const DESKTOP_BREAKPOINT = 992;
export const SOLID_HEADER_HIDE_THRESHOLD = 80;
export const SOLID_HEADER_REVEAL_TOP = 16;

export interface SolidHeaderScrollInput {
  currentScrollY: number;
  lastScrollY: number;
  wasVisible: boolean;
}

// FIXED: Pure state transition for solid headers so scroll-down collapse and
// scroll-up reveal stay deterministic across throttled trailing calls.
export function resolveSolidHeaderVisible({
  currentScrollY,
  lastScrollY,
  wasVisible,
}: SolidHeaderScrollInput): boolean {
  const safeCurrent = Number.isFinite(currentScrollY)
    ? Math.max(0, currentScrollY)
    : 0;
  const safeLast = Number.isFinite(lastScrollY) ? Math.max(0, lastScrollY) : 0;

  if (safeCurrent <= SOLID_HEADER_REVEAL_TOP) {
    return true;
  }

  const delta = safeCurrent - safeLast;
  if (delta > 0) {
    return safeCurrent > SOLID_HEADER_HIDE_THRESHOLD ? false : wasVisible;
  }
  if (delta < 0) {
    return true;
  }
  return wasVisible;
}

function setHeaderVisible(header: HTMLElement | null, visible: boolean) {
  if (header)
    header.style.transform = visible ? 'translateY(0)' : 'translateY(-100%)';
}

const useHeaderScroll = (solidHeader = false) => {
  const firstScrollRef = useRef(true);
  const lastScrollYRef = useRef(0);
  const isHeaderPinnedRef = useRef(false);
  const isSolidVisibleRef = useRef(true);
  const isActiveRef = useRef(false);
  const siteHeaderRef = useRef<HTMLElement | null>(null);
  const mobileMenuRef = useRef<HTMLElement | null>(null);

  const handleScroll = useCallback(() => {
    if (!isActiveRef.current) return;
    const siteHeader = siteHeaderRef.current;
    const mobileMenuContainer = mobileMenuRef.current;
    const currentScrollY = window.scrollY;
    const isDesktop = window.innerWidth > DESKTOP_BREAKPOINT;
    const height = window.innerHeight;

    // FIXED: Opt-in solid headers (e.g., coverless light-mode pages) must always
    // stay frosted (.with-background) while preserving auto-hide on downward
    // scroll past threshold and auto-reveal on upward scroll or near top.
    if (solidHeader) {
      const visible = resolveSolidHeaderVisible({
        currentScrollY,
        lastScrollY: lastScrollYRef.current,
        wasVisible: isSolidVisibleRef.current,
      });
      isSolidVisibleRef.current = visible;
      siteHeader?.classList.add('with-background');
      setHeaderVisible(siteHeader, visible);
      const mobileMenu = !isDesktop
        ? (mobileMenuContainer ??
          (mobileMenuRef.current = document.getElementById(
            'mobile-menu-container',
          )))
        : mobileMenuContainer;
      mobileMenu?.classList.toggle('-translate-y-full', !isDesktop && !visible);
      isHeaderPinnedRef.current = visible;
      firstScrollRef.current = false;
      lastScrollYRef.current = currentScrollY;
      return;
    }

    if (siteHeader && !isDesktop) {
      siteHeader.classList.toggle(
        'with-background',
        currentScrollY > height * 0.45,
      );
    }

    if (!isDesktop && firstScrollRef.current) {
      firstScrollRef.current = false;
      lastScrollYRef.current = currentScrollY;
      return;
    }

    if (!isDesktop && window.location.pathname.startsWith(`${Routes.Post}/`)) {
      setHeaderVisible(siteHeader, true);
      mobileMenuContainer?.classList.remove('-translate-y-full');
      lastScrollYRef.current = currentScrollY;
      return;
    }

    // FIXED: Returning all the way to zero must reveal the reference too;
    // otherwise keyboard/hover navigation remains translated out of view.
    if (currentScrollY <= 0) {
      setHeaderVisible(siteHeader, true);
      siteHeader?.classList.remove('with-background');
      isHeaderPinnedRef.current = false;
      mobileMenuContainer?.classList.remove('-translate-y-full');
    } else if (isDesktop) {
      const inCover = currentScrollY <= height * 0.4;
      // Once revealed, the toolbar stays pinned on the way up until it reaches the cover.
      const pinned =
        !inCover &&
        currentScrollY < lastScrollYRef.current &&
        (isHeaderPinnedRef.current || currentScrollY > height * 0.5);
      isHeaderPinnedRef.current = pinned;
      setHeaderVisible(siteHeader, inCover || pinned);
      siteHeader?.classList.toggle('with-background', pinned);
    } else {
      const scrollingDown = currentScrollY > lastScrollYRef.current;
      setHeaderVisible(siteHeader, !scrollingDown);
      mobileMenuContainer?.classList.toggle('-translate-y-full', scrollingDown);
    }
    lastScrollYRef.current = currentScrollY;
  }, [solidHeader]);

  const { run: onScroll, cancel: cancelScroll } = useThrottleFn(
    handleScroll,
    80,
  ) as {
    run: () => void;
    cancel: () => void;
  };
  const documentTarget = useCallback(() => document, []);

  const initNavigator = useCallback(() => {
    cancelScroll();
    firstScrollRef.current = true;
    isHeaderPinnedRef.current = false;
    isSolidVisibleRef.current = true;
    lastScrollYRef.current = window.scrollY;

    // Cache DOM elements for scroll handler
    siteHeaderRef.current = document.getElementById('site-header');
    mobileMenuRef.current = document.getElementById('mobile-menu-container');

    if (solidHeader) {
      siteHeaderRef.current?.classList.add('with-background');
      setHeaderVisible(siteHeaderRef.current, true);
      mobileMenuRef.current?.classList.remove('-translate-y-full');
      isHeaderPinnedRef.current = true;
    }

    isActiveRef.current = true;
    onScroll();
  }, [cancelScroll, onScroll, solidHeader]);

  const cleanupNavigator = useCallback(() => {
    isActiveRef.current = false;
    siteHeaderRef.current = null;
    mobileMenuRef.current = null;
    cancelScroll();
  }, [cancelScroll]);

  const scrollTarget = useCallback(
    () => (typeof window === 'undefined' ? null : window),
    [],
  );

  useEventListener('scroll', onScroll, scrollTarget, { passive: true });
  useEventListener('astro:page-load', initNavigator, documentTarget);
  useEventListener('astro:before-swap', cleanupNavigator, documentTarget);

  useEffect(() => {
    if (document.readyState !== 'loading') {
      initNavigator();
    }

    return () => {
      cleanupNavigator();
    };
  }, [cleanupNavigator, initNavigator]);
};
export { useHeaderScroll };
