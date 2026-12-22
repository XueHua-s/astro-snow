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

let cachedGradientMap: THREE.DataTexture | null = null;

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

export function createAnimeSlotMaterial(
  slotKey: string,
  source: THREE.MeshStandardMaterial,
  hasVertexColors: boolean,
): AnimeSlotBinding {
  const p = ANIME_TOON_PROFILES[slotKey];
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

  const material = new THREE.MeshToonMaterial({
    name: source.name || slotKey,
    color: p.color[0],
    emissive: p.emissive?.[0] ?? '#000000',
    emissiveIntensity: p.emissiveIntensity[0],
    gradientMap: getAnimeToonGradientMap(),
    map: p.preserveMap ? source.map : null,
    emissiveMap: p.preserveMap ? source.emissiveMap : null,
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
    material,
    uniforms,
    lightColor: new THREE.Color(p.color[0]),
    darkColor: new THREE.Color(p.color[1]),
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
