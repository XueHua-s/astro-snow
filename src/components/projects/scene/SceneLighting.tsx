import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useIsDarkTheme } from '@/hooks/useIsDarkTheme';
import {
  SCENE_THEME_PALETTES,
  type Vec3Tuple,
} from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

export interface FocusLightTarget {
  readonly position: Vec3Tuple;
  readonly color: string;
}

interface SceneLightingProps {
  focusTarget?: FocusLightTarget | null;
}

const THEME_LERP_RATE = 8.5;
const FOCUS_LERP_RATE = 7.5;

function lerpLight(
  light: THREE.Light | null,
  lightColor: THREE.Color,
  darkColor: THREE.Color,
  lightIntensity: number,
  darkIntensity: number,
  mix: number,
): void {
  if (!light) return;
  light.color.copy(lightColor).lerp(darkColor, mix);
  light.intensity = THREE.MathUtils.lerp(lightIntensity, darkIntensity, mix);
}

export default function SceneLighting({
  focusTarget = null,
}: SceneLightingProps) {
  const isDark = useIsDarkTheme();
  const themeBridge = useSceneThemeBridge();
  const { gl, scene, camera, invalidate } = useThree();

  const ambientRef = useRef<THREE.AmbientLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const keyRef = useRef<THREE.DirectionalLight | null>(null);
  const rimRef = useRef<THREE.DirectionalLight | null>(null);
  const sakuraFillRef = useRef<THREE.PointLight | null>(null);
  const cyanFillRef = useRef<THREE.PointLight | null>(null);
  const focusLightRef = useRef<THREE.PointLight | null>(null);

  const targetMixRef = useRef<number>(isDark ? 1 : 0);
  const focusGoalPos = useMemo(() => new THREE.Vector3(0, 2.2, 2.5), []);
  const focusGoalColor = useMemo(() => new THREE.Color('#ffafd9'), []);

  const c = useMemo(() => {
    const { light, dark } = SCENE_THEME_PALETTES;
    return {
      lAmb: new THREE.Color(light.ambientColor),
      dAmb: new THREE.Color(dark.ambientColor),
      lSky: new THREE.Color(light.hemiSkyColor),
      dSky: new THREE.Color(dark.hemiSkyColor),
      lGnd: new THREE.Color(light.hemiGroundColor),
      dGnd: new THREE.Color(dark.hemiGroundColor),
      lKey: new THREE.Color(light.keyLightColor),
      dKey: new THREE.Color(dark.keyLightColor),
      lRim: new THREE.Color(light.rimLightColor),
      dRim: new THREE.Color(dark.rimLightColor),
      lSak: new THREE.Color(light.sakuraFillColor),
      dSak: new THREE.Color(dark.sakuraFillColor),
      lCyn: new THREE.Color(light.cyanFillColor),
      dCyn: new THREE.Color(dark.cyanFillColor),
      lFog: new THREE.Color(light.fogColor),
      dFog: new THREE.Color(dark.fogColor),
    };
  }, []);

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
      const { light, dark } = SCENE_THEME_PALETTES;
      lerpLight(
        ambientRef.current,
        c.lAmb,
        c.dAmb,
        light.ambientIntensity,
        dark.ambientIntensity,
        mix,
      );
      if (hemiRef.current) {
        hemiRef.current.color.copy(c.lSky).lerp(c.dSky, mix);
        hemiRef.current.groundColor.copy(c.lGnd).lerp(c.dGnd, mix);
        hemiRef.current.intensity = THREE.MathUtils.lerp(
          light.hemiIntensity,
          dark.hemiIntensity,
          mix,
        );
      }
      lerpLight(
        keyRef.current,
        c.lKey,
        c.dKey,
        light.keyLightIntensity,
        dark.keyLightIntensity,
        mix,
      );
      lerpLight(
        rimRef.current,
        c.lRim,
        c.dRim,
        light.rimLightIntensity,
        dark.rimLightIntensity,
        mix,
      );
      lerpLight(
        sakuraFillRef.current,
        c.lSak,
        c.dSak,
        light.sakuraFillIntensity,
        dark.sakuraFillIntensity,
        mix,
      );
      lerpLight(
        cyanFillRef.current,
        c.lCyn,
        c.dCyn,
        light.cyanFillIntensity,
        dark.cyanFillIntensity,
        mix,
      );
      fog.color.copy(c.lFog).lerp(c.dFog, mix);
      fog.near = THREE.MathUtils.lerp(light.fogNear, dark.fogNear, mix);
      fog.far = THREE.MathUtils.lerp(light.fogFar, dark.fogFar, mix);
    },
    [c, fog],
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
      // View Transition clip-path snapshots.
      if (document.documentElement.classList.contains('theme-transition')) {
        applyLightsAndFog(nextMix);
        themeBridge.emitSnap(nextMix);
        gl.render(scene, camera);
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
      themeBridge.mixRef.current =
        Math.abs(next - target) < 0.002 ? target : next;
      applyLightsAndFog(themeBridge.mixRef.current);
      invalidate();
    } else if (current !== target) {
      themeBridge.mixRef.current = target;
      applyLightsAndFog(target);
    }

    const focusLight = focusLightRef.current;
    if (!focusLight) return;
    const smooth = 1 - Math.exp(-dt * FOCUS_LERP_RATE);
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
        position={[8.5, 14.0, 10.5]}
        color={light.keyLightColor}
        intensity={light.keyLightIntensity}
      />
      <directionalLight
        ref={rimRef}
        position={[-7.5, 9.5, -11.0]}
        color={light.rimLightColor}
        intensity={light.rimLightIntensity}
      />
      <pointLight
        ref={sakuraFillRef}
        position={[-9.5, 6.2, 5.2]}
        color={light.sakuraFillColor}
        intensity={light.sakuraFillIntensity}
        distance={34}
        decay={1.35}
      />
      <pointLight
        ref={cyanFillRef}
        position={[9.5, 5.6, -5.8]}
        color={light.cyanFillColor}
        intensity={light.cyanFillIntensity}
        distance={34}
        decay={1.35}
      />
      <pointLight
        ref={focusLightRef}
        position={[0, 2.2, 2.5]}
        color="#ffafd9"
        intensity={0}
        distance={6.5}
        decay={2}
      />
    </>
  );
}
