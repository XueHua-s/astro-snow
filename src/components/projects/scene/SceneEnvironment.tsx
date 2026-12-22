import { useCallback, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

/**
 * Generates a lightweight procedural studio IBL environment map via
 * PMREMGenerator + RoomEnvironment (zero external .hdr files) and keeps
 * environmentIntensity + ACES toneMappingExposure synced with Light/Dark mode.
 */
export default function SceneEnvironment() {
  const { gl, scene, invalidate } = useThree();
  const themeBridge = useSceneThemeBridge();

  const applyEnvironmentTheme = useCallback(
    (mix: number) => {
      const { light, dark } = SCENE_THEME_PALETTES;
      scene.environmentIntensity = THREE.MathUtils.lerp(
        light.envIntensity,
        dark.envIntensity,
        mix,
      );
      gl.toneMappingExposure = THREE.MathUtils.lerp(
        light.toneMappingExposure,
        dark.toneMappingExposure,
        mix,
      );
    },
    [gl, scene],
  );

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    // FIXED: Release PMREMGenerator temporary baking targets immediately after
    // fromScene() finishes; envTarget.texture remains valid until cleanup.
    pmrem.dispose();

    scene.environment = envTarget.texture;
    applyEnvironmentTheme(themeBridge.mixRef.current);
    invalidate();

    const unsub = themeBridge.subscribeSnap(applyEnvironmentTheme);

    return () => {
      unsub();
      if (scene.environment === envTarget.texture) {
        scene.environment = null;
      }
      envTarget.dispose();
    };
  }, [applyEnvironmentTheme, gl, invalidate, scene, themeBridge]);

  useFrame(() => {
    applyEnvironmentTheme(themeBridge.mixRef.current);
  });

  return null;
}
