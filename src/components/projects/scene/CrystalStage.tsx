import { memo, useCallback, useEffect, useMemo } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { createAnimeSkyMaterial } from './anime-sky-shader';
import { useSceneThemeBridge } from './scene-context';
import { CLICK_DRAG_THRESHOLD_PX, STAGE_RADII } from './stage-constants';
import StageArchitecture from './StageArchitecture';

interface CrystalStageProps {
  onStageMiss?: () => void;
}

/**
 * Grounded Genshin Impact Inazuma Sakura Forest & Mountaintop Shrine stage
 * pairing a seamless 3D Makoto Shinkai painted anime sky dome with the 3 anime
 * cel-shaded shrine world GLBs.
 */
const CrystalStage = memo(function CrystalStage({
  onStageMiss,
}: CrystalStageProps) {
  const themeBridge = useSceneThemeBridge();

  const animeSkyMaterial = useMemo(
    () => createAnimeSkyMaterial(themeBridge.initialMix),
    [themeBridge.initialMix],
  );

  const applyThemeMix = useCallback(
    (mix: number) => {
      animeSkyMaterial.uniforms.uThemeMix.value = mix;
    },
    [animeSkyMaterial],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribe(applyThemeMix);
    return () => {
      unsub();
      animeSkyMaterial.dispose();
    };
  }, [animeSkyMaterial, applyThemeMix, themeBridge]);

  useFrame((state) => {
    animeSkyMaterial.uniforms.uTime.value = state.clock.elapsedTime;
  });

  const handleStageClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      if (!onStageMiss || event.delta > CLICK_DRAG_THRESHOLD_PX) return;
      onStageMiss();
    },
    [onStageMiss],
  );

  return (
    <group name="inazuma-shrine-stage" onClick={handleStageClick}>
      <mesh
        name="anime-sky-dome"
        position={[0, 0, 0]}
        renderOrder={-10}
        castShadow={false}
        receiveShadow={false}
        material={animeSkyMaterial}>
        <sphereGeometry args={[STAGE_RADII.skyDomeRadius, 64, 48]} />
      </mesh>

      <StageArchitecture />
    </group>
  );
});

export default CrystalStage;
