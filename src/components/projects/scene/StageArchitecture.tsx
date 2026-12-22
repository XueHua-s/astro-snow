import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import * as THREE from 'three';
import {
  SCENE_THEME_PALETTES,
  STAGE_ARCH_PILLARS,
  STAGE_CENTERPIECE_POSITION,
  type StagePillarPlacement,
} from '@/lib/projects/scene-theme';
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
  ArchPillarFallback,
  CenterpieceProceduralFallback,
} from './StageArchitectureFallbacks';

interface StageArchitectureProps {
  hasSelection?: boolean;
}

interface CenterpieceNodes {
  core: THREE.Object3D | null;
  gimbalOuter: THREE.Object3D | null;
  gimbalInner: THREE.Object3D | null;
  crown: THREE.Object3D | null;
}

function normalizeArchitectureBounds(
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
    normalizeArchitectureBounds(cloned, 2.35);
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

function ArchPillarGlb({ placement }: { placement: StagePillarPlacement }) {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(STAGE_MODEL_URLS.archPillar));

  const { sceneGroup, bindings } = useMemo(() => {
    const cloned = cloneGlbScene(gltf.scene);
    normalizeArchitectureBounds(cloned, 3.85);
    const nextBindings = upgradeGlbMaterials(cloned, {
      accentColor: SCENE_THEME_PALETTES.light.skyPrimary,
      initialMix: themeBridge.initialMix,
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

  // FIXED: Apply placement.scale on an outer group so R3F never overwrites the
  // normalized scale/offset computed by normalizeArchitectureBounds(sceneGroup).
  return (
    <group scale={placement.scale}>
      <primitive object={sceneGroup} />
    </group>
  );
}

export default function StageArchitecture({
  hasSelection = false,
}: StageArchitectureProps) {
  const themeBridge = useSceneThemeBridge();
  const centerShadowMat = useMemo(
    () => createContactShadowMaterial(themeBridge.initialMix, 0.24, 0.52),
    [themeBridge.initialMix],
  );
  const pillarShadowMat = useMemo(
    () => createContactShadowMaterial(themeBridge.initialMix, 0.18, 0.44),
    [themeBridge.initialMix],
  );

  useEffect(() => {
    const apply = (mix: number) => {
      syncContactShadowTheme(centerShadowMat, mix);
      syncContactShadowTheme(pillarShadowMat, mix);
    };
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      centerShadowMat.dispose();
      pillarShadowMat.dispose();
    };
  }, [centerShadowMat, pillarShadowMat, themeBridge]);

  useFrame(() => {
    const mix = themeBridge.mixRef.current;
    syncContactShadowTheme(centerShadowMat, mix);
    syncContactShadowTheme(pillarShadowMat, mix);
  });

  return (
    <group name="stage-architecture">
      <group position={[...STAGE_CENTERPIECE_POSITION]}>
        <mesh
          position={[0, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={centerShadowMat}>
          <planeGeometry args={[3.5, 3.5]} />
        </mesh>
        <ErrorBoundary fallback={<CenterpieceProceduralFallback />}>
          <Suspense fallback={<CenterpieceProceduralFallback />}>
            <CenterpieceGlb hasSelection={hasSelection} />
          </Suspense>
        </ErrorBoundary>
      </group>

      {STAGE_ARCH_PILLARS.map((pillar, idx) => (
        <group
          key={idx}
          position={[...pillar.position]}
          rotation={[0, pillar.rotationY, 0]}>
          <mesh
            position={[0, 0.008, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={pillarShadowMat}>
            <planeGeometry args={[1.6, 1.6]} />
          </mesh>
          <ErrorBoundary fallback={<ArchPillarFallback scale={pillar.scale} />}>
            <Suspense fallback={<ArchPillarFallback scale={pillar.scale} />}>
              <ArchPillarGlb placement={pillar} />
            </Suspense>
          </ErrorBoundary>
        </group>
      ))}
    </group>
  );
}
