import * as THREE from 'three';
import {
  GLTFLoader,
  type GLTF,
} from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGlbCache,
  loadGlbAsset,
  STAGE_MODEL_URLS,
} from '@/components/projects/scene/glb-loader';
import {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  upgradeGlbMaterials,
} from '@/components/projects/scene/glb-materials';
import { WORLD_SLOT_PROFILES } from '@/components/projects/scene/world-materials';
import {
  clampPinX,
  hitsTopLeftSafeZone,
  layoutProjectedPins,
  PIN_LAYOUT,
} from '@/components/projects/scene/pin-layout';
import {
  createIdempotentDisposer,
  disposeObjectTree,
} from '@/components/projects/scene/scene-dispose';

afterEach(() => {
  clearGlbCache();
  vi.restoreAllMocks();
});

function createMockGltf() {
  const scene = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  const geoDispose = vi.spyOn(geometry, 'dispose');
  const matDispose = vi.spyOn(material, 'dispose');
  const gltf = { scene } as unknown as GLTF;
  return { gltf, geoDispose, matDispose };
}

describe('glb-loader epoch race protection & failed promise eviction', () => {
  it('disposes stale in-flight GLTF scenes when clearGlbCache() runs before load completes', async () => {
    const callbacks: Array<(gltf: GLTF) => void> = [];
    const loadSpy = vi
      .spyOn(GLTFLoader.prototype, 'load')
      .mockImplementation((_url, onLoad) => {
        callbacks.push(onLoad);
      });

    const firstPromise = loadGlbAsset('/models/projects/icon-svg2lottie.glb');
    expect(loadSpy).toHaveBeenCalledTimes(1);

    // Simulate leaving /blog/projects while the GLB is still downloading
    clearGlbCache();

    const stale = createMockGltf();
    callbacks[0](stale.gltf);
    await firstPromise;

    // Stale GLTF must be disposed immediately and NOT cached
    expect(stale.geoDispose).toHaveBeenCalledTimes(1);
    expect(stale.matDispose).toHaveBeenCalledTimes(1);

    // Re-entering /blog/projects must initiate a fresh fetch instead of reusing stale GLTF
    const secondPromise = loadGlbAsset('/models/projects/icon-svg2lottie.glb');
    expect(loadSpy).toHaveBeenCalledTimes(2);

    const fresh = createMockGltf();
    callbacks[1](fresh.gltf);
    const resolved = await secondPromise;
    expect(resolved).toBe(fresh.gltf);
    expect(fresh.geoDispose).not.toHaveBeenCalled();
  });

  it('evicts rejected load promises so transient failures can be retried', async () => {
    let attempt = 0;
    const loadSpy = vi
      .spyOn(GLTFLoader.prototype, 'load')
      .mockImplementation((_url, onLoad, _onProgress, onError) => {
        attempt += 1;
        if (attempt === 1) {
          setTimeout(() => onError?.(new Error('Network glitch')), 0);
        } else {
          setTimeout(() => onLoad(createMockGltf().gltf), 0);
        }
      });

    await expect(
      loadGlbAsset('/models/projects/stage-pedestal.glb'),
    ).rejects.toThrow('Network glitch');

    const retried = await loadGlbAsset('/models/projects/stage-pedestal.glb');
    expect(retried.scene).toBeInstanceOf(THREE.Group);
    expect(loadSpy).toHaveBeenCalledTimes(2);
  });
});

