import * as THREE from 'three';

type DualHex = readonly [light: string, dark: string];
type DualNum = readonly [light: number, dark: number];

export interface WorldSlotProfile {
  readonly physical?: boolean;
  readonly color: DualHex;
  readonly emissive?: DualHex;
  readonly emissiveIntensity: DualNum;
  readonly envIntensity: DualNum;
  readonly roughness: number;
  readonly metalness: number;
  readonly clearcoat?: number;
  readonly clearcoatRoughness?: number;
  readonly ior?: number;
  readonly transparent?: boolean;
  readonly depthWrite?: boolean;
  readonly opacity?: DualNum;
}

export interface WorldSlotBinding {
  readonly slot: string;
  readonly material: THREE.MeshStandardMaterial;
  readonly lightColor: THREE.Color;
  readonly darkColor: THREE.Color;
  readonly lightEmissive: THREE.Color;
  readonly darkEmissive: THREE.Color;
  readonly emissiveIntensity: DualNum;
  readonly envIntensity: DualNum;
  readonly opacity: DualNum | null;
}

/**
 * Dual-theme PBR calibration for all non-metallic sanctuary world MAT_* slots.
 * Uses clearcoat MeshPhysicalMaterial for glossy porcelain/water/crystal slots
 * and fast MeshStandardMaterial for matte stone, cliffs, bark, and sakura clouds
 * so GPU/software fragment cost stays lean without sacrificing visual depth.
 */
export const WORLD_SLOT_PROFILES: Readonly<Record<string, WorldSlotProfile>> = {
  MAT_COURTYARD_PORCELAIN: {
    physical: true,
    color: ['#e9f0fb', '#131d36'],
    emissive: ['#c8daf5', '#0c152b'],
    emissiveIntensity: [0.03, 0.04],
    envIntensity: [0.82, 0.72],
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 0.58,
    clearcoatRoughness: 0.14,
  },
  MAT_ISLAND_STONE: {
    color: ['#a8bce0', '#1e2c4d'],
    emissive: ['#8ea8d4', '#141f3a'],
    emissiveIntensity: [0.02, 0.04],
    envIntensity: [0.72, 0.68],
    roughness: 0.62,
    metalness: 0.05,
  },
  MAT_ISLAND_CLIFF: {
    color: ['#4f628a', '#0e172c'],
    emissive: ['#3e527a', '#0a1122'],
    emissiveIntensity: [0.02, 0.03],
    envIntensity: [0.58, 0.48],
    roughness: 0.8,
    metalness: 0.06,
  },
  MAT_STAGE_TRIM_GOLD: {
    physical: true,
    color: ['#f4d198', '#f8d89c'],
    emissive: ['#e8ba6b', '#e8b25c'],
    emissiveIntensity: [0.06, 0.24],
    envIntensity: [1.38, 1.55],
    roughness: 0.19,
    metalness: 0.88,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
  },
  MAT_TREE_BARK: {
    color: ['#52364c', '#432b46'],
    emissive: ['#3e273a', '#2d1c33'],
    emissiveIntensity: [0.02, 0.08],
    envIntensity: [0.54, 0.64],
    roughness: 0.78,
    metalness: 0.02,
  },
  MAT_WATER_MIRROR: {
    physical: true,
    color: ['#76c8f7', '#1c4b82'],
    emissive: ['#54baf2', '#2b82c9'],
    emissiveIntensity: [0.16, 0.54],
    envIntensity: [1.5, 1.75],
    roughness: 0.04,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.333,
    transparent: true,
    depthWrite: false,
    opacity: [0.88, 0.92],
  },
  MAT_CRYSTAL_VEIN: {
    physical: true,
    color: ['#6bd6ff', '#56c8ff'],
    emissive: ['#42bfff', '#38b6ff'],
    emissiveIntensity: [0.52, 1.25],
    envIntensity: [1.25, 1.4],
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.52,
  },
  MAT_LANTERN_GLOW: {
    color: ['#fff0cc', '#ffe09c'],
    emissive: ['#ffd288', '#ffaa3b'],
    emissiveIntensity: [0.88, 3.1],
    envIntensity: [0.8, 0.85],
    roughness: 0.16,
    metalness: 0.0,
  },
  MAT_EMISSIVE_TRIM: {
    color: ['#ffa0cb', '#ffafd6'],
    emissive: ['#ff84be', '#ff82bc'],
    emissiveIntensity: [0.52, 1.6],
    envIntensity: [0.9, 1.05],
    roughness: 0.18,
    metalness: 0.08,
  },
  MAT_SAKURA_BLOSSOM_LIGHT: {
    color: ['#ffd4e6', '#f7c2df'],
    emissive: ['#ffbedb', '#ec99c8'],
    emissiveIntensity: [0.14, 0.42],
    envIntensity: [0.48, 0.58],
    roughness: 0.58,
    metalness: 0.0,
  },
  MAT_SAKURA_BLOSSOM_MID: {
    color: ['#ff9ac6', '#e682b7'],
    emissive: ['#f57ab2', '#d0669f'],
    emissiveIntensity: [0.09, 0.34],
    envIntensity: [0.46, 0.56],
    roughness: 0.62,
    metalness: 0.0,
  },
  MAT_SAKURA_BLOSSOM_DEEP: {
    color: ['#df5c8c', '#c85488'],
    emissive: ['#c84776', '#ad4073'],
    emissiveIntensity: [0.05, 0.26],
    envIntensity: [0.52, 0.64],
    roughness: 0.58,
    metalness: 0.02,
  },
};

