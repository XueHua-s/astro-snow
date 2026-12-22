import { useMemo, useSyncExternalStore } from 'react';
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

export function useIsDocumentHidden(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    getIsDocumentHidden,
    getServerHidden,
  );
}

export function DprGovernorDriver({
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
}
