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
 * Floating Sakura-Snow Sanctuary stage combining a multi-layered animated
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

  const lowerCloudMaterial = useMemo(
    () =>
      createCloudSeaMaterial(themeBridge.initialMix, {
        radius: STAGE_RADII.cloudSeaRadius,
        layerScale: 1.0,
        opacityScale: 0.92,
        driftSpeed: 1.0,
      }),
    [themeBridge.initialMix],
  );

  const upperMistMaterial = useMemo(
    () =>
      createCloudSeaMaterial(themeBridge.initialMix, {
        radius: STAGE_RADII.cloudSeaRadius * 0.84,
        layerScale: 1.38,
        opacityScale: 0.42,
        driftSpeed: -0.72,
      }),
    [themeBridge.initialMix],
  );

  const applyThemeMix = useMemo(
    () => (mix: number) => {
      lowerCloudMaterial.uniforms.uThemeMix.value = mix;
      upperMistMaterial.uniforms.uThemeMix.value = mix;
    },
    [lowerCloudMaterial, upperMistMaterial],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeMix);
    return () => {
      unsub();
      lowerCloudMaterial.dispose();
      upperMistMaterial.dispose();
    };
  }, [applyThemeMix, lowerCloudMaterial, themeBridge, upperMistMaterial]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lowerCloudMaterial.uniforms.uTime.value = t;
    upperMistMaterial.uniforms.uTime.value = t;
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
      {/* Multi-layered drifting Celestial Cloud-Sea & Horizon Mist backdrop */}
      <mesh
        name="celestial-cloud-sea"
        position={[0, STAGE_RADII.cloudSeaY, -1.0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={lowerCloudMaterial}
        onPointerDown={handleCloudPointerDown}
        onClick={handleCloudClick}>
        <circleGeometry args={[STAGE_RADII.cloudSeaRadius, 96]} />
      </mesh>
      <mesh
        name="celestial-horizon-mist"
        position={[0, STAGE_RADII.cloudSeaY + 0.65, -1.8]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={upperMistMaterial}>
        <circleGeometry args={[STAGE_RADII.cloudSeaRadius * 0.84, 72]} />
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
