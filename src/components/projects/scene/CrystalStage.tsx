import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { STAGE_RADII } from '@/lib/projects/scene-theme';
import { createCloudSeaMaterial } from './cloud-sea-shader';
import { useSceneThemeBridge } from './scene-context';
import StageArchitecture from './StageArchitecture';
import { WorldIslandFallback } from './StageArchitectureFallbacks';

interface CrystalStageProps {
  onStageMiss?: () => void;
  enhanced?: boolean;
  hasSelection?: boolean;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

/**
 * Floating Sakura-Snow Sanctuary stage combining a dual-layer parallax
 * Celestial Cloud-Sea GLSL backdrop with the sculpted Blender sky-island
 * (`world-island.glb` + `world-flora.glb`) and astrolabe centerpiece.
 */
export default function CrystalStage({
  onStageMiss,
  enhanced = false,
  hasSelection = false,
}: CrystalStageProps) {
  const themeBridge = useSceneThemeBridge();
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const cloudSeaMaterial = useMemo(
    () =>
      createCloudSeaMaterial(
        themeBridge.initialMix,
        STAGE_RADII.cloudSeaRadius,
      ),
    [themeBridge.initialMix],
  );

  const applyThemeMix = useMemo(
    () => (mix: number) => {
      cloudSeaMaterial.uniforms.uThemeMix.value = mix;
    },
    [cloudSeaMaterial],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeMix);
    return () => {
      unsub();
      cloudSeaMaterial.dispose();
    };
  }, [applyThemeMix, cloudSeaMaterial, themeBridge]);

  useFrame((state) => {
    cloudSeaMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    applyThemeMix(themeBridge.mixRef.current);
  });

  const handleCloudPointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleCloudClick = (event: ThreeEvent<MouseEvent>) => {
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
    <group name="crystal-stage">
      {/* Single-pass dual-layer parallax Celestial Cloud-Sea GLSL backdrop */}
      <mesh
        name="celestial-cloud-sea"
        position={[0, STAGE_RADII.cloudSeaY, -1.0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={cloudSeaMaterial}
        onPointerDown={handleCloudPointerDown}
        onClick={handleCloudClick}>
        <circleGeometry args={[STAGE_RADII.cloudSeaRadius, 72]} />
      </mesh>

      {enhanced ? (
        <StageArchitecture
          hasSelection={hasSelection}
          onStageMiss={onStageMiss}
        />
      ) : (
        <WorldIslandFallback />
      )}
    </group>
  );
}
