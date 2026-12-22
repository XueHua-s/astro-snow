import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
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

const { lerp } = THREE.MathUtils;
const { light, dark } = SCENE_THEME_PALETTES;
export const LIGHT_PORCELAIN = new THREE.Color(light.porcelainColor);
const DARK_PORCELAIN = new THREE.Color(dark.porcelainColor);
const LIGHT_EDGE = new THREE.Color(light.stageEdge);
const DARK_EDGE = new THREE.Color(dark.stageEdge);
const LIGHT_FOG = new THREE.Color(light.fogColor);
const DARK_FOG = new THREE.Color(dark.fogColor);
export const ARTWORK_WHITE = new THREE.Color(0xffffff);
const ARTWORK_DAY = new THREE.Color('#f4f2f6');
const ARTWORK_NIGHT = new THREE.Color('#d2d8ec');
const TEMP_FOG = new THREE.Color();

export function syncGlbMaterialBindings(
  bindings: GlbMaterialBindings,
  mix: number,
  hover = 0,
  selected = 0,
  dim = 1,
  time = 0,
): void {
  const dimTint = (1 - dim) * 0.35;
  const emissiveDim = lerp(0.15, 1, dim);
  TEMP_FOG.copy(LIGHT_FOG).lerp(DARK_FOG, mix);

  const metalEnv = lerp(1.15, 1.35, mix);
  const enamelEnv = lerp(0.95, 1.15, mix);
  const artworkEnv = lerp(0.38, 0.28, mix);
  const artEmissive =
    (lerp(0.05, 0.13, mix) + hover * 0.04 + selected * 0.05) * emissiveDim;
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
    mat.color
      .copy(ARTWORK_DAY)
      .lerp(ARTWORK_NIGHT, mix)
      .lerp(TEMP_FOG, dimTint * 0.55);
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