describe('scene-dispose InstancedMesh & idempotent teardown', () => {
  it('calls InstancedMesh.dispose() alongside geometry, material, and shader textures', () => {
    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    const shaderMat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: texture } },
    });
    const instanced = new THREE.InstancedMesh(geometry, shaderMat, 8);
    root.add(instanced);

    const instancedDispose = vi.spyOn(instanced, 'dispose');
    const geoDispose = vi.spyOn(geometry, 'dispose');
    const matDispose = vi.spyOn(shaderMat, 'dispose');
    const texDispose = vi.spyOn(texture, 'dispose');

    disposeObjectTree(root);

    expect(instancedDispose).toHaveBeenCalledTimes(1);
    expect(geoDispose).toHaveBeenCalledTimes(1);
    expect(matDispose).toHaveBeenCalledTimes(1);
    expect(texDispose).toHaveBeenCalledTimes(1);
  });

  it('runs createIdempotentDisposer callback at most once', () => {
    const fn = vi.fn();
    const dispose = createIdempotentDisposer(fn);
    dispose();
    dispose();
    dispose();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('pin-layout safe zone, top-edge non-stacking, and horizontal clamping', () => {
  it('clamps horizontal coordinates by halfWidth + 8px so edges are never clipped', () => {
    expect(clampPinX(10, 70, 1200)).toBe(78);
    expect(clampPinX(1190, 70, 1200)).toBe(1122);
    expect(clampPinX(600, 70, 1200)).toBe(600);
    // Narrow viewport centers safely without inverting bounds
    expect(clampPinX(10, 70, 120)).toBe(60);

    const laidOut = layoutProjectedPins(
      [
        { id: 'left', x: 5, y: 240, distance: 10, halfWidth: 72 },
        { id: 'right', x: 1195, y: 240, distance: 11, halfWidth: 64 },
      ],
      { width: 1200, height: 640 },
    );
    const left = laidOut.find((p) => p.id === 'left')!;
    const right = laidOut.find((p) => p.id === 'right')!;
    expect(left.x - left.halfWidth).toBeGreaterThanOrEqual(
      PIN_LAYOUT.edgePadding,
    );
    expect(right.x + right.halfWidth).toBeLessThanOrEqual(
      1200 - PIN_LAYOUT.edgePadding,
    );
  });

  it('pushes pins outside the expanded 430x98 top-left safe zone accounting for half-width', () => {
    // Anchor at x=470 is > 430, but left edge (470 - 70 = 400) intrudes on StageOverlayControls
    expect(hitsTopLeftSafeZone(470, 70, 70)).toBe(true);
    expect(hitsTopLeftSafeZone(510, 70, 70)).toBe(false);

    const laidOut = layoutProjectedPins(
      [
        { id: 'inside-1', x: 180, y: 42, distance: 10, halfWidth: 68 },
        { id: 'inside-2', x: 205, y: 58, distance: 11, halfWidth: 68 },
        { id: 'edge-intrude', x: 465, y: 65, distance: 12, halfWidth: 70 },
      ],
      { width: 1200, height: 640 },
    );

    for (const pin of laidOut) {
      expect(hitsTopLeftSafeZone(pin.x, pin.y, pin.halfWidth)).toBe(false);
      expect(pin.y - PIN_LAYOUT.pinHeight).toBeGreaterThanOrEqual(
        PIN_LAYOUT.topLeftSafeY,
      );
    }

    // Multiple pins in the safe zone must settle downward without stacking/oscillating
    const inside1 = laidOut.find((p) => p.id === 'inside-1')!;
    const inside2 = laidOut.find((p) => p.id === 'inside-2')!;
    expect(Math.abs(inside2.y - inside1.y)).toBeGreaterThanOrEqual(
      PIN_LAYOUT.collisionY,
    );
  });

  it('falls back downward when top-edge collisions reach PIN_MIN_Y instead of stacking at y=30', () => {
    const laidOut = layoutProjectedPins(
      [
        { id: 'p1', x: 640, y: 32, distance: 10, halfWidth: 68 },
        { id: 'p2', x: 645, y: 34, distance: 11, halfWidth: 68 },
        { id: 'p3', x: 635, y: 36, distance: 12, halfWidth: 68 },
      ],
      { width: 1200, height: 640 },
    );

    const ys = laidOut.map((pin) => pin.y).sort((a, b) => a - b);
    expect(ys[0]).toBeGreaterThanOrEqual(PIN_LAYOUT.minY);
    expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(PIN_LAYOUT.collisionY);
    expect(ys[2] - ys[1]).toBeGreaterThanOrEqual(PIN_LAYOUT.collisionY);
  });
});

describe('sanctuary world GLB materials & dual-theme slot calibration', () => {
  it('maps all 13 world-island + world-flora MAT_* slots and syncs Light/Dark mood cleanly', () => {
    expect(STAGE_MODEL_URLS.worldIsland).toBe(
      '/models/projects/world-island.glb',
    );
    expect(STAGE_MODEL_URLS.worldFlora).toBe(
      '/models/projects/world-flora.glb',
    );

    const allWorldSlots = [
      'MAT_COURTYARD_PORCELAIN',
      'MAT_ISLAND_STONE',
      'MAT_ISLAND_CLIFF',
      'MAT_TREE_BARK',
      'MAT_WATER_MIRROR',
      'MAT_CRYSTAL_VEIN',
      'MAT_LANTERN_GLOW',
      'MAT_EMISSIVE_TRIM',
      'MAT_SAKURA_BLOSSOM_LIGHT',
      'MAT_SAKURA_BLOSSOM_MID',
      'MAT_SAKURA_BLOSSOM_DEEP',
      'MAT_STAGE_TRIM_SILVER',
      'MAT_STAGE_TRIM_GOLD',
    ] as const;

    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    for (const slot of allWorldSlots) {
      const mat = new THREE.MeshStandardMaterial({
        name: slot,
        color: '#cccccc',
        metalness: slot.includes('TRIM_') ? 0.88 : 0.05,
        roughness: 0.4,
      });
      root.add(new THREE.Mesh(geometry, mat));
    }

    const bindings = upgradeGlbMaterials(root, {
      initialMix: 0,
      worldPalette: true,
    });

    // 12 specialized dual-theme world slots (including champagne gold) + 1 brushed silver = 13 total
    expect(bindings.worldSlots).toHaveLength(
      Object.keys(WORLD_SLOT_PROFILES).length,
    );
    expect(bindings.metals).toHaveLength(1);
    expect(bindings.allCloned).toHaveLength(allWorldSlots.length);

    const bySlot = new Map(bindings.worldSlots.map((b) => [b.slot, b]));
    const porcelain = bySlot.get('MAT_COURTYARD_PORCELAIN')!.material;
    const stone = bySlot.get('MAT_ISLAND_STONE')!.material;
    const cliff = bySlot.get('MAT_ISLAND_CLIFF')!.material;
    const gold = bySlot.get('MAT_STAGE_TRIM_GOLD')!.material;
    const lantern = bySlot.get('MAT_LANTERN_GLOW')!.material;
    const sakuraLight = bySlot.get('MAT_SAKURA_BLOSSOM_LIGHT')!.material;
    const water = bySlot.get('MAT_WATER_MIRROR')!.material;

    // Light Mode: crisp 3-step luminance separation & gentle lantern glow
    expect(porcelain.color.getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(
      stone.color.getHSL({ h: 0, s: 0, l: 0 }).l,
    );
    expect(stone.color.getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(
      cliff.color.getHSL({ h: 0, s: 0, l: 0 }).l,
    );
    const dayLanternGlow = lantern.emissiveIntensity;
    const daySakuraGlow = sakuraLight.emissiveIntensity;
    const dayGoldGlow = gold.emissiveIntensity;
    expect(water.transparent).toBe(true);
    expect(gold).toBeInstanceOf(THREE.MeshPhysicalMaterial);

    // Dark Mode: radiant lantern glow, gleaming champagne gold, moonlit sakura
    syncGlbMaterialBindings(bindings, 1, 0, 0, 1);
    expect(lantern.emissiveIntensity).toBeGreaterThan(dayLanternGlow * 2);
    expect(gold.emissiveIntensity).toBeGreaterThan(dayGoldGlow * 2);
    expect(sakuraLight.emissiveIntensity).toBeGreaterThan(daySakuraGlow);
    expect(porcelain).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(cliff).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(cliff).not.toBeInstanceOf(THREE.MeshPhysicalMaterial);

    // Non-world GLB (pedestal/icon) keeps accent-driven MAT_EMISSIVE_TRIM
    const iconRoot = new THREE.Group();
    iconRoot.add(
      new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ name: 'MAT_EMISSIVE_TRIM' }),
      ),
    );
    const iconBindings = upgradeGlbMaterials(iconRoot, {
      accentColor: '#38bdf8',
      initialMix: 0,
      overrideEmissiveWithAccent: true,
    });
    expect(iconBindings.worldSlots).toHaveLength(0);
    expect(iconBindings.emissives).toHaveLength(1);

    disposeGlbMaterialBindings(bindings);
    disposeGlbMaterialBindings(iconBindings);
    geometry.dispose();
  });
});
