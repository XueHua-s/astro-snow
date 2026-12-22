import { createContext, useContext, type RefObject } from 'react';

export type ThemeSnapListener = (mix: number) => void;

export interface SceneThemeBridge {
  /** Initial light/dark mix captured on mount (0 = light, 1 = dark). */
  readonly initialMix: number;
  /** Animated theme mix: 0 = light studio, 1 = dark anime twilight. */
  readonly mixRef: RefObject<number>;
  /** Subscribe to synchronous snaps triggered inside View Transitions. */
  subscribeSnap(listener: ThemeSnapListener): () => void;
  /** Notify all subscribers synchronously before the View Transition snapshot. */
  emitSnap(mix: number): void;
}

export function createSceneThemeBridge(
  initialMix: number,
  mixRef: RefObject<number>,
): SceneThemeBridge {
  const listeners = new Set<ThemeSnapListener>();

  return {
    initialMix,
    mixRef,
    subscribeSnap(listener: ThemeSnapListener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emitSnap(mix: number) {
      mixRef.current = mix;
      listeners.forEach((listener) => listener(mix));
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
