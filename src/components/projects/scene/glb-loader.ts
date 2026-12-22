import * as THREE from 'three';
import {
  GLTFLoader,
  type GLTF,
} from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObjectTree } from './scene-dispose';

export const STAGE_MODEL_URLS = {
  centerpiece: '/models/projects/stage-centerpiece.glb',
  pedestal: '/models/projects/stage-pedestal.glb',
  archPillar: '/models/projects/stage-arch-pillar.glb',
} as const;

let sharedLoader: GLTFLoader | null = null;
const gltfPromiseCache = new Map<string, Promise<GLTF>>();
const resolvedGltfCache = new Map<string, GLTF>();

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
  }
  return sharedLoader;
}

/**
 * Loads and caches a GLB asset via Three.js GLTFLoader so React 19 `use()`
 * suspends cleanly on first fetch and reuses decoded buffers across instances.
 */
export function loadGlbAsset(url: string): Promise<GLTF> {
  const existing = gltfPromiseCache.get(url);
  if (existing) return existing;

  const promise = new Promise<GLTF>((resolve, reject) => {
    getLoader().load(
      url,
      (gltf) => {
        resolvedGltfCache.set(url, gltf);
        resolve(gltf);
      },
      undefined,
      (error) => {
        reject(
          error instanceof Error
            ? error
            : new Error(`Failed to load GLB asset: ${url}`),
        );
      },
    );
  });

  gltfPromiseCache.set(url, promise);
  return promise;
}

/**
 * Deeply clones a loaded GLTF scene graph while sharing immutable geometries
 * and textures so each mounted instance can own independent material state.
 */
export function cloneGlbScene(source: THREE.Object3D): THREE.Group {
  const clone = source.clone(true);
  const wrapper = new THREE.Group();
  wrapper.name = source.name || 'glb-instance';
  wrapper.add(clone);
  return wrapper;
}

/**
 * Disposes every cached GLB scene tree and clears the module cache during full
 * WebGL context teardown (astro:before-swap / unmount) so future visits reload
 * fresh GPU buffers instead of referencing disposed geometries.
 */
export function clearGlbCache(): void {
  for (const gltf of resolvedGltfCache.values()) {
    disposeObjectTree(gltf.scene);
  }
  resolvedGltfCache.clear();
  gltfPromiseCache.clear();
}
