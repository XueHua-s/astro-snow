import { createContext, useContext, type RefObject } from 'react';

export type ThemeChangeListener = (mix: number) => void;

export interface SceneThemeBridge {
  /** Initial light/dark mix captured on mount (0 = daylight shrine, 1 = night festival). */
  readonly initialMix: number;
  /** Animated theme mix: 0 = daylight shrine, 1 = night festival. */
  readonly mixRef: RefObject<number>;
  /** Subscribe to every theme mix update (animated lerps and synchronous View Transition snaps). */
  subscribe(listener: ThemeChangeListener): () => void;
  /** Update the current theme mix and notify all subscribers synchronously. */
  setMix(mix: number): void;
  /** Register an idempotent GPU resource cleanup invoked on canvas teardown. */
  registerCleanup(cleanup: () => void): () => void;
  /** Run all registered GPU cleanups cleanly before full WebGL context loss. */
  runCleanups(): void;
}

export function createSceneThemeBridge(
  initialMix: number,
  mixRef: RefObject<number>,
): SceneThemeBridge {
  const listeners = new Set<ThemeChangeListener>();
  const cleanups = new Set<() => void>();

  return {
    initialMix,
    mixRef,
    subscribe(listener: ThemeChangeListener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setMix(mix: number) {
      if (Object.is(mixRef.current, mix)) return;
      mixRef.current = mix;
      listeners.forEach((listener) => listener(mix));
    },
    registerCleanup(cleanup: () => void) {
      cleanups.add(cleanup);
      return () => {
        cleanups.delete(cleanup);
      };
    },
    runCleanups() {
      for (const cleanup of [...cleanups]) {
        cleanups.delete(cleanup);
        cleanup();
      }
    },
  };
}

export const SceneThemeContext = createContext<SceneThemeBridge | null>(null);

export function useSceneThemeBridge(): SceneThemeBridge {
  const bridge = useContext(SceneThemeContext);
  if (!bridge) {
    throw new Error(
      'useSceneThemeBridge must be used within StageDioramaCanvas',
    );
  }
  return bridge;
}
