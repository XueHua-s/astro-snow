import { memo, useMemo, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import { createDprGovernor } from '@/lib/projects/capability';

interface DprGovernorDriverProps {
  initialDpr: number;
  active: boolean;
  onDprChange: (nextDpr: number) => void;
}

function subscribeVisibility(onChange: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

function getIsDocumentHidden(): boolean {
  return typeof document !== 'undefined' ? document.hidden : false;
}

function getServerHidden(): boolean {
  return false;
}

function subscribeThemeTransition(onChange: () => void): () => void {
  if (
    typeof document === 'undefined' ||
    typeof MutationObserver === 'undefined'
  ) {
    return () => {};
  }
  const root = document.documentElement;
  let last = root.classList.contains('theme-transition');
  const observer = new MutationObserver(() => {
    const next = root.classList.contains('theme-transition');
    if (next !== last) {
      last = next;
      onChange();
    }
  });
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function getIsThemeTransitioning(): boolean {
  return typeof document !== 'undefined'
    ? document.documentElement.classList.contains('theme-transition')
    : false;
}

/**
 * Returns true whenever the continuous WebGL frameloop should yield — either
 * when the browser tab is hidden or while `html.theme-transition` captures its
 * View Transition snapshot & circular reveal (SceneLighting renders the exact
 * snapped post-toggle frame synchronously).
 */
export function useIsStageRuntimePaused(): boolean {
  const isHidden = useSyncExternalStore(
    subscribeVisibility,
    getIsDocumentHidden,
    getServerHidden,
  );
  const isThemeTransitioning = useSyncExternalStore(
    subscribeThemeTransition,
    getIsThemeTransitioning,
    getServerHidden,
  );
  return isHidden || isThemeTransitioning;
}

export const DprGovernorDriver = memo(function DprGovernorDriver({
  initialDpr,
  active,
  onDprChange,
}: DprGovernorDriverProps) {
  const governor = useMemo(
    () => createDprGovernor({ initialDpr }),
    [initialDpr],
  );

  useFrame((_, delta) => {
    if (!active) return;
    const sample = governor.recordFrame(delta);
    if (sample.changed) {
      onDprChange(sample.dpr);
    }
  });

  return null;
});
