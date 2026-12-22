import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createWorldSlotMaterial,
  resolveWorldSlotKey,
  syncWorldSlotBindings,
  type WorldSlotBinding,
} from './world-materials';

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
  readonly allCloned: THREE.MeshStandardMaterial[];
  readonly porcelain: THREE.MeshPhysicalMaterial[];
  readonly metals: GlbEnamelBinding[];
  readonly enamels: GlbEnamelBinding[];
  readonly crystals: THREE.MeshPhysicalMaterial[];
  readonly emissives: GlbEmissiveBinding[];
  readonly worldSlots: WorldSlotBinding[];
}

export interface UpgradeGlbMaterialsOptions {
  accentColor?: string;
  initialMix: number;
  overrideEmissiveWithAccent?: boolean;
  worldPalette?: boolean;
}

const LIGHT_PORCELAIN = new THREE.Color(
  SCENE_THEME_PALETTES.light.porcelainColor,
);
const DARK_PORCELAIN = new THREE.Color(
  SCENE_THEME_PALETTES.dark.porcelainColor,
);
const LIGHT_EDGE = new THREE.Color(SCENE_THEME_PALETTES.light.stageEdge);
const DARK_EDGE = new THREE.Color(SCENE_THEME_PALETTES.dark.stageEdge);
const LIGHT_FOG = new THREE.Color(SCENE_THEME_PALETTES.light.fogColor);
const DARK_FOG = new THREE.Color(SCENE_THEME_PALETTES.dark.fogColor);
const TEMP_FOG = new THREE.Color();

function classifyMaterialSlot(name: string): string {
  const upper = name.toUpperCase();
  if (upper.includes('PORCELAIN')) return 'porcelain';
  if (upper.includes('EMISSIVE')) return 'emissive';
  if (upper.includes('CRYSTAL') || upper.includes('GLASS')) return 'crystal';
  if (
    upper.includes('FRAME_METAL') ||
    upper.includes('STAGE_TRIM') ||
    upper.includes('ICON_METAL') ||
    upper.includes('METAL')
  ) {
    return 'metal';
  }
  if (upper.includes('ENAMEL')) return 'enamel';
  return 'default';
}

function copyCommonMaps(
  source: THREE.MeshStandardMaterial,
  target: THREE.MeshPhysicalMaterial,
): void {
  target.map = source.map;
  target.normalMap = source.normalMap;
  target.roughnessMap = source.roughnessMap;
  target.metalnessMap = source.metalnessMap;
  target.aoMap = source.aoMap;
  target.emissiveMap = source.emissiveMap;
  target.side = source.side;
}

function createUpgradedMaterial(
  raw: THREE.Material,
  options: UpgradeGlbMaterialsOptions,
  bindings: GlbMaterialBindings,
): THREE.MeshStandardMaterial {
  const source =
    raw instanceof THREE.MeshStandardMaterial
      ? raw
      : new THREE.MeshStandardMaterial({ color: '#e5edf9' });

  const worldSlotKey = resolveWorldSlotKey(
    raw.name || '',
    Boolean(options.worldPalette),
  );
  if (worldSlotKey) {
    const binding = createWorldSlotMaterial(worldSlotKey, source);
    bindings.worldSlots.push(binding);
    bindings.allCloned.push(binding.material);
    return binding.material;
  }

  const upgraded = new THREE.MeshPhysicalMaterial();
  upgraded.name = raw.name;
  copyCommonMaps(source, upgraded);

  const slot = classifyMaterialSlot(raw.name || '');
  const accent = new THREE.Color(options.accentColor || '#e9536a');

  if (slot === 'porcelain') {
    upgraded.color.copy(LIGHT_PORCELAIN);
    upgraded.roughness = 0.28;
    upgraded.metalness = 0.08;
    upgraded.clearcoat = 0.55;
    upgraded.clearcoatRoughness = 0.18;
    upgraded.transparent = false;
    bindings.porcelain.push(upgraded);
  } else if (slot === 'metal') {
    const baseColor = source.color.clone();
    upgraded.color.copy(baseColor);
    upgraded.metalness = Math.max(source.metalness, 0.84);
    upgraded.roughness = THREE.MathUtils.clamp(source.roughness, 0.16, 0.28);
    upgraded.clearcoat = 0.35;
    upgraded.clearcoatRoughness = 0.14;
    upgraded.transparent = false;
    bindings.metals.push({ material: upgraded, baseColor });
  } else if (slot === 'enamel') {
    const baseColor = source.color.clone();
    upgraded.color.copy(baseColor);
    upgraded.metalness = Math.min(source.metalness, 0.14);
    upgraded.roughness = 0.18;
    upgraded.clearcoat = 1.0;
    upgraded.clearcoatRoughness = 0.08;
    upgraded.reflectivity = 0.92;
    upgraded.transparent = false;
    bindings.enamels.push({ material: upgraded, baseColor });
  } else if (slot === 'crystal') {
    upgraded.color.copy(source.color);
    upgraded.metalness = 0.04;
    upgraded.roughness = 0.06;
    upgraded.clearcoat = 1.0;
    upgraded.clearcoatRoughness = 0.04;
    upgraded.ior = 1.48;
    upgraded.transparent = true;
    upgraded.opacity = 0.8;
    upgraded.envMapIntensity = 1.45;
    bindings.crystals.push(upgraded);
  } else if (slot === 'emissive') {
    const hasCustomEmissive =
      source.emissive.r + source.emissive.g + source.emissive.b > 0.08;
    const emissiveCol =
      options.overrideEmissiveWithAccent || !hasCustomEmissive
        ? accent.clone()
        : source.emissive.clone();
    const baseCol = options.overrideEmissiveWithAccent
      ? accent.clone()
      : source.color.clone();
    upgraded.color.copy(baseCol);
    upgraded.emissive.copy(emissiveCol);
    upgraded.roughness = 0.22;
    upgraded.metalness = 0.15;
    upgraded.clearcoat = 0.6;
    upgraded.transparent = false;
    bindings.emissives.push({
      material: upgraded,
      baseColor: baseCol,
      baseEmissive: emissiveCol,
      intensityScale: 1,
    });
  } else {
    const baseColor = source.color.clone();
    upgraded.color.copy(baseColor);
    upgraded.metalness = THREE.MathUtils.clamp(source.metalness, 0.05, 0.85);
    upgraded.roughness = THREE.MathUtils.clamp(source.roughness, 0.16, 0.42);
    upgraded.clearcoat = 0.45;
    upgraded.clearcoatRoughness = 0.14;
    upgraded.transparent = source.transparent && source.opacity < 0.94;
    upgraded.opacity = source.opacity;
    bindings.enamels.push({ material: upgraded, baseColor });
  }

  bindings.allCloned.push(upgraded);
  return upgraded;
}

