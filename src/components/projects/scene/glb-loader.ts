import * as THREE from 'three';
import {
  GLTFLoader,
  type GLTF,
} from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObjectTree } from './scene-dispose';

export const STAGE_MODEL_URLS = {
  pedestal: '/models/projects/stage-pedestal.glb',
  shrineGrounds: '/models/projects/shrine-grounds.glb',
  shrineArchitecture: '/models/projects/shrine-architecture.glb',
  shrineSakuraGrove: '/models/projects/shrine-sakura-grove.glb',
} as const;

let sharedLoader: GLTFLoader | null = null;
let cacheEpoch = 0;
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

  const epoch = cacheEpoch;
  let settledWithError = false;
  let trackedPromise: Promise<GLTF> | null = null;
  const promise = new Promise<GLTF>((resolve, reject) => {
    getLoader().load(
      url,
      (gltf) => {
        // FIXED: Discard in-flight GLB loads from a stale epoch after
        // clearGlbCache() so orphaned scenes are disposed and never re-cached.
        if (epoch !== cacheEpoch) {
          disposeObjectTree(gltf.scene);
          resolve(gltf);
          return;
        }
        resolvedGltfCache.set(url, gltf);
        resolve(gltf);
      },
      undefined,
      (error) => {
        settledWithError = true;
        // FIXED: Evict rejected promises so transient network failures can retry.
        if (trackedPromise && gltfPromiseCache.get(url) === trackedPromise) {
          gltfPromiseCache.delete(url);
        }
        reject(
          error instanceof Error
            ? error
            : new Error(`Failed to load GLB asset: ${url}`),
        );
      },
    );
  });
  trackedPromise = promise;

  if (!settledWithError && epoch === cacheEpoch) {
    gltfPromiseCache.set(url, promise);
  }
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
  cacheEpoch += 1;
  for (const gltf of resolvedGltfCache.values()) {
    disposeObjectTree(gltf.scene);
  }
  resolvedGltfCache.clear();
  gltfPromiseCache.clear();
}
