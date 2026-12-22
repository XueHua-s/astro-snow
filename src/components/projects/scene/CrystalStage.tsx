import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { STAGE_RADII } from '@/lib/projects/scene-theme';
import { createAnimeSkyMaterial } from './anime-sky-shader';
import { useSceneThemeBridge } from './scene-context';
import StageArchitecture from './StageArchitecture';
import { ShrineGroundsFallback } from './StageArchitectureFallbacks';

interface CrystalStageProps {
  onStageMiss?: () => void;
  enhanced?: boolean;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

/**
 * Grounded Genshin Impact Inazuma Sakura Forest & Shrine stage pairing a
 * Makoto Shinkai painted anime sky dome (cerulean sky & cel clouds in Day,
 * indigo twilight, glowing moon & twinkling stars in Night) with the 3 anime
 * cel-shaded shrine world GLBs.
 */
export default function CrystalStage({
  onStageMiss,
  enhanced = false,
}: CrystalStageProps) {
  const themeBridge = useSceneThemeBridge();
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const animeSkyMaterial = useMemo(
    () => createAnimeSkyMaterial(themeBridge.initialMix),
    [themeBridge.initialMix],
  );

  const applyThemeMix = useMemo(
    () => (mix: number) => {
      animeSkyMaterial.uniforms.uThemeMix.value = mix;
    },
    [animeSkyMaterial],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeMix);
    return () => {
      unsub();
      animeSkyMaterial.dispose();
    };
  }, [animeSkyMaterial, applyThemeMix, themeBridge]);

  useFrame((state) => {
    animeSkyMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    applyThemeMix(themeBridge.mixRef.current);
  });

  const handleSkyPointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleSkyClick = (event: ThreeEvent<MouseEvent>) => {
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
    <group name="inazuma-shrine-stage">
      <mesh
        name="anime-sky-dome"
        position={[0, 0, 0]}
        renderOrder={-10}
        material={animeSkyMaterial}
        onPointerDown={handleSkyPointerDown}
        onClick={handleSkyClick}>
        <sphereGeometry args={[STAGE_RADII.skyDomeRadius, 48, 32]} />
      </mesh>

      {enhanced ? (
        <StageArchitecture onStageMiss={onStageMiss} />
      ) : (
        <ShrineGroundsFallback />
      )}
    </group>
  );
}
