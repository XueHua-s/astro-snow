import * as THREE from 'three';
import {
  ANIME_TOON_PROFILES,
  PEDESTAL_RESTYLE_MAP,
} from './anime-toon-profiles';
import {
  injectAnimeCelShader,
  type AnimeToonUniforms,
} from './anime-toon-shaders';

export type { AnimeToonUniforms } from './anime-toon-shaders';

export interface AnimeSlotBinding {
  readonly slot: string;
  readonly hasMap: boolean;
  readonly material: THREE.MeshToonMaterial;
  readonly uniforms: AnimeToonUniforms;
  readonly lightColor: THREE.Color;
  readonly darkColor: THREE.Color;
  readonly lightShadow: THREE.Color;
  readonly darkShadow: THREE.Color;
  readonly lightHighlight: THREE.Color;
  readonly darkHighlight: THREE.Color;
  readonly lightRim: THREE.Color;
  readonly darkRim: THREE.Color;
  readonly lightEmissive: THREE.Color;
  readonly darkEmissive: THREE.Color;
  readonly rimStrength: readonly [number, number];
  readonly emissiveIntensity: readonly [number, number];
  readonly opacity: readonly [number, number] | null;
}

const TEXTURE_ANISOTROPY = 4;
const GROUND_RECEIVE_ONLY_SLOTS = new Set([
  'MAT_ANIME_GRASS',
  'MAT_ANIME_MOSS',
  'MAT_ANIME_FLAGSTONE',
  'MAT_ANIME_WATER',
]);
const NO_SHADOW_SLOTS = new Set([
  'MAT_ANIME_SHOJI_GLOW',
  'MAT_ANIME_LANTERN_GLOW',
]);

let cachedGradientMap: THREE.DataTexture | null = null;

function tuneAnisotropy(tex: THREE.Texture | null | undefined): void {
  if (!tex) return;
  tex.anisotropy = Math.max(tex.anisotropy || 1, TEXTURE_ANISOTROPY);
}

/**
 * Shared 4-texel NearestFilter toon ramp texture with auto-reset on disposal
 * so scene teardown & ClientRouter remount never reference a disposed texture.
 */
