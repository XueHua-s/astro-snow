import { memo, useCallback, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';
import { createIdempotentDisposer } from './scene-dispose';

/**
 * Generates a lightweight procedural studio IBL environment map via
 * PMREMGenerator + RoomEnvironment (zero external .hdr files), reacts cleanly
 * to unified SceneThemeBridge updates, and retains single ownership of
 * `envTarget` disposal across both React unmount and ClientRouter swap.
 */
const SceneEnvironment = memo(function SceneEnvironment() {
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
    // fromScene() finishes; envTarget remains owned by this single disposer.
    pmrem.dispose();

    scene.environment = envTarget.texture;
    applyEnvironmentTheme(themeBridge.mixRef.current);
    invalidate();

    const disposeEnv = createIdempotentDisposer(() => {
      if (scene.environment === envTarget.texture) {
        scene.environment = null;
      }
      envTarget.dispose();
    });

    const unsubTheme = themeBridge.subscribe(applyEnvironmentTheme);
    const unsubCleanup = themeBridge.registerCleanup(disposeEnv);

    return () => {
      unsubTheme();
      unsubCleanup();
      disposeEnv();
    };
  }, [applyEnvironmentTheme, gl, invalidate, scene, themeBridge]);

  return null;
});

export default SceneEnvironment;
