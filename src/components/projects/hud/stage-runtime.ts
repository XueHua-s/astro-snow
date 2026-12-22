import type { ComponentType } from 'react';
import { supportsWebGL2 } from '@/lib/projects/capability';
import type { StageDioramaProps } from '@/types/projects';

export type StageDioramaLoader = () => Promise<{
  default: ComponentType<StageDioramaProps>;
}>;

// FIXED: Stage 3 wires this single line to `() => import('../scene/StageDioramaCanvas')`
// after merging `scene-coder`'s sibling share branch.
// STAGE-3-WIRE: () => import('../scene/StageDioramaCanvas')
export const defaultLoadStageDiorama: StageDioramaLoader | undefined =
  undefined;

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

const stageDioramaPromiseCache = new WeakMap<
  StageDioramaLoader,
  Promise<ComponentType<StageDioramaProps>>
>();

export function getStageDioramaPromise(
  loader: StageDioramaLoader,
): Promise<ComponentType<StageDioramaProps>> {
  const cached = stageDioramaPromiseCache.get(loader);
  if (cached) return cached;
  const promise = loader()
    .then((mod) => mod.default)
    .catch((error: unknown) => {
      stageDioramaPromiseCache.delete(loader);
      throw error;
    });
  stageDioramaPromiseCache.set(loader, promise);
  return promise;
}
