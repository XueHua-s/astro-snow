import { use, useEffect, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { cloneGlbScene, loadGlbAsset } from './glb-loader';
import {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  upgradeGlbMaterials,
  type GlbMaterialBindings,
  type UpgradeGlbMaterialsOptions,
} from './glb-materials';
import { useSceneThemeBridge } from './scene-context';

export interface UseGlbSceneInstanceOptions extends Omit<
  UpgradeGlbMaterialsOptions,
  'initialMix'
> {
  normalize?: (group: THREE.Group) => void;
  syncOnThemeChange?: (bindings: GlbMaterialBindings, mix: number) => void;
}

/**
 * Cohesive GLB lifecycle hook: suspends on cached GLTF load, deeply clones the
 * scene graph, runs optional normalization, upgrades materials with smart
 * shadow flags, subscribes to unified theme changes, and disposes cloned
 * materials deterministically on unmount.
 */
export function useGlbSceneInstance(
  url: string,
  options: UseGlbSceneInstanceOptions = {},
): {
  readonly sceneGroup: THREE.Group;
  readonly bindings: GlbMaterialBindings;
} {
  const themeBridge = useSceneThemeBridge();
  const gltf = use(loadGlbAsset(url));
  const {
    accentColor,
    overrideEmissiveWithAccent,
    worldPalette,
    pedestalStyle,
    normalize,
    syncOnThemeChange,
  } = options;

  const syncRef = useRef(syncOnThemeChange);
  useEffect(() => {
    syncRef.current = syncOnThemeChange;
  }, [syncOnThemeChange]);

  const { sceneGroup, bindings } = useMemo(() => {
    const cloned = cloneGlbScene(gltf.scene);
    normalize?.(cloned);
    const nextBindings = upgradeGlbMaterials(cloned, {
      accentColor,
      initialMix: themeBridge.initialMix,
      overrideEmissiveWithAccent,
      worldPalette,
      pedestalStyle,
    });
    return { sceneGroup: cloned, bindings: nextBindings };
  }, [
    accentColor,
    gltf.scene,
    normalize,
    overrideEmissiveWithAccent,
    pedestalStyle,
    themeBridge.initialMix,
    worldPalette,
  ]);

  useEffect(() => {
    const apply = (mix: number) => {
      if (syncRef.current) syncRef.current(bindings, mix);
      else syncGlbMaterialBindings(bindings, mix);
    };
    apply(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribe(apply);
    return () => {
      unsub();
      disposeGlbMaterialBindings(bindings);
    };
  }, [bindings, themeBridge]);

  return { sceneGroup, bindings };
}
