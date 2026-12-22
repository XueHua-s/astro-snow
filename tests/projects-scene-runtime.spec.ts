import * as THREE from 'three';
import {
  GLTFLoader,
  type GLTF,
} from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAnimeToonGradientMap } from '@/components/projects/scene/anime-toon-materials';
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

    clearGlbCache();

    const stale = createMockGltf();
    callbacks[0](stale.gltf);
    await firstPromise;

    expect(stale.geoDispose).toHaveBeenCalledTimes(1);
    expect(stale.matDispose).toHaveBeenCalledTimes(1);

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

describe('Inazuma Shrine anime cel-shading materials & Japanese pedestal restyling', () => {
  it('maps all 15 MAT_ANIME_* slots to MeshToonMaterial with cool shadow ramps, foliage map/VC, and night festival glow', () => {
    expect(STAGE_MODEL_URLS.shrineGrounds).toBe(
      '/models/projects/shrine-grounds.glb',
    );
    expect(STAGE_MODEL_URLS.shrineArchitecture).toBe(
      '/models/projects/shrine-architecture.glb',
    );
    expect(STAGE_MODEL_URLS.shrineSakuraGrove).toBe(
      '/models/projects/shrine-sakura-grove.glb',
    );

    const allAnimeSlots = [
      'MAT_ANIME_GRASS',
      'MAT_ANIME_MOSS',
      'MAT_ANIME_FLAGSTONE',
      'MAT_ANIME_GRANITE',
      'MAT_ANIME_WATER',
      'MAT_ANIME_VERMILION',
      'MAT_ANIME_DARK_WOOD',
      'MAT_ANIME_ROOF_SLATE',
      'MAT_ANIME_GOLD',
      'MAT_ANIME_SHIMENAWA',
      'MAT_ANIME_SHIDE',
      'MAT_ANIME_SHOJI_GLOW',
      'MAT_ANIME_LANTERN_GLOW',
      'MAT_ANIME_SAKURA_BARK',
      'MAT_ANIME_SAKURA_FOLIAGE',
    ] as const;

    const sakuraTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const plainGeo = new THREE.BoxGeometry(1, 1, 1);
    const vcGeo = new THREE.BoxGeometry(1, 1, 1);
    const colorCount = vcGeo.attributes.position.count;
    vcGeo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(colorCount * 3).fill(1), 3),
    );

    const root = new THREE.Group();
    for (const slot of allAnimeSlots) {
      const hasVC =
        slot === 'MAT_ANIME_GRASS' || slot === 'MAT_ANIME_SAKURA_FOLIAGE';
      const mat = new THREE.MeshStandardMaterial({
        name: slot,
        color: '#cccccc',
        map: slot === 'MAT_ANIME_SAKURA_FOLIAGE' ? sakuraTex : null,
      });
      root.add(new THREE.Mesh(hasVC ? vcGeo : plainGeo, mat));
    }

    const bindings = upgradeGlbMaterials(root, {
      initialMix: 0,
      worldPalette: true,
    });

    expect(bindings.animeSlots).toHaveLength(allAnimeSlots.length);
    expect(bindings.allCloned).toHaveLength(allAnimeSlots.length);

    const bySlot = new Map(bindings.animeSlots.map((b) => [b.slot, b]));
    const foliage = bySlot.get('MAT_ANIME_SAKURA_FOLIAGE')!;
    const shoji = bySlot.get('MAT_ANIME_SHOJI_GLOW')!;
    const lantern = bySlot.get('MAT_ANIME_LANTERN_GLOW')!;
    const water = bySlot.get('MAT_ANIME_WATER')!;
    const flagstone = bySlot.get('MAT_ANIME_FLAGSTONE')!;
    const grass = bySlot.get('MAT_ANIME_GRASS')!;

    for (const item of bindings.animeSlots) {
      expect(item.material).toBeInstanceOf(THREE.MeshToonMaterial);
      expect(item.material.gradientMap).toBeInstanceOf(THREE.DataTexture);
    }

    // Sakura foliage preserves embedded blossom sprite, cutout alphaTest, DoubleSide & COLOR_0
    expect(foliage.material.map).toBe(sakuraTex);
    expect(foliage.material.alphaTest).toBeCloseTo(0.35);
    expect(foliage.material.side).toBe(THREE.DoubleSide);
    expect(foliage.material.vertexColors).toBe(true);
    expect(grass.material.vertexColors).toBe(true);
    expect(flagstone.material.vertexColors).toBe(false);

    // Day shadows shift cool lavender-blue (blue > red), never muddy grey
    expect(flagstone.uniforms.uAnimeShadowTint.value.b).toBeGreaterThan(
      flagstone.uniforms.uAnimeShadowTint.value.r,
    );
    expect(water.material.transparent).toBe(true);
    expect(water.material.depthWrite).toBe(false);

    const dayShojiGlow = shoji.material.emissiveIntensity;
    const dayLanternGlow = lantern.material.emissiveIntensity;

    // Dark Mode ramps shoji & lanterns into warm festival glow and advances time uniform
    syncGlbMaterialBindings(bindings, 1, 0, 0, 1, 3.25);
    expect(shoji.material.emissiveIntensity).toBeGreaterThan(dayShojiGlow * 3);
    expect(lantern.material.emissiveIntensity).toBeGreaterThan(
      dayLanternGlow * 3,
    );
    expect(foliage.uniforms.uAnimeTime.value).toBeCloseTo(3.25);
    expect(foliage.uniforms.uAnimeThemeMix.value).toBe(1);

    // Shared toon gradient texture auto-recreates cleanly after full scene disposal
    const firstGrad = getAnimeToonGradientMap();
    firstGrad.dispose();
    const freshGrad = getAnimeToonGradientMap();
    expect(freshGrad).not.toBe(firstGrad);

    disposeGlbMaterialBindings(bindings);
    freshGrad.dispose();
    sakuraTex.dispose();
    plainGeo.dispose();
    vcGeo.dispose();
  });

  it('restyles stage-pedestal.glb into weathered Japanese granite/cedar/brass/lacquer and isolates VC cache keys', () => {
    const plainGeo = new THREE.BoxGeometry(1, 1, 1);
    const vcGeo = new THREE.BoxGeometry(1, 1, 1);
    vcGeo.setAttribute(
      'color',
      new THREE.BufferAttribute(
        new Float32Array(vcGeo.attributes.position.count * 3).fill(1),
        3,
      ),
    );

    const pedestalRoot = new THREE.Group();
    for (const slot of [
      'MAT_STAGE_PORCELAIN',
      'MAT_STAGE_TRIM_SILVER',
      'MAT_STAGE_TRIM_GOLD',
      'MAT_CRYSTAL_ACCENT',
      'MAT_EMISSIVE_TRIM',
    ]) {
      pedestalRoot.add(
        new THREE.Mesh(
          plainGeo,
          new THREE.MeshStandardMaterial({ name: slot }),
        ),
      );
    }

    const pedBindings = upgradeGlbMaterials(pedestalRoot, {
      accentColor: '#ed6ea0',
      initialMix: 0,
      overrideEmissiveWithAccent: true,
      pedestalStyle: true,
    });
    expect(pedBindings.animeSlots.map((b) => b.slot)).toEqual([
      'PEDESTAL_GRANITE',
      'PEDESTAL_CEDAR',
      'PEDESTAL_BRASS',
      'PEDESTAL_LACQUER',
    ]);
    expect(pedBindings.emissives).toHaveLength(1);
    expect(pedBindings.emissives[0].intensityScale).toBeLessThan(0.7);

    // Sharing one raw MAT_ANIME_GRANITE across VC & non-VC meshes must split vertexColors cleanly
    const sharedMat = new THREE.MeshStandardMaterial({
      name: 'MAT_ANIME_GRANITE',
    });
    const splitRoot = new THREE.Group();
    const meshNoVc = new THREE.Mesh(plainGeo, sharedMat);
    const meshWithVc = new THREE.Mesh(vcGeo, sharedMat);
    splitRoot.add(meshNoVc, meshWithVc);

    const splitBindings = upgradeGlbMaterials(splitRoot, {
      initialMix: 0,
      worldPalette: true,
    });
    const matNoVc = meshNoVc.material as unknown as THREE.MeshToonMaterial;
    const matWithVc = meshWithVc.material as unknown as THREE.MeshToonMaterial;
    expect(matNoVc).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(matWithVc).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(matNoVc.vertexColors).toBe(false);
    expect(matWithVc.vertexColors).toBe(true);
    expect(matNoVc).not.toBe(matWithVc);

    disposeGlbMaterialBindings(pedBindings);
    disposeGlbMaterialBindings(splitBindings);
    plainGeo.dispose();
    vcGeo.dispose();
  });

  it('preserves embedded source.map on MAT_ICON_ARTWORK with dual-theme self-illumination and clean texture teardown', () => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const artworkTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const genericTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const artworkTexDispose = vi.spyOn(artworkTex, 'dispose');
    const genericTexDispose = vi.spyOn(genericTex, 'dispose');

    const root = new THREE.Group();
    const artMesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        name: 'MAT_ICON_ARTWORK',
        color: '#cccccc',
        map: artworkTex,
      }),
    );
    const texturedMesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        name: 'MAT_CUSTOM_BADGE',
        color: '#8899aa',
        map: genericTex,
      }),
    );
    root.add(artMesh, texturedMesh);

    const bindings = upgradeGlbMaterials(root, {
      accentColor: '#e9536a',
      initialMix: 0,
    });

    expect(bindings.artworks).toHaveLength(2);
    const [artMat, genericMat] = bindings.artworks;
    expect(artMat.map).toBe(artworkTex);
    expect(artMat.emissiveMap).toBe(artworkTex);
    expect(artMat.color.getHex()).toBe(0xffffff);
    expect(artMat.emissive.getHex()).toBe(0xffffff);
    expect(artMat.clearcoat).toBeCloseTo(0.2);
    expect(artMat.roughness).toBeCloseTo(0.44);
    expect(artMat.metalness).toBeCloseTo(0.04);
    expect(artMat.emissiveIntensity).toBeCloseTo(0.1);
    expect(artMat.envMapIntensity).toBeCloseTo(0.55);

    expect(genericMat.map).toBe(genericTex);
    expect(genericMat.emissiveMap).toBe(genericTex);

    syncGlbMaterialBindings(bindings, 1, 0, 0, 1);
    expect(artMat.emissiveIntensity).toBeCloseTo(0.2);
    expect(artMat.envMapIntensity).toBeCloseTo(0.42);
    expect(genericMat.emissiveIntensity).toBeCloseTo(0.2);

    disposeGlbMaterialBindings(bindings);
    expect(artworkTexDispose).not.toHaveBeenCalled();

    disposeObjectTree(root);
    expect(artworkTexDispose).toHaveBeenCalledTimes(1);
    expect(genericTexDispose).toHaveBeenCalledTimes(1);
  });
});
