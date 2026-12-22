import * as THREE from 'three';
import {
  applyGlbMeshShadowFlags,
  createAnimeSlotMaterial,
  resolveAnimeSlotKey,
} from './anime-toon-materials';
import {
  ARTWORK_WHITE,
  LIGHT_PORCELAIN,
  syncGlbMaterialBindings,
  type GlbMaterialBindings,
} from './glb-material-sync';

export {
  disposeGlbMaterialBindings,
  syncGlbMaterialBindings,
  type GlbEmissiveBinding,
  type GlbEnamelBinding,
  type GlbMaterialBindings,
} from './glb-material-sync';

export interface UpgradeGlbMaterialsOptions {
  accentColor?: string;
  initialMix: number;
  overrideEmissiveWithAccent?: boolean;
  worldPalette?: boolean;
  pedestalStyle?: boolean;
}

const { clamp } = THREE.MathUtils;

function classifySlot(name: string): string {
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
  if (src.map) src.map.anisotropy = Math.max(src.map.anisotropy || 1, 4);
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

  const slot = classifySlot(raw.name || '');
  const accent = new THREE.Color(options.accentColor || '#e9536a');
  const translucent = src.transparent && src.opacity < 0.94;
  let mat: THREE.MeshPhysicalMaterial;

  if (slot === 'artwork' || (slot === 'default' && Boolean(src.map))) {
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
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      ior: 1.48,
      transparent: true,
      opacity: 0.8,
      envMapIntensity: 1.45,
    });
    bindings.crystals.push(mat);
  } else if (slot === 'emissive') {
    const useAcc =
      Boolean(options.overrideEmissiveWithAccent) ||
      src.emissive.r + src.emissive.g + src.emissive.b <= 0.08;
    const baseEmissive = useAcc ? accent.clone() : src.emissive.clone();
    const baseColor = options.overrideEmissiveWithAccent
      ? accent.clone()
      : src.color.clone();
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
      clearcoat: isEnamel ? 1 : isMetal ? 0.35 : 0.45,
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
    const hasVC = Boolean(
      (node.geometry as THREE.BufferGeometry | undefined)?.hasAttribute(
        'color',
      ),
    );
    const rawMat = node.material as THREE.Material | THREE.Material[];
    const toNext = (mat: THREE.Material) => {
      const id = rawIds.get(mat) ?? nextRawId++;
      rawIds.set(mat, id);
      const key = `${id}:${hasVC ? 1 : 0}`;
      let next = replaced.get(key);
      if (!next) {
        next = createUpgradedMaterial(mat, hasVC, options, bindings);
        replaced.set(key, next);
      }
      return next;
    };
    node.material = Array.isArray(rawMat) ? rawMat.map(toNext) : toNext(rawMat);
    applyGlbMeshShadowFlags(
      node,
      rawMat,
      Boolean(options.worldPalette),
      Boolean(options.pedestalStyle),
    );
  });

  syncGlbMaterialBindings(bindings, options.initialMix, 0, 0, 1, 0);
  return bindings;
}