/**
 * Traverses a cloned GLB scene graph, upgrades standardized MAT_* slots to
 * clearcoat MeshPhysicalMaterials, and returns live reactive bindings.
 */
export function upgradeGlbMaterials(
  root: THREE.Object3D,
  options: UpgradeGlbMaterialsOptions,
): GlbMaterialBindings {
  const bindings: GlbMaterialBindings = {
    allCloned: [],
    porcelain: [],
    metals: [],
    enamels: [],
    crystals: [],
    emissives: [],
    worldSlots: [],
  };
  const replaced = new Map<THREE.Material, THREE.MeshStandardMaterial>();

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.material) return;
    const rawList = Array.isArray(node.material)
      ? node.material
      : [node.material];
    const upgradedList = rawList.map((mat: THREE.Material) => {
      const cached = replaced.get(mat);
      if (cached) return cached;
      const next = createUpgradedMaterial(mat, options, bindings);
      replaced.set(mat, next);
      return next;
    });
    node.material = Array.isArray(node.material)
      ? upgradedList
      : upgradedList[0];
  });

  syncGlbMaterialBindings(bindings, options.initialMix, 0, 0, 1);
  return bindings;
}

export function syncGlbMaterialBindings(
  bindings: GlbMaterialBindings,
  mix: number,
  hover: number,
  selected: number,
  dim: number,
): void {
  const dimTint = (1 - dim) * 0.35;
  const emissiveDim = THREE.MathUtils.lerp(0.15, 1, dim);
  TEMP_FOG.copy(LIGHT_FOG).lerp(DARK_FOG, mix);

  const metalEnv = THREE.MathUtils.lerp(1.15, 1.35, mix);
  const enamelEnv = THREE.MathUtils.lerp(0.95, 1.15, mix);
  const crystalOpacity = THREE.MathUtils.lerp(0.78, 0.86, mix);

  const baseEmissive = THREE.MathUtils.lerp(0.55, 1.15, mix);
  const hoverBoost = THREE.MathUtils.lerp(0.65, 0.75, mix) * hover;
  const selectBoost = THREE.MathUtils.lerp(1.05, 1.35, mix) * selected;
  const targetEmissive =
    (baseEmissive + Math.max(hoverBoost, selectBoost)) * emissiveDim;

  for (const mat of bindings.porcelain) {
    mat.color
      .copy(LIGHT_PORCELAIN)
      .lerp(DARK_PORCELAIN, mix)
      .lerp(TEMP_FOG, dimTint * 0.65);
    mat.emissive.copy(LIGHT_EDGE).lerp(DARK_EDGE, mix);
    mat.emissiveIntensity = (0.04 + mix * 0.1 + selected * 0.16) * emissiveDim;
    mat.envMapIntensity = enamelEnv;
  }

  for (const item of bindings.metals) {
    item.material.color.copy(item.baseColor).lerp(TEMP_FOG, dimTint * 0.7);
    item.material.envMapIntensity = metalEnv;
  }

  for (const item of bindings.enamels) {
    item.material.color.copy(item.baseColor).lerp(TEMP_FOG, dimTint);
    item.material.envMapIntensity = enamelEnv;
  }

  for (const mat of bindings.crystals) {
    mat.opacity = crystalOpacity;
    mat.envMapIntensity = 1.45;
  }

  for (const item of bindings.emissives) {
    item.material.color.copy(item.baseColor).lerp(TEMP_FOG, dimTint * 0.4);
    item.material.emissive.copy(item.baseEmissive);
    item.material.emissiveIntensity = targetEmissive * item.intensityScale;
  }

  syncWorldSlotBindings(bindings.worldSlots, mix, TEMP_FOG, dimTint);
}

/**
 * Disposes only the cloned MeshPhysicalMaterials created for an instance,
 * leaving shared GLB source geometries and textures intact in the cache.
 */
export function disposeGlbMaterialBindings(
  bindings: GlbMaterialBindings,
): void {
  for (const material of bindings.allCloned) {
    material.dispose();
  }
}
