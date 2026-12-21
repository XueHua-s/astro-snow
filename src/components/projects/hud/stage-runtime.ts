import type { ComponentType } from 'react';
import { supportsWebGL2 } from '@/lib/projects/capability';
import type { DioramaCanvasProps } from '@/types/projects';

export type DioramaLoader = () => Promise<{
  default: ComponentType<DioramaCanvasProps>;
}>;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export const emptySubscribe = () => () => {};

export function subscribeToReducedMotion(listener: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener('change', listener);
  return () => {
    mediaQuery.removeEventListener('change', listener);
  };
}

export function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

let cachedWebGLSupport: boolean | null = null;

export function defaultCheckWebGL(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  cachedWebGLSupport = supportsWebGL2();
  return cachedWebGLSupport;
}

const dioramaPromiseCache = new WeakMap<
  DioramaLoader,
  Promise<ComponentType<DioramaCanvasProps>>
>();

export function getDioramaPromise(
  loader: DioramaLoader,
): Promise<ComponentType<DioramaCanvasProps>> {
  const cached = dioramaPromiseCache.get(loader);
  if (cached) return cached;
  const promise = loader()
    .then((mod) => mod.default)
    .catch((error: unknown) => {
      dioramaPromiseCache.delete(loader);
      throw error;
    });
  dioramaPromiseCache.set(loader, promise);
  return promise;
}
