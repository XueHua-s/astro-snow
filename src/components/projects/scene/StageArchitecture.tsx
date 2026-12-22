import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import * as THREE from 'three';
import {
  SCENE_THEME_PALETTES,
  STAGE_CENTERPIECE_POSITION,
  STAGE_RADII,
} from '@/lib/projects/scene-theme';
import { createWaterRippleMaterial } from './cloud-sea-shader';
import {
  createContactShadowMaterial,
  syncContactShadowTheme,
} from './contact-shadow-shader';
import { cloneGlbScene, loadGlbAsset, STAGE_MODEL_URLS } from './glb-loader';
import {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  upgradeGlbMaterials,
} from './glb-materials';
import { useSceneThemeBridge } from './scene-context';
import {
  CenterpieceProceduralFallback,
  WorldIslandFallback,
} from './StageArchitectureFallbacks';

interface StageArchitectureProps {
  hasSelection?: boolean;
  onStageMiss?: () => void;
}

interface CenterpieceNodes {
  core: THREE.Object3D | null;
  gimbalOuter: THREE.Object3D | null;
  gimbalInner: THREE.Object3D | null;
  crown: THREE.Object3D | null;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

function normalizeCenterpieceBounds(
  group: THREE.Object3D,
  maxHeight: number,
): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > maxHeight ? maxHeight / size.y : 1;
  group.scale.setScalar(scale);
  group.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
}

function findCenterpieceNodes(root: THREE.Object3D): CenterpieceNodes {
  const nodes: CenterpieceNodes = {
    core: null,
    gimbalOuter: null,
    gimbalInner: null,
    crown: null,
  };
  root.traverse((obj) => {
    const name = obj.name.toLowerCase();
    if (
      !nodes.core &&
      (name.includes('crystalcore') || name.includes('core'))
    ) {
      nodes.core = obj;
    } else if (
      !nodes.gimbalOuter &&
      (name.includes('gimbalouter') || name.includes('outerring'))
    ) {
      nodes.gimbalOuter = obj;
    } else if (
      !nodes.gimbalInner &&
      (name.includes('gimbalinner') || name.includes('innerring'))
    ) {
      nodes.gimbalInner = obj;
    } else if (
      !nodes.crown &&
      (name.includes('snowflakecrown') || name.includes('crown'))
    ) {
      nodes.crown = obj;
    }
  });
  return nodes;
}

function CenterpieceGlb({ hasSelection }: { hasSelection: boolean }) {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(STAGE_MODEL_URLS.centerpiece));
  const yieldRef = useRef(1);

  const { sceneGroup, bindings, nodes } = useMemo(() => {
    const cloned = cloneGlbScene(gltf.scene);
    normalizeCenterpieceBounds(cloned, 2.35);
    const nextBindings = upgradeGlbMaterials(cloned, {
      accentColor: SCENE_THEME_PALETTES.light.sakuraPrimary,
      initialMix: themeBridge.initialMix,
    });
    return {
      sceneGroup: cloned,
      bindings: nextBindings,
      nodes: findCenterpieceNodes(cloned),
    };
  }, [gltf.scene, themeBridge.initialMix]);

  useEffect(() => {
    const apply = (mix: number) =>
      syncGlbMaterialBindings(bindings, mix, 0, 0, yieldRef.current);
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeGlbMaterialBindings(bindings);
    };
  }, [bindings, themeBridge]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = state.clock.elapsedTime;
    yieldRef.current = THREE.MathUtils.lerp(
      yieldRef.current,
      hasSelection ? 0.68 : 1,
      1 - Math.exp(-dt * 6),
    );
    syncGlbMaterialBindings(
      bindings,
      themeBridge.mixRef.current,
      0,
      0,
      yieldRef.current,
    );

    if (nodes.core) nodes.core.rotation.y += dt * 0.34;
    if (nodes.gimbalOuter) {
      nodes.gimbalOuter.rotation.y += dt * 0.24;
      nodes.gimbalOuter.rotation.z = Math.sin(t * 0.45) * 0.14;
    }
    if (nodes.gimbalInner) {
      nodes.gimbalInner.rotation.y -= dt * 0.36;
      nodes.gimbalInner.rotation.x = Math.cos(t * 0.52) * 0.18;
    }
    if (nodes.crown) nodes.crown.rotation.y -= dt * 0.22;
  });

  return <primitive object={sceneGroup} />;
}

/**
 * Mounts a pre-aligned world-space sanctuary GLB directly at [0, 0, 0] with
 * zero recentering so all 9 exhibit pads & central reflecting pool stay flush.
 */
function SanctuaryWorldGlb({ url }: { url: string }) {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(url));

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
      syncGlbMaterialBindings(bindings, mix, 0, 0, 1);
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeGlbMaterialBindings(bindings);
    };
  }, [bindings, themeBridge]);

  useFrame(() => {
    syncGlbMaterialBindings(bindings, themeBridge.mixRef.current, 0, 0, 1);
  });

  return <primitive object={sceneGroup} />;
}

export default function StageArchitecture({
  hasSelection = false,
  onStageMiss,
}: StageArchitectureProps) {
  const themeBridge = useSceneThemeBridge();
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const centerShadowMat = useMemo(
    () => createContactShadowMaterial(themeBridge.initialMix, 0.24, 0.52),
    [themeBridge.initialMix],
  );
  const waterRippleMat = useMemo(
    () => createWaterRippleMaterial(themeBridge.initialMix),
    [themeBridge.initialMix],
  );

  useEffect(() => {
    const apply = (mix: number) => {
      syncContactShadowTheme(centerShadowMat, mix);
      waterRippleMat.uniforms.uThemeMix.value = mix;
    };
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      centerShadowMat.dispose();
      waterRippleMat.dispose();
    };
  }, [centerShadowMat, themeBridge, waterRippleMat]);

  useFrame((state) => {
    const mix = themeBridge.mixRef.current;
    syncContactShadowTheme(centerShadowMat, mix);
    waterRippleMat.uniforms.uThemeMix.value = mix;
    waterRippleMat.uniforms.uTime.value = state.clock.elapsedTime;
  });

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
      <ErrorBoundary fallback={<WorldIslandFallback />}>
        <Suspense fallback={<WorldIslandFallback />}>
          <SanctuaryWorldGlb url={STAGE_MODEL_URLS.worldIsland} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <SanctuaryWorldGlb url={STAGE_MODEL_URLS.worldFlora} />
        </Suspense>
      </ErrorBoundary>

      {/* Subtle animated concentric water-ripple shimmer 0.008u above basin water */}
      <mesh
        name="sanctuary-water-ripples"
        position={[
          0,
          STAGE_RADII.waterSurfaceY + 0.008,
          STAGE_RADII.heroArcZOffset,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        material={waterRippleMat}>
        <ringGeometry
          args={[STAGE_RADII.waterDaisRadius, STAGE_RADII.waterOuterRadius, 64]}
        />
      </mesh>

      <group position={[...STAGE_CENTERPIECE_POSITION]}>
        <mesh
          position={[0, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={centerShadowMat}>
          <planeGeometry args={[2.5, 2.5]} />
        </mesh>
        <ErrorBoundary fallback={<CenterpieceProceduralFallback />}>
          <Suspense fallback={<CenterpieceProceduralFallback />}>
            <CenterpieceGlb hasSelection={hasSelection} />
          </Suspense>
        </ErrorBoundary>
      </group>
    </group>
  );
}
