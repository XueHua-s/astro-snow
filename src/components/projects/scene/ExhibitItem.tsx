import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  SCENE_THEME_PALETTES,
  type ExhibitPlacement,
} from '@/lib/projects/scene-theme';
import type { ResolvedProject } from '@/types/projects';
import {
  createExhibitMaterials,
  disposeExhibitMaterials,
  syncExhibitTheme,
} from './exhibit-materials';
import { useSceneThemeBridge } from './scene-context';
import type { SculptureGeometrySet } from './sculpture-geometries';
import SculptureShape from './SculptureShapes';

const CLICK_DRAG_THRESHOLD_PX = 6;

interface ExhibitItemProps {
  project: ResolvedProject;
  placement: ExhibitPlacement;
  index: number;
  geometries: SculptureGeometrySet;
  isSelected: boolean;
  isDimmed: boolean;
  onSelect: (id: string) => void;
  onHoverChange: (hovered: boolean) => void;
}

export default function ExhibitItem({
  project,
  placement,
  index,
  geometries,
  isSelected,
  isDimmed,
  onSelect,
  onHoverChange,
}: ExhibitItemProps) {
  const themeBridge = useSceneThemeBridge();
  const rootRef = useRef<THREE.Group | null>(null);
  const sculptureGroupRef = useRef<THREE.Group | null>(null);
  const haloRef = useRef<THREE.Mesh | null>(null);

  const hoveredRef = useRef(false);
  const hoverAnimRef = useRef(0);
  const selectAnimRef = useRef(isSelected ? 1 : 0);
  const dimAnimRef = useRef(isDimmed ? 0.34 : 1);
  const energyRef = useRef(0);

  const isHero = project.tier === 'hero';
  const phase = index * 1.17 + (isHero ? 0 : 2.3);

  const materials = useMemo(
    () =>
      createExhibitMaterials(
        project.accentColor,
        isHero,
        themeBridge.initialMix,
      ),
    [isHero, project.accentColor, themeBridge.initialMix],
  );

  useEffect(() => {
    const apply = (mix: number) => syncExhibitTheme(materials, mix);
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(apply);
    return () => {
      unsub();
      disposeExhibitMaterials(materials);
    };
  }, [materials, themeBridge]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const smooth = 1 - Math.exp(-dt * 9);
    const elapsed = state.clock.elapsedTime;
    const mix = themeBridge.mixRef.current;

    hoverAnimRef.current = THREE.MathUtils.lerp(
      hoverAnimRef.current,
      hoveredRef.current ? 1 : 0,
      smooth,
    );
    selectAnimRef.current = THREE.MathUtils.lerp(
      selectAnimRef.current,
      isSelected ? 1 : 0,
      smooth,
    );
    dimAnimRef.current = THREE.MathUtils.lerp(
      dimAnimRef.current,
      isDimmed ? 0.34 : 1,
      smooth,
    );

    const hover = hoverAnimRef.current;
    const selected = selectAnimRef.current;
    const dim = dimAnimRef.current;
    energyRef.current = Math.max(hover, selected);

    syncExhibitTheme(materials, mix);
    const emissiveBase = THREE.MathUtils.lerp(
      SCENE_THEME_PALETTES.light.emissiveScale,
      SCENE_THEME_PALETTES.dark.emissiveScale,
      mix,
    );

    materials.fresnelMaterial.uniforms.uTime.value = elapsed;
    materials.fresnelMaterial.uniforms.uHover.value = hover;
    materials.fresnelMaterial.uniforms.uSelected.value = selected;
    materials.fresnelMaterial.uniforms.uDim.value = dim;

    materials.bodyMaterial.emissiveIntensity =
      (0.14 + emissiveBase * 0.28 + hover * 0.24 + selected * 0.36) * dim;
    materials.bodyMaterial.opacity = THREE.MathUtils.lerp(0.45, 0.93, dim);
    materials.accentMaterial.emissiveIntensity =
      (0.48 + emissiveBase * 0.72 + hover * 0.45 + selected * 0.75) * dim;
    materials.accentMaterial.opacity = THREE.MathUtils.lerp(0.42, 0.96, dim);
    materials.plinthMaterial.emissiveIntensity =
      (0.1 + mix * 0.18 + selected * 0.35) * dim;

    materials.beamMaterial.uniforms.uTime.value = elapsed;
    materials.beamMaterial.uniforms.uStrength.value = selected * dim;
    materials.haloMaterial.opacity =
      (selected * 0.72 + hover * 0.35) *
      (0.84 + 0.16 * Math.sin(elapsed * 3.4 + phase)) *
      dim;

    if (rootRef.current) {
      rootRef.current.position.y = placement.position[1] + (1 - dim) * -0.34;
    }

    if (sculptureGroupRef.current) {
      const localBaseY = placement.pedestalHeight + (isHero ? 1.05 : 0.96);
      const bob = Math.sin(elapsed * 1.45 + phase) * 0.11;
      sculptureGroupRef.current.position.y =
        localBaseY + bob + hover * 0.24 + selected * 0.16;
      sculptureGroupRef.current.scale.setScalar(
        1 + hover * 0.06 + selected * 0.08,
      );
    }

    if (haloRef.current) {
      haloRef.current.scale.setScalar(
        1 + Math.sin(elapsed * 2.8 + phase) * 0.04,
      );
    }
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    hoveredRef.current = true;
    onHoverChange(true);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    hoveredRef.current = false;
    onHoverChange(false);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > CLICK_DRAG_THRESHOLD_PX) return;
    onSelect(project.id);
  };

  const scaleFactor = isHero ? 1 : 0.74;

  return (
    <group
      ref={rootRef}
      name={`exhibit-${project.id}`}
      position={[
        placement.position[0],
        placement.position[1],
        placement.position[2],
      ]}
      rotation={[0, placement.rotationY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}>
      <mesh
        position={[0, placement.pedestalHeight * 0.42, 0]}
        geometry={isHero ? geometries.heroPlinth : geometries.showcasePlinth}
        material={materials.plinthMaterial}
      />
      <mesh
        position={[0, placement.pedestalHeight * 0.92, 0]}
        geometry={
          isHero ? geometries.heroPlinthCap : geometries.showcasePlinthCap
        }
        material={materials.bodyMaterial}
      />
      <mesh
        position={[0, placement.pedestalHeight * 0.84, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={isHero ? 1 : 0.72}
        geometry={geometries.plinthRing}
        material={materials.accentMaterial}
      />
      <mesh
        position={[0, -0.34, 0]}
        rotation={[Math.PI, 0, 0]}
        scale={isHero ? 1 : 0.72}
        geometry={geometries.underShard}
        material={materials.plinthMaterial}
      />

      <mesh
        ref={haloRef}
        position={[0, 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={scaleFactor}
        geometry={geometries.selectionHalo}
        material={materials.haloMaterial}
      />
      <mesh
        position={[0, placement.pedestalHeight + 1.25, 0]}
        scale={scaleFactor}
        geometry={geometries.selectionBeam}
        material={materials.beamMaterial}
      />

      <group
        ref={sculptureGroupRef}
        position={[0, placement.pedestalHeight + (isHero ? 1.05 : 0.96), 0]}>
        <SculptureShape
          shape={project.exhibitShape}
          geometries={geometries}
          bodyMaterial={materials.bodyMaterial}
          accentMaterial={materials.accentMaterial}
          fresnelMaterial={materials.fresnelMaterial}
          phase={phase}
          energyRef={energyRef}
        />
      </group>
    </group>
  );
}
