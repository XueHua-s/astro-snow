import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createFresnelMaterial,
  createSelectionBeamMaterial,
} from './fresnel-shader';

export interface ExhibitMaterialSet {
  readonly bodyMaterial: THREE.MeshPhysicalMaterial;
  readonly accentMaterial: THREE.MeshPhysicalMaterial;
  readonly plinthMaterial: THREE.MeshPhysicalMaterial;
  readonly haloMaterial: THREE.MeshBasicMaterial;
  readonly fresnelMaterial: THREE.ShaderMaterial;
  readonly beamMaterial: THREE.ShaderMaterial;
  readonly baseAccent: THREE.Color;
  readonly lightCore: THREE.Color;
  readonly darkCore: THREE.Color;
  readonly lightPlinth: THREE.Color;
  readonly darkPlinth: THREE.Color;
  readonly lightEdge: THREE.Color;
  readonly darkEdge: THREE.Color;
  readonly lightFog: THREE.Color;
  readonly darkFog: THREE.Color;
  readonly tempFog: THREE.Color;
}

/**
 * Creates opaque clearcoat physical materials for procedural exhibits and
 * fallback sculptures (removing transparent Z-sort muddiness on solid bodies).
 */
export function createExhibitMaterials(
  accentColor: string,
  isHero: boolean,
  initialMix: number,
): ExhibitMaterialSet {
  const safeAccent = accentColor || '#e9536a';
  const complement = isHero ? '#80dbff' : '#ffafd9';

  return {
    bodyMaterial: new THREE.MeshPhysicalMaterial({
      color: SCENE_THEME_PALETTES.light.crystalCore,
      emissive: safeAccent,
      emissiveIntensity: 0.16,
      roughness: 0.18,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.0,
      flatShading: true,
      transparent: false,
    }),
    accentMaterial: new THREE.MeshPhysicalMaterial({
      color: safeAccent,
      emissive: safeAccent,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.42,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.15,
      flatShading: true,
      transparent: false,
    }),
    plinthMaterial: new THREE.MeshPhysicalMaterial({
      color: SCENE_THEME_PALETTES.light.porcelainColor,
      emissive: SCENE_THEME_PALETTES.light.stageEdge,
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.95,
      transparent: false,
    }),
    haloMaterial: new THREE.MeshBasicMaterial({
      color: safeAccent,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    fresnelMaterial: createFresnelMaterial({
      colorA: safeAccent,
      colorB: complement,
      initialThemeMix: initialMix,
      opacity: isHero ? 0.82 : 0.72,
    }),
    beamMaterial: createSelectionBeamMaterial(safeAccent, initialMix),
    baseAccent: new THREE.Color(safeAccent),
    lightCore: new THREE.Color(SCENE_THEME_PALETTES.light.crystalCore),
    darkCore: new THREE.Color(SCENE_THEME_PALETTES.dark.crystalCore),
    lightPlinth: new THREE.Color(SCENE_THEME_PALETTES.light.porcelainColor),
    darkPlinth: new THREE.Color(SCENE_THEME_PALETTES.dark.porcelainColor),
    lightEdge: new THREE.Color(SCENE_THEME_PALETTES.light.stageEdge),
    darkEdge: new THREE.Color(SCENE_THEME_PALETTES.dark.stageEdge),
    lightFog: new THREE.Color(SCENE_THEME_PALETTES.light.fogColor),
    darkFog: new THREE.Color(SCENE_THEME_PALETTES.dark.fogColor),
    tempFog: new THREE.Color(),
  };
}

export function syncExhibitTheme(
  materials: ExhibitMaterialSet,
  mix: number,
  dim = 1,
): void {
  const dimTint = (1 - dim) * 0.35;
  materials.tempFog.copy(materials.lightFog).lerp(materials.darkFog, mix);

  materials.fresnelMaterial.uniforms.uThemeMix.value = mix;
  materials.beamMaterial.uniforms.uThemeMix.value = mix;

  materials.bodyMaterial.color
    .copy(materials.lightCore)
    .lerp(materials.darkCore, mix)
    .lerp(materials.tempFog, dimTint);
  materials.bodyMaterial.envMapIntensity = THREE.MathUtils.lerp(
    0.95,
    1.15,
    mix,
  );

  materials.accentMaterial.color
    .copy(materials.baseAccent)
    .lerp(materials.tempFog, dimTint);
  materials.accentMaterial.envMapIntensity = THREE.MathUtils.lerp(
    1.05,
    1.28,
    mix,
  );

  materials.plinthMaterial.color
    .copy(materials.lightPlinth)
    .lerp(materials.darkPlinth, mix)
    .lerp(materials.tempFog, dimTint * 0.65);
  materials.plinthMaterial.emissive
    .copy(materials.lightEdge)
    .lerp(materials.darkEdge, mix);
  materials.plinthMaterial.envMapIntensity = THREE.MathUtils.lerp(
    0.9,
    1.12,
    mix,
  );
}

export function disposeExhibitMaterials(materials: ExhibitMaterialSet): void {
  materials.bodyMaterial.dispose();
  materials.accentMaterial.dispose();
  materials.plinthMaterial.dispose();
  materials.haloMaterial.dispose();
  materials.fresnelMaterial.dispose();
  materials.beamMaterial.dispose();
}