export function getAnimeToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const ramp = new Uint8Array([
    98, 98, 98, 255, 168, 168, 168, 255, 224, 224, 224, 255, 255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(ramp, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  tex.addEventListener('dispose', () => {
    if (cachedGradientMap === tex) cachedGradientMap = null;
  });
  cachedGradientMap = tex;
  return tex;
}

export function resolveAnimeSlotKey(
  rawName: string,
  worldPalette: boolean,
  pedestalStyle: boolean,
): string | null {
  const base = rawName
    .trim()
    .toUpperCase()
    .replace(/\.\d+$/, '');
  if (!base) return null;
  if (pedestalStyle && base in PEDESTAL_RESTYLE_MAP) {
    return PEDESTAL_RESTYLE_MAP[base];
  }
  if (base.startsWith('MAT_ANIME_') && base in ANIME_TOON_PROFILES) {
    return base;
  }
  return worldPalette && base in ANIME_TOON_PROFILES ? base : null;
}

/**
 * Configures castShadow/receiveShadow per mesh so architecture, trees,
 * pedestals, and icons cast soft grounded shadows without blocking water,
 * luminous shoji/lantern paper, or creating card-on-card foliage acne.
 */
export function applyGlbMeshShadowFlags(
  mesh: THREE.Object3D,
  rawMat: THREE.Material | THREE.Material[],
  worldPalette = false,
  pedestalStyle = false,
): void {
  const rawName = (Array.isArray(rawMat) ? rawMat[0] : rawMat)?.name || '';
  const animeSlotKey = resolveAnimeSlotKey(
    rawName,
    worldPalette,
    pedestalStyle,
  );
  if (animeSlotKey) {
    if (NO_SHADOW_SLOTS.has(animeSlotKey)) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      return;
    }
    if (GROUND_RECEIVE_ONLY_SLOTS.has(animeSlotKey)) {
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      return;
    }
    if (animeSlotKey === 'MAT_ANIME_SAKURA_FOLIAGE') {
      const geom = (mesh as { geometry?: THREE.BufferGeometry }).geometry;
      if (geom && !geom.boundingBox) geom.computeBoundingBox();
      const bb = geom?.boundingBox;
      const isGroundPetalDrift =
        Boolean(bb) &&
        bb!.max.y < 1.25 &&
        bb!.max.y - bb!.min.y < 0.25 &&
        mesh.position.y < 1.0;
      mesh.castShadow = !isGroundPetalDrift;
      mesh.receiveShadow = isGroundPetalDrift;
      return;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return;
  }

  const upper = rawName.toUpperCase();
  if (upper.includes('EMISSIVE')) {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
  } else if (upper.includes('ARTWORK')) {
    mesh.castShadow = true;
    mesh.receiveShadow = false;
  } else {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
}

export function createAnimeSlotMaterial(
  slotKey: string,
  source: THREE.MeshStandardMaterial,
  hasVertexColors: boolean,
): AnimeSlotBinding {
  const p = ANIME_TOON_PROFILES[slotKey];
  const hasMap = Boolean(source.map);
  const colorPair = hasMap ? p.texturedColor : p.color;

  // FIXED: Preserve embedded painted map/emissiveMap/normalMap on ALL
  // MAT_ANIME_* & pedestal slots with 4x anisotropy for crisp oblique detail.
  tuneAnisotropy(source.map);
  tuneAnisotropy(source.emissiveMap);
  tuneAnisotropy(source.normalMap);

  const uniforms: AnimeToonUniforms = {
    uAnimeTime: { value: 0 },
    uAnimeThemeMix: { value: 0 },
    uAnimeShadowTint: { value: new THREE.Color(p.shadowTint[0]) },
    uAnimeHighlightTint: { value: new THREE.Color(p.highlightTint[0]) },
    uAnimeRimColor: { value: new THREE.Color(p.rimColor[0]) },
    uAnimeRimStrength: { value: p.rimStrength[0] },
    uAnimeRimPower: { value: p.rimPower },
    uAnimeSpecStrength: { value: p.specStrength ?? 0 },
    uAnimeSpecPower: { value: p.specPower ?? 24 },
  };

  const normalScaleVal = p.normalScale ?? 0.65;
  const material = new THREE.MeshToonMaterial({
    name: source.name || slotKey,
    color: colorPair[0],
    emissive: p.emissive?.[0] ?? '#000000',
    emissiveIntensity: p.emissiveIntensity[0],
    gradientMap: getAnimeToonGradientMap(),
    map: source.map ?? null,
    emissiveMap: source.emissiveMap ?? (p.lanternPulse ? source.map : null),
    normalMap: source.normalMap ?? null,
    normalScale: new THREE.Vector2(normalScaleVal, normalScaleVal),
    aoMap: source.aoMap ?? null,
    aoMapIntensity: source.aoMap ? 0.55 : 1,
    vertexColors: hasVertexColors,
    side: p.doubleSided ? THREE.DoubleSide : source.side,
    alphaTest: p.alphaTest ?? source.alphaTest ?? 0,
    transparent: Boolean(p.transparent),
    depthWrite: p.depthWrite ?? !p.transparent,
    opacity: p.transparent && p.opacity ? p.opacity[0] : 1,
  });

  injectAnimeCelShader(material, p, uniforms);

  return {
    slot: slotKey,
    hasMap,
    material,
    uniforms,
    lightColor: new THREE.Color(colorPair[0]),
    darkColor: new THREE.Color(colorPair[1]),
    lightShadow: new THREE.Color(p.shadowTint[0]),
    darkShadow: new THREE.Color(p.shadowTint[1]),
    lightHighlight: new THREE.Color(p.highlightTint[0]),
    darkHighlight: new THREE.Color(p.highlightTint[1]),
    lightRim: new THREE.Color(p.rimColor[0]),
    darkRim: new THREE.Color(p.rimColor[1]),
    lightEmissive: new THREE.Color(p.emissive?.[0] ?? '#000000'),
    darkEmissive: new THREE.Color(p.emissive?.[1] ?? '#000000'),
    rimStrength: p.rimStrength,
    emissiveIntensity: p.emissiveIntensity,
    opacity: p.transparent && p.opacity ? p.opacity : null,
  };
}

export function syncAnimeSlotBindings(
  bindings: readonly AnimeSlotBinding[],
  mix: number,
  time: number,
  fogColor: THREE.Color,
  dimTint: number,
): void {
  for (const item of bindings) {
    item.material.color
      .copy(item.lightColor)
      .lerp(item.darkColor, mix)
      .lerp(fogColor, dimTint * 0.42);
    item.material.emissive
      .copy(item.lightEmissive)
      .lerp(item.darkEmissive, mix);
    item.material.emissiveIntensity = THREE.MathUtils.lerp(
      item.emissiveIntensity[0],
      item.emissiveIntensity[1],
      mix,
    );
    if (item.opacity) {
      item.material.opacity = THREE.MathUtils.lerp(
        item.opacity[0],
        item.opacity[1],
        mix,
      );
    }
    item.uniforms.uAnimeTime.value = time;
    item.uniforms.uAnimeThemeMix.value = mix;
    item.uniforms.uAnimeShadowTint.value
      .copy(item.lightShadow)
      .lerp(item.darkShadow, mix);
    item.uniforms.uAnimeHighlightTint.value
      .copy(item.lightHighlight)
      .lerp(item.darkHighlight, mix);
    item.uniforms.uAnimeRimColor.value
      .copy(item.lightRim)
      .lerp(item.darkRim, mix);
    item.uniforms.uAnimeRimStrength.value = THREE.MathUtils.lerp(
      item.rimStrength[0],
      item.rimStrength[1],
      mix,
    );
  }
}
