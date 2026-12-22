import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useIsDarkTheme } from '@/hooks/useIsDarkTheme';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';
import {
  createRigColorPairs,
  SANCTUARY_POINT_LIGHTS,
  syncSceneLightingRig,
} from './scene-lighting-rig';
import type { Vec3Tuple } from './stage-constants';

export interface FocusLightTarget {
  readonly position: Vec3Tuple;
  readonly color: string;
}

const THEME_LERP_RATE = 8.5;
const FOCUS_LERP_RATE = 7.5;

/** Isolated hover/selection accent spotlight so main SceneLighting stays memoized. */
export const FocusLight = memo(function FocusLight({
  focusTarget = null,
}: {
  focusTarget?: FocusLightTarget | null;
}) {
  const themeBridge = useSceneThemeBridge();
  const { invalidate } = useThree();
  const focusLightRef = useRef<THREE.PointLight | null>(null);
  const focusGoalPos = useMemo(() => new THREE.Vector3(0, 2.2, 2.5), []);
  const focusGoalColor = useMemo(() => new THREE.Color('#ffafd9'), []);

  useEffect(() => {
    if (focusTarget) {
      focusGoalPos.set(
        focusTarget.position[0],
        focusTarget.position[1] + 1.5,
        focusTarget.position[2] + 1.3,
      );
      focusGoalColor.set(focusTarget.color || '#ffafd9');
    }
    invalidate();
  }, [focusGoalColor, focusGoalPos, focusTarget, invalidate]);

  useFrame((_, delta) => {
    const focusLight = focusLightRef.current;
    if (!focusLight) return;
    const smooth = 1 - Math.exp(-Math.min(delta, 0.1) * FOCUS_LERP_RATE);
    const mix = themeBridge.mixRef.current;
    const targetIntensity = focusTarget
      ? THREE.MathUtils.lerp(
          SCENE_THEME_PALETTES.light.focusLightIntensity,
          SCENE_THEME_PALETTES.dark.focusLightIntensity,
          mix,
        )
      : 0;

    if (focusTarget) {
      focusLight.position.lerp(focusGoalPos, smooth);
      focusLight.color.lerp(focusGoalColor, smooth);
    }
    focusLight.intensity = THREE.MathUtils.lerp(
      focusLight.intensity,
      targetIntensity,
      smooth,
    );
    if (focusLight.intensity < 0.005 && targetIntensity === 0) {
      focusLight.intensity = 0;
    }
  });

  return (
    <pointLight
      ref={focusLightRef}
      position={[0, 2.2, 2.5]}
      color="#ffafd9"
      intensity={0}
      distance={6.5}
      decay={2}
    />
  );
});

const SceneLighting = memo(function SceneLighting() {
  const isDark = useIsDarkTheme();
  const themeBridge = useSceneThemeBridge();
  const { gl, scene, camera, invalidate } = useThree();

  const ambientRef = useRef<THREE.AmbientLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const keyRef = useRef<THREE.DirectionalLight | null>(null);
  const rimRef = useRef<THREE.DirectionalLight | null>(null);
  const pointRefs = useRef<(THREE.PointLight | null)[]>([]);
  const pointRefSetters = useMemo(
    () =>
      SANCTUARY_POINT_LIGHTS.map(
        (_, idx) => (node: THREE.PointLight | null) => {
          pointRefs.current[idx] = node;
        },
      ),
    [],
  );

  const targetMixRef = useRef<number>(isDark ? 1 : 0);
  const colorPairs = useMemo(() => createRigColorPairs(), []);

  const fog = useMemo(
    () =>
      new THREE.Fog(
        SCENE_THEME_PALETTES.light.fogColor,
        SCENE_THEME_PALETTES.light.fogNear,
        SCENE_THEME_PALETTES.light.fogFar,
      ),
    [],
  );

  const applyLightsAndFog = useCallback(
    (mix: number) => {
      syncSceneLightingRig(
        {
          ambient: ambientRef.current,
          hemi: hemiRef.current,
          key: keyRef.current,
          rim: rimRef.current,
          points: pointRefs.current,
          fog,
        },
        colorPairs,
        mix,
      );
    },
    [colorPairs, fog],
  );

  useEffect(() => {
    scene.fog = fog;
    applyLightsAndFog(themeBridge.mixRef.current);
    return () => {
      if (scene.fog === fog) scene.fog = null;
    };
  }, [applyLightsAndFog, fog, scene, themeBridge]);

  useEffect(() => {
    targetMixRef.current = isDark ? 1 : 0;
    invalidate();
  }, [invalidate, isDark]);

  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      const nextDark =
        detail === 'dark'
          ? true
          : detail === 'light'
            ? false
            : document.documentElement.classList.contains('dark');
      const nextMix = nextDark ? 1 : 0;
      targetMixRef.current = nextMix;

      // FIXED: Snap lights, IBL exposure, fog, and shaders synchronously for
      // View Transition clip-path snapshots without scheduling extra frames.
      if (document.documentElement.classList.contains('theme-transition')) {
        applyLightsAndFog(nextMix);
        themeBridge.setMix(nextMix);
        gl.render(scene, camera);
        return;
      }
      invalidate();
    };
    document.addEventListener('site:theme-change', handleThemeChange);
    return () =>
      document.removeEventListener('site:theme-change', handleThemeChange);
  }, [applyLightsAndFog, camera, gl, invalidate, scene, themeBridge]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const current = themeBridge.mixRef.current;
    const target = targetMixRef.current;
    if (Math.abs(current - target) >= 0.001) {
      const next = THREE.MathUtils.lerp(
        current,
        target,
        1 - Math.exp(-dt * THEME_LERP_RATE),
      );
      const settled = Math.abs(next - target) < 0.002 ? target : next;
      applyLightsAndFog(settled);
      themeBridge.setMix(settled);
      invalidate();
    } else if (current !== target) {
      applyLightsAndFog(target);
      themeBridge.setMix(target);
    }
  });

  const light = SCENE_THEME_PALETTES.light;
  return (
    <>
      <ambientLight
        ref={ambientRef}
        color={light.ambientColor}
        intensity={light.ambientIntensity}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[light.hemiSkyColor, light.hemiGroundColor, light.hemiIntensity]}
      />
      <directionalLight
        ref={keyRef}
        castShadow
        position={[10.5, 15.0, 12.0]}
        color={light.keyLightColor}
        intensity={light.keyLightIntensity}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-normalBias={0.035}
        shadow-radius={2.6}
        shadow-camera-near={2}
        shadow-camera-far={44}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      <directionalLight
        ref={rimRef}
        position={[-8.0, 10.5, -13.0]}
        color={light.rimLightColor}
        intensity={light.rimLightIntensity}
      />
      {SANCTUARY_POINT_LIGHTS.map((pl, idx) => (
        <pointLight
          key={pl.key}
          ref={pointRefSetters[idx]}
          position={[pl.position[0], pl.position[1], pl.position[2]]}
          color={pl.colors[0]}
          intensity={pl.intensities[0]}
          distance={pl.distance}
          decay={pl.decay}
        />
      ))}
    </>
  );
});

export default SceneLighting;
