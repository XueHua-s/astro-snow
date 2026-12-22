import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  SCENE_THEME_PALETTES,
  type StageExhibitPlacement,
} from '@/lib/projects/scene-theme';
import type { StageExhibitItem } from '@/types/projects';
import {
  createCausticPoolMaterial,
  createContactShadowMaterial,
  syncCausticPoolTheme,
  syncContactShadowTheme,
} from './contact-shadow-shader';
import {
  createExhibitMaterials,
  disposeExhibitMaterials,
  syncExhibitTheme,
} from './exhibit-materials';
import { GlbIconModel } from './GlbExhibitModel';
import GlbPedestalModel from './GlbPedestalModel';
import { useSceneThemeBridge } from './scene-context';
import type { SculptureGeometrySet } from './sculpture-geometries';

const CLICK_DRAG_THRESHOLD_PX = 6;

interface StageExhibitItemProps {
  exhibit: StageExhibitItem;
  placement: StageExhibitPlacement;
  index: number;
  geometries: SculptureGeometrySet;
  isSelected: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  onSelect: (id: string) => void;
  onMeshHoverChange: (id: string, hovered: boolean) => void;
  onModelResolved?: (id: string) => void;
}

export default function StageExhibitItem({
  exhibit,
  placement,
  index,
  geometries,
  isSelected,
  isHovered,
  isDimmed,
  onSelect,
  onMeshHoverChange,
  onModelResolved,
}: StageExhibitItemProps) {
  const themeBridge = useSceneThemeBridge();
  const rootRef = useRef<THREE.Group | null>(null);
  const iconGroupRef = useRef<THREE.Group | null>(null);
  const haloRef = useRef<THREE.Mesh | null>(null);

  const hoverAnimRef = useRef(0);
  const selectAnimRef = useRef(isSelected ? 1 : 0);
  const dimAnimRef = useRef(isDimmed ? 0 : 1);
  const energyRef = useRef(0);

  const isOwned = exhibit.origin === 'owned';
  const phase = index * 1.13 + (isOwned ? 0 : 2.1);
  const iconHoverBaseY = placement.pedestalHeight + (isOwned ? 0.3 : 0.28);

  const materials = useMemo(
    () =>
      createExhibitMaterials(
        exhibit.accentColor,
        isOwned,
        themeBridge.initialMix,
      ),
    [exhibit.accentColor, isOwned, themeBridge.initialMix],
  );
  const pedestalShadowMat = useMemo(
    () => createContactShadowMaterial(themeBridge.initialMix, 0.24, 0.52),
    [themeBridge.initialMix],
  );
  const causticPoolMat = useMemo(
    () =>
      createCausticPoolMaterial(exhibit.accentColor, themeBridge.initialMix),
    [exhibit.accentColor, themeBridge.initialMix],
  );

  useEffect(() => {
    const apply = (mix: number) => {
      syncExhibitTheme(materials, mix, dimAnimRef.current);
      syncContactShadowTheme(pedestalShadowMat, mix, dimAnimRef.current);
      syncCausticPoolTheme(
        causticPoolMat,
        mix,
        1,
        energyRef.current,
        dimAnimRef.current,
      );
    };
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeExhibitMaterials(materials);
      pedestalShadowMat.dispose();
      causticPoolMat.dispose();
    };
  }, [causticPoolMat, materials, pedestalShadowMat, themeBridge]);

  useFrame((state, delta) => {
    const smooth = 1 - Math.exp(-Math.min(delta, 0.08) * 9);
    const elapsed = state.clock.elapsedTime;
    const mix = themeBridge.mixRef.current;

    hoverAnimRef.current = THREE.MathUtils.lerp(
      hoverAnimRef.current,
      isHovered ? 1 : 0,
      smooth,
    );
    selectAnimRef.current = THREE.MathUtils.lerp(
      selectAnimRef.current,
      isSelected ? 1 : 0,
      smooth,
    );
    dimAnimRef.current = THREE.MathUtils.lerp(
      dimAnimRef.current,
      isDimmed ? 0 : 1,
      smooth,
    );

    const hover = hoverAnimRef.current;
    const selected = selectAnimRef.current;
    const dim = dimAnimRef.current;
    const emissiveDim = THREE.MathUtils.lerp(0.15, 1, dim);
    energyRef.current = Math.max(hover, selected);

    syncExhibitTheme(materials, mix, dim);
    syncContactShadowTheme(
      pedestalShadowMat,
      mix,
      THREE.MathUtils.lerp(0.4, 1, dim),
    );

    const bob = Math.sin(elapsed * 1.4 + phase) * 0.08;
    syncCausticPoolTheme(
      causticPoolMat,
      mix,
      THREE.MathUtils.clamp(1 - bob * 0.6, 0.88, 1.12),
      energyRef.current,
      emissiveDim,
    );

    const emBase = THREE.MathUtils.lerp(
      SCENE_THEME_PALETTES.light.emissiveScale,
      SCENE_THEME_PALETTES.dark.emissiveScale,
      mix,
    );
    materials.fresnelMaterial.uniforms.uTime.value = elapsed;
    materials.fresnelMaterial.uniforms.uHover.value = hover;
    materials.fresnelMaterial.uniforms.uSelected.value = selected;
    materials.fresnelMaterial.uniforms.uDim.value = emissiveDim;
    materials.bodyMaterial.emissiveIntensity =
      (0.12 + emBase * 0.22 + hover * 0.24 + selected * 0.34) * emissiveDim;
    materials.accentMaterial.emissiveIntensity =
      (0.45 + emBase * 0.65 + hover * 0.48 + selected * 0.78) * emissiveDim;
    materials.plinthMaterial.emissiveIntensity =
      (0.06 + mix * 0.14 + selected * 0.28) * emissiveDim;
    materials.beamMaterial.uniforms.uTime.value = elapsed;
    materials.beamMaterial.uniforms.uStrength.value = selected * emissiveDim;
    materials.haloMaterial.opacity =
      (selected * 0.68 + hover * 0.36) *
      (0.84 + 0.16 * Math.sin(elapsed * 3.2 + phase)) *
      emissiveDim;

    if (rootRef.current) {
      rootRef.current.position.y = placement.position[1] - (1 - dim) * 0.22;
    }
    if (iconGroupRef.current) {
      iconGroupRef.current.position.y =
        iconHoverBaseY + bob + hover * 0.16 + selected * 0.1;
    }
    if (haloRef.current) {
      haloRef.current.scale.setScalar(
        (isOwned ? 1 : 0.86) * (1 + Math.sin(elapsed * 2.8 + phase) * 0.035),
      );
    }
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onMeshHoverChange(exhibit.id, true);
  };
  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onMeshHoverChange(exhibit.id, false);
  };
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > CLICK_DRAG_THRESHOLD_PX) return;
    onSelect(exhibit.id);
  };

  const shadowDia = placement.pedestalRadius * 2.7;
  const causticDia = isOwned ? 1.36 : 1.18;

  return (
    <group
      ref={rootRef}
      name={`stage-exhibit-${exhibit.id}`}
      position={[...placement.position]}
      rotation={[0, placement.rotationY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}>
      <mesh
        position={[0, -placement.crownBoost + 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={pedestalShadowMat}>
        <planeGeometry args={[shadowDia, shadowDia]} />
      </mesh>
      {placement.crownBoost > 0.01 && (
        <mesh
          position={[0, -placement.crownBoost * 0.5, 0]}
          material={materials.plinthMaterial}>
          <cylinderGeometry
            args={[
              placement.pedestalRadius * 1.04,
              placement.pedestalRadius * 1.16,
              placement.crownBoost + 0.01,
              24,
            ]}
          />
        </mesh>
      )}
      <GlbPedestalModel
        origin={exhibit.origin}
        pedestalRadius={placement.pedestalRadius}
        pedestalHeight={placement.pedestalHeight}
        accentColor={exhibit.accentColor}
        geometries={geometries}
        fallbackMaterials={materials}
        hoverRef={hoverAnimRef}
        selectRef={selectAnimRef}
        dimRef={dimAnimRef}
      />
      {!isOwned && (
        <mesh
          position={[0, -0.32, 0]}
          rotation={[Math.PI, 0, 0]}
          scale={0.82}
          geometry={geometries.underShard}
          material={materials.plinthMaterial}
        />
      )}
      <mesh
        position={[0, placement.pedestalHeight + 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={causticPoolMat}>
        <planeGeometry args={[causticDia, causticDia]} />
      </mesh>
      <mesh
        ref={haloRef}
        position={[0, 0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geometries.selectionHalo}
        material={materials.haloMaterial}
      />
      <mesh
        position={[0, placement.pedestalHeight + 1.22, 0]}
        scale={isOwned ? 1 : 0.86}
        geometry={geometries.selectionBeam}
        material={materials.beamMaterial}
      />
      <group ref={iconGroupRef} position={[0, iconHoverBaseY, 0]}>
        <GlbIconModel
          exhibitId={exhibit.id}
          modelUrl={exhibit.modelUrl}
          accentColor={exhibit.accentColor}
          shape={exhibit.exhibitShape}
          phase={phase}
          geometries={geometries}
          fallbackMaterials={materials}
          hoverRef={hoverAnimRef}
          selectRef={selectAnimRef}
          dimRef={dimAnimRef}
          energyRef={energyRef}
          onResolved={onModelResolved}
        />
      </group>
    </group>
  );
}