export function resolveWorldSlotKey(
  rawName: string,
  worldPalette: boolean,
): string | null {
  const upper = rawName.trim().toUpperCase();
  if (!upper) return null;
  const base = upper.replace(/\.\d+$/, '');
  if (
    (base === 'MAT_EMISSIVE_TRIM' || base === 'MAT_STAGE_TRIM_GOLD') &&
    !worldPalette
  ) {
    return null;
  }
  return base in WORLD_SLOT_PROFILES ? base : null;
}

export function createWorldSlotMaterial(
  slotKey: string,
  source: THREE.MeshStandardMaterial,
): WorldSlotBinding {
  const p = WORLD_SLOT_PROFILES[slotKey];
  const material = p.physical
    ? new THREE.MeshPhysicalMaterial()
    : new THREE.MeshStandardMaterial();
  material.name = source.name;
  material.map = source.map;
  material.normalMap = source.normalMap;
  material.roughnessMap = source.roughnessMap;
  material.metalnessMap = source.metalnessMap;
  material.aoMap = source.aoMap;
  material.emissiveMap = source.emissiveMap;
  material.side = source.side;

  material.roughness = p.roughness;
  material.metalness = p.metalness;
  if (material instanceof THREE.MeshPhysicalMaterial) {
    if (p.clearcoat !== undefined) material.clearcoat = p.clearcoat;
    if (p.clearcoatRoughness !== undefined) {
      material.clearcoatRoughness = p.clearcoatRoughness;
    }
    if (p.ior !== undefined) material.ior = p.ior;
  }
  material.transparent = Boolean(p.transparent);
  if (p.depthWrite !== undefined) material.depthWrite = p.depthWrite;

  return {
    slot: slotKey,
    material,
    lightColor: new THREE.Color(p.color[0]),
    darkColor: new THREE.Color(p.color[1]),
    lightEmissive: new THREE.Color(p.emissive?.[0] ?? '#000000'),
    darkEmissive: new THREE.Color(p.emissive?.[1] ?? '#000000'),
    emissiveIntensity: p.emissiveIntensity,
    envIntensity: p.envIntensity,
    opacity: p.transparent && p.opacity ? p.opacity : null,
  };
}

export function syncWorldSlotBindings(
  bindings: readonly WorldSlotBinding[],
  mix: number,
  fogColor: THREE.Color,
  dimTint: number,
): void {
  for (const item of bindings) {
    item.material.color
      .copy(item.lightColor)
      .lerp(item.darkColor, mix)
      .lerp(fogColor, dimTint * 0.45);
    item.material.emissive
      .copy(item.lightEmissive)
      .lerp(item.darkEmissive, mix);
    item.material.emissiveIntensity = THREE.MathUtils.lerp(
      item.emissiveIntensity[0],
      item.emissiveIntensity[1],
      mix,
    );
    item.material.envMapIntensity = THREE.MathUtils.lerp(
      item.envIntensity[0],
      item.envIntensity[1],
      mix,
    );
    if (item.opacity) {
      item.material.opacity = THREE.MathUtils.lerp(
        item.opacity[0],
        item.opacity[1],
        mix,
      );
    }
  }
}
