import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createAnimeSlotMaterial,
  resolveAnimeSlotKey,
  syncAnimeSlotBindings,
  type AnimeSlotBinding,
} from './anime-toon-materials';

export interface GlbEnamelBinding {
  readonly material: THREE.MeshPhysicalMaterial;
  readonly baseColor: THREE.Color;
}

export interface GlbEmissiveBinding {
  readonly material: THREE.MeshPhysicalMaterial;
  readonly baseColor: THREE.Color;
  readonly baseEmissive: THREE.Color;
  readonly intensityScale: number;
}

export interface GlbMaterialBindings {
  readonly allCloned: THREE.Material[];
  readonly porcelain: THREE.MeshPhysicalMaterial[];
  readonly metals: GlbEnamelBinding[];
  readonly enamels: GlbEnamelBinding[];
  readonly artworks: THREE.MeshPhysicalMaterial[];
  readonly crystals: THREE.MeshPhysicalMaterial[];
  readonly emissives: GlbEmissiveBinding[];
  readonly animeSlots: AnimeSlotBinding[];
}

export interface UpgradeGlbMaterialsOptions {
  accentColor?: string;
  initialMix: number;
  overrideEmissiveWithAccent?: boolean;
  worldPalette?: boolean;
  pedestalStyle?: boolean;
}

const { clamp, lerp } = THREE.MathUtils;
const { light, dark } = SCENE_THEME_PALETTES;
const LIGHT_PORCELAIN = new THREE.Color(light.porcelainColor);
const DARK_PORCELAIN = new THREE.Color(dark.porcelainColor);
const LIGHT_EDGE = new THREE.Color(light.stageEdge);
const DARK_EDGE = new THREE.Color(dark.stageEdge);
const LIGHT_FOG = new THREE.Color(light.fogColor);
const DARK_FOG = new THREE.Color(dark.fogColor);
const ARTWORK_WHITE = new THREE.Color(0xffffff);
const TEMP_FOG = new THREE.Color();

function classifyMaterialSlot(name: string): string {
  const u = name.toUpperCase();
  if (u.includes('ARTWORK')) return 'artwork';
  if (u.includes('PORCELAIN')) return 'porcelain';
  if (u.includes('EMISSIVE')) return 'emissive';
  if (u.includes('CRYSTAL') || u.includes('GLASS')) return 'crystal';
  if (u.includes('METAL') || u.includes('STAGE_TRIM')) return 'metal';
  return u.includes('ENAMEL') ? 'enamel' : 'default';
}

function buildPhysical(
  src: THREE.MeshStandardMaterial,
  extra: THREE.MeshPhysicalMaterialParameters,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    name: src.name,
    map: src.map,
    normalMap: src.normalMap,
    roughnessMap: src.roughnessMap,
    metalnessMap: src.metalnessMap,
    aoMap: src.aoMap,
    emissiveMap: src.emissiveMap,
    side: src.side,
    ...extra,
  });
}

function createUpgradedMaterial(
  raw: THREE.Material,
  hasVertexColors: boolean,
  options: UpgradeGlbMaterialsOptions,
  bindings: GlbMaterialBindings,
): THREE.Material {
  const src =
    raw instanceof THREE.MeshStandardMaterial
      ? raw
      : new THREE.MeshStandardMaterial({ color: '#e5edf9' });

  const animeSlotKey = resolveAnimeSlotKey(
    raw.name || '',
    Boolean(options.worldPalette),
    Boolean(options.pedestalStyle),
  );
  if (animeSlotKey) {
    const binding = createAnimeSlotMaterial(animeSlotKey, src, hasVertexColors);
    bindings.animeSlots.push(binding);
    bindings.allCloned.push(binding.material);
    return binding.material;
  }

  const slot = classifyMaterialSlot(raw.name || '');
  const accent = new THREE.Color(options.accentColor || '#e9536a');
  const translucent = src.transparent && src.opacity < 0.94;
  let mat: THREE.MeshPhysicalMaterial;

  if (slot === 'artwork' || Boolean(src.map)) {
    // FIXED: Calm clearcoat/IBL so pastel mascot art never blows out at night.
    mat = buildPhysical(src, {
      color: ARTWORK_WHITE,
      emissive: ARTWORK_WHITE,
      emissiveMap: src.map ?? src.emissiveMap,
      roughness: 0.44,
      metalness: 0.04,
      clearcoat: 0.2,
      clearcoatRoughness: 0.22,
      transparent: translucent,
      opacity: src.opacity,
    });
    bindings.artworks.push(mat);
  } else if (slot === 'porcelain') {
    mat = buildPhysical(src, {
      color: LIGHT_PORCELAIN,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    });
    bindings.porcelain.push(mat);
  } else if (slot === 'crystal') {
    mat = buildPhysical(src, {
      color: src.color,
      metalness: 0.04,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.48,
      transparent: true,
      opacity: 0.8,
      envMapIntensity: 1.45,
    });
    bindings.crystals.push(mat);
  } else if (slot === 'emissive') {
    const hasCustom = src.emissive.r + src.emissive.g + src.emissive.b > 0.08;
    const useAccent = Boolean(options.overrideEmissiveWithAccent);
    const baseEmissive =
      useAccent || !hasCustom ? accent.clone() : src.emissive.clone();
    const baseColor = useAccent ? accent.clone() : src.color.clone();
    mat = buildPhysical(src, {
      color: baseColor,
      emissive: baseEmissive,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.6,
    });
    bindings.emissives.push({
      material: mat,
      baseColor,
      baseEmissive,
      intensityScale: options.pedestalStyle ? 0.58 : 1,
    });
  } else {
    const baseColor = src.color.clone();
    const isMetal = slot === 'metal';
    const isEnamel = slot === 'enamel';
    mat = buildPhysical(src, {
      color: baseColor,
      metalness: isMetal
        ? Math.max(src.metalness, 0.84)
        : isEnamel
          ? Math.min(src.metalness, 0.14)
          : clamp(src.metalness, 0.05, 0.85),
      roughness: isMetal
        ? clamp(src.roughness, 0.16, 0.28)
        : isEnamel
          ? 0.18
          : clamp(src.roughness, 0.16, 0.42),
      clearcoat: isEnamel ? 1.0 : isMetal ? 0.35 : 0.45,
      clearcoatRoughness: isEnamel ? 0.08 : 0.14,
      ...(isEnamel ? { reflectivity: 0.92 } : {}),
      transparent: !isMetal && !isEnamel && translucent,
      opacity: isMetal || isEnamel ? 1 : src.opacity,
    });
    (isMetal ? bindings.metals : bindings.enamels).push({
      material: mat,
      baseColor,
    });
  }

  bindings.allCloned.push(mat);
  return mat;
}

