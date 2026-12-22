import { memo, Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import { STAGE_MODEL_URLS } from './glb-loader';
import { syncGlbMaterialBindings } from './glb-materials';
import { useSceneThemeBridge } from './scene-context';
import {
  ShrineArchitectureFallback,
  ShrineGroundsFallback,
} from './StageArchitectureFallbacks';
import { useGlbSceneInstance } from './useGlbSceneInstance';

const GROUNDS_FALLBACK = <ShrineGroundsFallback />;
const ARCH_FALLBACK = <ShrineArchitectureFallback />;

/**
 * Mounts a pre-aligned world-space Inazuma Shrine GLB directly at [0, 0, 0]
 * with Genshin 3-band cel/toon shading, animated sakura breeze sway, shimmering
 * koi pond caustics, and unified theme synchronization.
 */
const ShrineWorldGlb = memo(function ShrineWorldGlb({ url }: { url: string }) {
  const themeBridge = useSceneThemeBridge();
  const elapsedRef = useRef(0);

  const { sceneGroup, bindings } = useGlbSceneInstance(url, {
    worldPalette: true,
    syncOnThemeChange: (b, mix) =>
      syncGlbMaterialBindings(b, mix, 0, 0, 1, elapsedRef.current),
  });

  useFrame((state) => {
    elapsedRef.current = state.clock.elapsedTime;
    syncGlbMaterialBindings(
      bindings,
      themeBridge.mixRef.current,
      0,
      0,
      1,
      elapsedRef.current,
    );
  });

  return <primitive object={sceneGroup} />;
});

const StageArchitecture = memo(function StageArchitecture() {
  return (
    <group name="stage-architecture">
      <ErrorBoundary fallback={GROUNDS_FALLBACK}>
        <Suspense fallback={GROUNDS_FALLBACK}>
          <ShrineWorldGlb url={STAGE_MODEL_URLS.shrineGrounds} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={ARCH_FALLBACK}>
        <Suspense fallback={ARCH_FALLBACK}>
          <ShrineWorldGlb url={STAGE_MODEL_URLS.shrineArchitecture} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <ShrineWorldGlb url={STAGE_MODEL_URLS.shrineSakuraGrove} />
        </Suspense>
      </ErrorBoundary>
    </group>
  );
});

export default StageArchitecture;
