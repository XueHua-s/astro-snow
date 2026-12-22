import * as THREE from 'three';

type DualHex = readonly [light: string, dark: string];
type DualNum = readonly [light: number, dark: number];

export interface WorldSlotProfile {
  readonly color: DualHex;
  readonly emissive?: DualHex;
  readonly emissiveIntensity: DualNum;
  readonly envIntensity: DualNum;
  readonly roughness: number;
  readonly metalness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly ior?: number;
  readonly transparent?: boolean;
  readonly depthWrite?: boolean;
  readonly opacity?: DualNum;
  readonly sheen?: number;
  readonly sheenRoughness?: number;
  readonly sheenColor?: DualHex;
}

export interface WorldSlotBinding {
  readonly slot: string;
  readonly material: THREE.MeshPhysicalMaterial;
  readonly lightColor: THREE.Color;
  readonly darkColor: THREE.Color;
  readonly lightEmissive: THREE.Color;
  readonly darkEmissive: THREE.Color;
  readonly emissiveIntensity: DualNum;
  readonly envIntensity: DualNum;
  readonly opacity: DualNum | null;
  readonly lightSheen: THREE.Color | null;
  readonly darkSheen: THREE.Color | null;
}

/**
 * Dual-theme PBR calibration for all non-metallic sanctuary world MAT_* slots:
 * - Light Mode: crisp 3-step tonal separation (ivory porcelain / cool stone
 *   risers / slate-blue cliffs), sunlit pastel sakura without white-out, and
 *   sky-azure mirror pool.
 * - Dark Mode: glossy twilight sapphire porcelain, warm moonlit rose-pink
 *   sakura sheen, radiant golden-sakura lanterns, and restrained crystal veins.
 */
export const WORLD_SLOT_PROFILES: Readonly<Record<string, WorldSlotProfile>> = {
  MAT_COURTYARD_PORCELAIN: {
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
    clearcoat: 0.1,
    clearcoatRoughness: 0.3,
  },
  MAT_ISLAND_CLIFF: {
    color: ['#4f628a', '#10182d'],
    emissive: ['#3e527a', '#0b1224'],
    emissiveIntensity: [0.02, 0.03],
    envIntensity: [0.58, 0.5],
    roughness: 0.8,
    metalness: 0.06,
    clearcoat: 0.04,
    clearcoatRoughness: 0.42,
  },
  MAT_TREE_BARK: {
    color: ['#52364c', '#432b46'],
    emissive: ['#3e273a', '#2d1c33'],
    emissiveIntensity: [0.02, 0.08],
    envIntensity: [0.54, 0.64],
    roughness: 0.78,
    metalness: 0.02,
    clearcoat: 0.05,
    clearcoatRoughness: 0.45,
  },
  MAT_WATER_MIRROR: {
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
    clearcoat: 0.5,
    clearcoatRoughness: 0.14,
  },
  MAT_EMISSIVE_TRIM: {
    color: ['#ffa0cb', '#ffafd6'],
    emissive: ['#ff84be', '#ff82bc'],
    emissiveIntensity: [0.52, 1.6],
    envIntensity: [0.9, 1.05],
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  },
  MAT_SAKURA_BLOSSOM_LIGHT: {
    color: ['#ffd4e6', '#f6bedc'],
    emissive: ['#ffbedb', '#e892c2'],
    emissiveIntensity: [0.12, 0.36],
    envIntensity: [0.52, 0.62],
    roughness: 0.58,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.38,
    sheen: 0.45,
    sheenRoughness: 0.55,
    sheenColor: ['#ffe8f3', '#ffacd8'],
  },
  MAT_SAKURA_BLOSSOM_MID: {
    color: ['#ff9ac6', '#e47eb3'],
    emissive: ['#f57ab2', '#cb5f98'],
    emissiveIntensity: [0.08, 0.28],
    envIntensity: [0.5, 0.6],
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.06,
    clearcoatRoughness: 0.4,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: ['#ffc4df', '#f28cc2'],
  },
  MAT_SAKURA_BLOSSOM_DEEP: {
    color: ['#df5c8c', '#c65286'],
    emissive: ['#c84776', '#a83c6e'],
    emissiveIntensity: [0.04, 0.22],
    envIntensity: [0.55, 0.68],
    roughness: 0.58,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.34,
    sheen: 0.28,
    sheenRoughness: 0.55,
    sheenColor: ['#f288b0', '#e06ea2'],
  },
};

export function resolveWorldSlotKey(
  rawName: string,
  worldPalette: boolean,
): string | null {
  const upper = rawName.trim().toUpperCase();
  if (!upper) return null;
  const base = upper.replace(/\.\d+$/, '');
  if (base === 'MAT_EMISSIVE_TRIM' && !worldPalette) {
    return null;
  }
  return base in WORLD_SLOT_PROFILES ? base : null;
}

export function createWorldSlotBinding(
  slotKey: string,
  material: THREE.MeshPhysicalMaterial,
): WorldSlotBinding {
  const p = WORLD_SLOT_PROFILES[slotKey];
  material.roughness = p.roughness;
  material.metalness = p.metalness;
  material.clearcoat = p.clearcoat;
  material.clearcoatRoughness = p.clearcoatRoughness;
  if (p.ior !== undefined) material.ior = p.ior;
  material.transparent = Boolean(p.transparent);
  if (p.depthWrite !== undefined) material.depthWrite = p.depthWrite;
  if (p.sheen !== undefined) {
    material.sheen = p.sheen;
    material.sheenRoughness = p.sheenRoughness ?? 0.55;
  }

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
    lightSheen: p.sheenColor ? new THREE.Color(p.sheenColor[0]) : null,
    darkSheen: p.sheenColor ? new THREE.Color(p.sheenColor[1]) : null,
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
    if (item.lightSheen && item.darkSheen) {
      item.material.sheenColor.copy(item.lightSheen).lerp(item.darkSheen, mix);
    }
  }
}
