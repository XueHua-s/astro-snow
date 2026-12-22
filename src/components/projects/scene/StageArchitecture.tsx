import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import { cloneGlbScene, loadGlbAsset, STAGE_MODEL_URLS } from './glb-loader';
import {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  upgradeGlbMaterials,
} from './glb-materials';
import { useSceneThemeBridge } from './scene-context';
import {
  ShrineArchitectureFallback,
  ShrineGroundsFallback,
} from './StageArchitectureFallbacks';

interface StageArchitectureProps {
  onStageMiss?: () => void;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

/**
 * Mounts a pre-aligned world-space Inazuma Shrine GLB directly at [0, 0, 0]
 * with Genshin 3-band cel/toon shading, animated sakura breeze sway, shimmering
 * koi pond caustics, and synchronous 1-frame theme snapping.
 */
function ShrineWorldGlb({ url }: { url: string }) {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(url));
  const elapsedRef = useRef(0);

  const { sceneGroup, bindings } = useMemo(() => {
    const cloned = cloneGlbScene(gltf.scene);
    const nextBindings = upgradeGlbMaterials(cloned, {
      initialMix: themeBridge.initialMix,
      worldPalette: true,
    });
    return { sceneGroup: cloned, bindings: nextBindings };
  }, [gltf.scene, themeBridge.initialMix]);

  useEffect(() => {
    const apply = (mix: number) =>
      syncGlbMaterialBindings(bindings, mix, 0, 0, 1, elapsedRef.current);
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeGlbMaterialBindings(bindings);
    };
  }, [bindings, themeBridge]);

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
}

export default function StageArchitecture({
  onStageMiss,
}: StageArchitectureProps) {
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const handleWorldPointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleWorldClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onStageMiss) return;
    const down = pointerDownRef.current;
    pointerDownRef.current = null;
    if (
      down &&
      Math.hypot(event.clientX - down.x, event.clientY - down.y) >
        CLICK_DRAG_THRESHOLD_PX
    ) {
      return;
    }
    onStageMiss();
  };

  return (
    <group
      name="stage-architecture"
      onPointerDown={handleWorldPointerDown}
      onClick={handleWorldClick}>
      <ErrorBoundary fallback={<ShrineGroundsFallback />}>
        <Suspense fallback={<ShrineGroundsFallback />}>
          <ShrineWorldGlb url={STAGE_MODEL_URLS.shrineGrounds} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={<ShrineArchitectureFallback />}>
        <Suspense fallback={<ShrineArchitectureFallback />}>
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
}