/** Upgrades MAT_ANIME_* & pedestal slots to cel/toon and icons to clearcoat PBR. */
export function upgradeGlbMaterials(
  root: THREE.Object3D,
  options: UpgradeGlbMaterialsOptions,
): GlbMaterialBindings {
  const bindings: GlbMaterialBindings = {
    allCloned: [],
    porcelain: [],
    metals: [],
    enamels: [],
    artworks: [],
    crystals: [],
    emissives: [],
    animeSlots: [],
  };
  const replaced = new Map<string, THREE.Material>();
  const rawIds = new WeakMap<THREE.Material, number>();
  let nextRawId = 1;
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.material) return;
    // FIXED: Key cache by (raw material + hasVertexColors) to preserve COLOR_0.
    const geom = node.geometry as THREE.BufferGeometry | undefined;
    const hasVC = Boolean(geom?.hasAttribute('color'));
    const rawMat = node.material as THREE.Material | THREE.Material[];
    const toNext = (mat: THREE.Material) => {
      const id = rawIds.get(mat) ?? nextRawId++;
      rawIds.set(mat, id);
      const key = `${id}:${hasVC ? 1 : 0}`;
      const existing = replaced.get(key);
      if (existing) return existing;
      const created = createUpgradedMaterial(mat, hasVC, options, bindings);
      replaced.set(key, created);
      return created;
    };
    node.material = Array.isArray(rawMat) ? rawMat.map(toNext) : toNext(rawMat);
  });
  syncGlbMaterialBindings(bindings, options.initialMix, 0, 0, 1, 0);
  return bindings;
}

export function syncGlbMaterialBindings(
  bindings: GlbMaterialBindings,
  mix: number,
  hover: number,
  selected: number,
  dim: number,
  time = 0,
): void {
  const dimTint = (1 - dim) * 0.35;
  const emissiveDim = lerp(0.15, 1, dim);
  TEMP_FOG.copy(LIGHT_FOG).lerp(DARK_FOG, mix);

  const metalEnv = lerp(1.15, 1.35, mix);
  const enamelEnv = lerp(0.95, 1.15, mix);
  const artworkEnv = lerp(0.55, 0.42, mix);
  const artEmissive =
    (lerp(0.1, 0.2, mix) + hover * 0.04 + selected * 0.06) * emissiveDim;
  const hoverSel = Math.max(
    lerp(0.65, 0.75, mix) * hover,
    lerp(1.05, 1.35, mix) * selected,
  );
  const targetEmissive = (lerp(0.55, 1.15, mix) + hoverSel) * emissiveDim;

  for (const mat of bindings.porcelain) {
    mat.color
      .copy(LIGHT_PORCELAIN)
      .lerp(DARK_PORCELAIN, mix)
      .lerp(TEMP_FOG, dimTint * 0.65);
    mat.emissive.copy(LIGHT_EDGE).lerp(DARK_EDGE, mix);
    mat.emissiveIntensity = (0.04 + mix * 0.1 + selected * 0.16) * emissiveDim;
    mat.envMapIntensity = enamelEnv;
  }
  for (const { material, baseColor } of bindings.metals) {
    material.color.copy(baseColor).lerp(TEMP_FOG, dimTint * 0.7);
    material.envMapIntensity = metalEnv;
  }
  for (const { material, baseColor } of bindings.enamels) {
    material.color.copy(baseColor).lerp(TEMP_FOG, dimTint);
    material.envMapIntensity = enamelEnv;
  }
  for (const mat of bindings.artworks) {
    mat.color.copy(ARTWORK_WHITE).lerp(TEMP_FOG, dimTint * 0.55);
    mat.emissive.copy(ARTWORK_WHITE);
    mat.emissiveIntensity = artEmissive;
    mat.envMapIntensity = artworkEnv;
  }
  for (const mat of bindings.crystals) {
    mat.opacity = lerp(0.78, 0.86, mix);
    mat.envMapIntensity = 1.45;
  }
  for (const e of bindings.emissives) {
    e.material.color.copy(e.baseColor).lerp(TEMP_FOG, dimTint * 0.4);
    e.material.emissive.copy(e.baseEmissive);
    e.material.emissiveIntensity = targetEmissive * e.intensityScale;
  }
  syncAnimeSlotBindings(bindings.animeSlots, mix, time, TEMP_FOG, dimTint);
}

/** Disposes cloned instance materials, keeping shared GLB cache buffers intact. */
export function disposeGlbMaterialBindings(
  bindings: GlbMaterialBindings,
): void {
  for (const material of bindings.allCloned) material.dispose();
}
