import { memo, Suspense, useCallback, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { ErrorBoundary } from 'react-error-boundary';
import * as THREE from 'three';
import type { StageExhibitOrigin } from '@/types/projects';
import type { ExhibitMaterialSet } from './exhibit-materials';
import { STAGE_MODEL_URLS } from './glb-loader';
import { syncGlbMaterialBindings } from './glb-materials';
import { useSceneThemeBridge } from './scene-context';
import type { SculptureGeometrySet } from './sculpture-geometries';
import { useGlbSceneInstance } from './useGlbSceneInstance';

interface GlbPedestalModelProps {
  origin: StageExhibitOrigin;
  pedestalRadius: number;
  pedestalHeight: number;
  accentColor: string;
  geometries: SculptureGeometrySet;
  fallbackMaterials: ExhibitMaterialSet;
  hoverRef: RefObject<number>;
  selectRef: RefObject<number>;
  dimRef: RefObject<number>;
}

function normalizePedestalGroup(
  group: THREE.Object3D,
  targetRadius: number,
  targetHeight: number,
): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const radiusNow = Math.max(size.x, size.z, 0.001) * 0.5;
  const scaleXZ = targetRadius / radiusNow;
  const scaleY = size.y > 0.001 ? targetHeight / size.y : 1;
  group.scale.set(scaleXZ, scaleY, scaleXZ);
  // FIXED: Seat flush atop carved shrine granite plinths (+0.002 avoids base Z-fight).
  group.position.set(
    -center.x * scaleXZ,
    -box.min.y * scaleY + 0.002,
    -center.z * scaleXZ,
  );
}

const GlbPedestalContent = memo(function GlbPedestalContent({
  pedestalRadius,
  pedestalHeight,
  accentColor,
  hoverRef,
  selectRef,
  dimRef,
}: Omit<GlbPedestalModelProps, 'origin' | 'geometries' | 'fallbackMaterials'>) {
  const themeBridge = useSceneThemeBridge();
  const normalize = useCallback(
    (group: THREE.Group) =>
      normalizePedestalGroup(group, pedestalRadius, pedestalHeight),
    [pedestalHeight, pedestalRadius],
  );

  const { sceneGroup, bindings } = useGlbSceneInstance(
    STAGE_MODEL_URLS.pedestal,
    {
      accentColor,
      overrideEmissiveWithAccent: true,
      pedestalStyle: true,
      normalize,
      syncOnThemeChange: (b, mix) =>
        syncGlbMaterialBindings(
          b,
          mix,
          hoverRef.current,
          selectRef.current,
          dimRef.current,
        ),
    },
  );

  useFrame((state) => {
    syncGlbMaterialBindings(
      bindings,
      themeBridge.mixRef.current,
      hoverRef.current,
      selectRef.current,
      dimRef.current,
      state.clock.elapsedTime,
    );
  });

  return <primitive object={sceneGroup} />;
});

/**
 * Loads `/models/projects/stage-pedestal.glb` normalized to exact shrine plinth
 * bounds and restyled at runtime into weathered dark Japanese granite, dark
 * cedar lacquer, muted antique brass, and smoked indigo top inlay.
 */
const GlbPedestalModel = memo(function GlbPedestalModel(
  props: GlbPedestalModelProps,
) {
  const isOwned = props.origin === 'owned';
  const fallback = (
    <group>
      <mesh
        position={[0, props.pedestalHeight * 0.44, 0]}
        castShadow
        receiveShadow
        geometry={
          isOwned
            ? props.geometries.heroPlinth
            : props.geometries.showcasePlinth
        }
        material={props.fallbackMaterials.plinthMaterial}
      />
      <mesh
        position={[0, props.pedestalHeight * 0.92, 0]}
        castShadow
        receiveShadow
        geometry={
          isOwned
            ? props.geometries.heroPlinthCap
            : props.geometries.showcasePlinthCap
        }
        material={props.fallbackMaterials.bodyMaterial}
      />
      <mesh
        position={[0, props.pedestalHeight * 0.82, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={isOwned ? 1 : 0.84}
        geometry={props.geometries.plinthRing}
        material={props.fallbackMaterials.accentMaterial}
      />
    </group>
  );

  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbPedestalContent
          pedestalRadius={props.pedestalRadius}
          pedestalHeight={props.pedestalHeight}
          accentColor={props.accentColor}
          hoverRef={props.hoverRef}
          selectRef={props.selectRef}
          dimRef={props.dimRef}
        />
      </Suspense>
    </ErrorBoundary>
  );
});

export default GlbPedestalModel;
