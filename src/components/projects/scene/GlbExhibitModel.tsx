import {
  Suspense,
  use,
  useEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import { useFrame } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import * as THREE from 'three';
import type { ExhibitShape } from '@/types/projects';
import type { ExhibitMaterialSet } from './exhibit-materials';
import { cloneGlbScene, loadGlbAsset } from './glb-loader';
import {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  upgradeGlbMaterials,
} from './glb-materials';
import { useSceneThemeBridge } from './scene-context';
import type { SculptureGeometrySet } from './sculpture-geometries';
import SculptureShape from './SculptureShapes';

const SCALE_IN_DURATION_SEC = 0.35;
const TARGET_ICON_HEIGHT = 1.25;

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function normalizeIconGroup(group: THREE.Object3D): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.y, size.x * 0.96, 0.001);
  const scale =
    maxDim > 1.42 || maxDim < 0.92 ? TARGET_ICON_HEIGHT / maxDim : 1;
  group.scale.setScalar(scale);
  group.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
}

export function CrystalShimmerPlaceholder({
  accentColor,
  phase,
}: {
  accentColor: string;
  phase: number;
}) {
  const meshRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.rotation.y += Math.min(delta, 0.08) * 1.4;
    const pulse = 0.88 + 0.14 * Math.sin(state.clock.elapsedTime * 3.8 + phase);
    mesh.scale.setScalar(pulse);
  });

  return (
    <mesh ref={meshRef} position={[0, 0.62, 0]}>
      <octahedronGeometry args={[0.42, 0]} />
      <meshPhysicalMaterial
        color={accentColor || '#80dbff'}
        emissive={accentColor || '#80dbff'}
        emissiveIntensity={0.6}
        roughness={0.12}
        metalness={0.1}
        clearcoat={1}
        transparent
        opacity={0.52}
      />
    </mesh>
  );
}

interface GlbIconContentProps {
  exhibitId: string;
  modelUrl: string;
  accentColor: string;
  phase: number;
  hoverRef: RefObject<number>;
  selectRef: RefObject<number>;
  dimRef: RefObject<number>;
  onResolved?: (exhibitId: string) => void;
}

function GlbIconContent({
  exhibitId,
  modelUrl,
  accentColor,
  phase,
  hoverRef,
  selectRef,
  dimRef,
  onResolved,
}: GlbIconContentProps) {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(modelUrl));
  const holderRef = useRef<THREE.Group | null>(null);
  const popElapsedRef = useRef(0);

  const { sceneGroup, bindings } = useMemo(() => {
    const cloned = cloneGlbScene(gltf.scene);
    normalizeIconGroup(cloned);
    const nextBindings = upgradeGlbMaterials(cloned, {
      accentColor,
      initialMix: themeBridge.initialMix,
    });
    return { sceneGroup: cloned, bindings: nextBindings };
  }, [accentColor, gltf.scene, themeBridge.initialMix]);

  useEffect(() => {
    onResolved?.(exhibitId);
  }, [exhibitId, onResolved]);

  useEffect(() => {
    const apply = (mix: number) =>
      syncGlbMaterialBindings(
        bindings,
        mix,
        hoverRef.current,
        selectRef.current,
        dimRef.current,
      );
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeGlbMaterialBindings(bindings);
    };
  }, [bindings, dimRef, hoverRef, selectRef, themeBridge]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = state.clock.elapsedTime;
    const hover = hoverRef.current;
    const selected = selectRef.current;
    const dim = dimRef.current;

    syncGlbMaterialBindings(
      bindings,
      themeBridge.mixRef.current,
      hover,
      selected,
      dim,
    );

    if (holderRef.current) {
      if (popElapsedRef.current < SCALE_IN_DURATION_SEC) {
        popElapsedRef.current = Math.min(
          SCALE_IN_DURATION_SEC,
          popElapsedRef.current + dt,
        );
      }
      const pop = easeOutBack(popElapsedRef.current / SCALE_IN_DURATION_SEC);
      const dimScale = THREE.MathUtils.lerp(0.88, 1, dim);
      const focusScale = 1 + hover * 0.055 + selected * 0.07;
      holderRef.current.scale.setScalar(
        Math.max(0.01, pop * dimScale * focusScale),
      );

      // Gentle sculptural sway keeps the sculpted 3D icon face readable
      const swayAmp = THREE.MathUtils.lerp(0.28, 0.14, selected);
      holderRef.current.rotation.y = Math.sin(t * 0.62 + phase) * swayAmp;
      holderRef.current.rotation.x = Math.cos(t * 0.48 + phase) * 0.04;
    }
  });

  return (
    <group ref={holderRef} scale={0.01}>
      <primitive object={sceneGroup} />
    </group>
  );
}

interface GlbIconModelProps {
  exhibitId: string;
  modelUrl: string | null;
  accentColor: string;
  shape: ExhibitShape;
  phase: number;
  geometries: SculptureGeometrySet;
  fallbackMaterials: ExhibitMaterialSet;
  hoverRef: RefObject<number>;
  selectRef: RefObject<number>;
  dimRef: RefObject<number>;
  energyRef: RefObject<number>;
  onResolved?: (exhibitId: string) => void;
}

export function GlbIconModel({
  exhibitId,
  modelUrl,
  accentColor,
  shape,
  phase,
  geometries,
  fallbackMaterials,
  hoverRef,
  selectRef,
  dimRef,
  energyRef,
  onResolved,
}: GlbIconModelProps) {
  const proceduralFallback = (
    <group position={[0, 0.62, 0]} scale={0.78}>
      <SculptureShape
        shape={shape}
        geometries={geometries}
        bodyMaterial={fallbackMaterials.bodyMaterial}
        accentMaterial={fallbackMaterials.accentMaterial}
        fresnelMaterial={fallbackMaterials.fresnelMaterial}
        phase={phase}
        energyRef={energyRef}
      />
    </group>
  );

  if (!modelUrl) {
    return proceduralFallback;
  }

  return (
    <ErrorBoundary
      fallback={proceduralFallback}
      onError={() => onResolved?.(exhibitId)}>
      <Suspense
        fallback={
          <CrystalShimmerPlaceholder accentColor={accentColor} phase={phase} />
        }>
        <GlbIconContent
          exhibitId={exhibitId}
          modelUrl={modelUrl}
          accentColor={accentColor}
          phase={phase}
          hoverRef={hoverRef}
          selectRef={selectRef}
          dimRef={dimRef}
          onResolved={onResolved}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
