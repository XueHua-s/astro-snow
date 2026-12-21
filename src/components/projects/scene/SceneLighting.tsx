import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useIsDarkTheme } from '@/hooks/useIsDarkTheme';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

const THEME_LERP_RATE = 8.5;

export default function SceneLighting() {
  const isDark = useIsDarkTheme();
  const themeBridge = useSceneThemeBridge();
  const { gl, scene, camera, invalidate } = useThree();

  const ambientRef = useRef<THREE.AmbientLight | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const keyRef = useRef<THREE.DirectionalLight | null>(null);
  const sakuraFillRef = useRef<THREE.PointLight | null>(null);
  const cyanFillRef = useRef<THREE.PointLight | null>(null);
  const targetMixRef = useRef<number>(isDark ? 1 : 0);

  const colors = useMemo(() => {
    const { light, dark } = SCENE_THEME_PALETTES;
    return {
      lightAmbient: new THREE.Color(light.ambientColor),
      darkAmbient: new THREE.Color(dark.ambientColor),
      lightHemiSky: new THREE.Color(light.hemiSkyColor),
      darkHemiSky: new THREE.Color(dark.hemiSkyColor),
      lightHemiGround: new THREE.Color(light.hemiGroundColor),
      darkHemiGround: new THREE.Color(dark.hemiGroundColor),
      lightKey: new THREE.Color(light.keyLightColor),
      darkKey: new THREE.Color(dark.keyLightColor),
      lightSakura: new THREE.Color(light.sakuraFillColor),
      darkSakura: new THREE.Color(dark.sakuraFillColor),
      lightCyan: new THREE.Color(light.cyanFillColor),
      darkCyan: new THREE.Color(dark.cyanFillColor),
      lightFog: new THREE.Color(light.fogColor),
      darkFog: new THREE.Color(dark.fogColor),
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

      if (ambientRef.current) {
        ambientRef.current.color
          .copy(colors.lightAmbient)
          .lerp(colors.darkAmbient, mix);
        ambientRef.current.intensity = THREE.MathUtils.lerp(
          light.ambientIntensity,
          dark.ambientIntensity,
          mix,
        );
      }

      if (hemiRef.current) {
        hemiRef.current.color
          .copy(colors.lightHemiSky)
          .lerp(colors.darkHemiSky, mix);
        hemiRef.current.groundColor
          .copy(colors.lightHemiGround)
          .lerp(colors.darkHemiGround, mix);
        hemiRef.current.intensity = THREE.MathUtils.lerp(
          light.hemiIntensity,
          dark.hemiIntensity,
          mix,
        );
      }

      if (keyRef.current) {
        keyRef.current.color.copy(colors.lightKey).lerp(colors.darkKey, mix);
        keyRef.current.intensity = THREE.MathUtils.lerp(
          light.keyLightIntensity,
          dark.keyLightIntensity,
          mix,
        );
      }

      if (sakuraFillRef.current) {
        sakuraFillRef.current.color
          .copy(colors.lightSakura)
          .lerp(colors.darkSakura, mix);
        sakuraFillRef.current.intensity = THREE.MathUtils.lerp(
          light.sakuraFillIntensity,
          dark.sakuraFillIntensity,
          mix,
        );
      }

      if (cyanFillRef.current) {
        cyanFillRef.current.color
          .copy(colors.lightCyan)
          .lerp(colors.darkCyan, mix);
        cyanFillRef.current.intensity = THREE.MathUtils.lerp(
          light.cyanFillIntensity,
          dark.cyanFillIntensity,
          mix,
        );
      }

      fog.color.copy(colors.lightFog).lerp(colors.darkFog, mix);
      fog.near = THREE.MathUtils.lerp(light.fogNear, dark.fogNear, mix);
      fog.far = THREE.MathUtils.lerp(light.fogFar, dark.fogFar, mix);
    },
    [colors, fog],
  );

  useEffect(() => {
    scene.fog = fog;
    applyLightsAndFog(themeBridge.mixRef.current);
    return () => {
      if (scene.fog === fog) {
        scene.fog = null;
      }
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

      // FIXED: During ThemeToggle's startViewTransition reveal, snap 3D uniforms,
      // lights, and fog immediately and render 1 synchronous frame so Chromium's
      // circular clip-path snapshot captures the target palette with zero pop.
      if (document.documentElement.classList.contains('theme-transition')) {
        applyLightsAndFog(nextMix);
        themeBridge.emitSnap(nextMix);
        gl.render(scene, camera);
        invalidate();
      } else {
        invalidate();
      }
    };

    document.addEventListener('site:theme-change', handleThemeChange);
    return () => {
      document.removeEventListener('site:theme-change', handleThemeChange);
    };
  }, [applyLightsAndFog, camera, gl, invalidate, scene, themeBridge]);

  useFrame((_, delta) => {
    const current = themeBridge.mixRef.current;
    const target = targetMixRef.current;
    if (Math.abs(current - target) < 0.001) {
      if (current !== target) {
        themeBridge.mixRef.current = target;
        applyLightsAndFog(target);
      }
      return;
    }

    const alpha = 1 - Math.exp(-Math.min(delta, 0.1) * THEME_LERP_RATE);
    const next = THREE.MathUtils.lerp(current, target, alpha);
    themeBridge.mixRef.current =
      Math.abs(next - target) < 0.002 ? target : next;
    applyLightsAndFog(themeBridge.mixRef.current);
    invalidate();
  });

  return (
    <>
      <ambientLight
        ref={ambientRef}
        color={SCENE_THEME_PALETTES.light.ambientColor}
        intensity={SCENE_THEME_PALETTES.light.ambientIntensity}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[
          SCENE_THEME_PALETTES.light.hemiSkyColor,
          SCENE_THEME_PALETTES.light.hemiGroundColor,
          SCENE_THEME_PALETTES.light.hemiIntensity,
        ]}
      />
      <directionalLight
        ref={keyRef}
        position={[9.5, 15.5, 11.5]}
        color={SCENE_THEME_PALETTES.light.keyLightColor}
        intensity={SCENE_THEME_PALETTES.light.keyLightIntensity}
      />
      <pointLight
        ref={sakuraFillRef}
        position={[-9.5, 6.2, 5.2]}
        color={SCENE_THEME_PALETTES.light.sakuraFillColor}
        intensity={SCENE_THEME_PALETTES.light.sakuraFillIntensity}
        distance={34}
        decay={1.35}
      />
      <pointLight
        ref={cyanFillRef}
        position={[9.5, 5.6, -5.8]}
        color={SCENE_THEME_PALETTES.light.cyanFillColor}
        intensity={SCENE_THEME_PALETTES.light.cyanFillIntensity}
        distance={34}
        decay={1.35}
      />
    </>
  );
}
