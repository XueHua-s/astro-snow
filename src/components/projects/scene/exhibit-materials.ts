import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createFresnelMaterial,
  createSelectionBeamMaterial,
} from './fresnel-shader';

export interface ExhibitMaterialSet {
  readonly bodyMaterial: THREE.MeshStandardMaterial;
  readonly accentMaterial: THREE.MeshStandardMaterial;
  readonly plinthMaterial: THREE.MeshStandardMaterial;
  readonly haloMaterial: THREE.MeshBasicMaterial;
  readonly fresnelMaterial: THREE.ShaderMaterial;
  readonly beamMaterial: THREE.ShaderMaterial;
  readonly lightCore: THREE.Color;
  readonly darkCore: THREE.Color;
  readonly lightPlinth: THREE.Color;
  readonly darkPlinth: THREE.Color;
  readonly lightEdge: THREE.Color;
  readonly darkEdge: THREE.Color;
}

export function createExhibitMaterials(
  accentColor: string,
  isHero: boolean,
  initialMix: number,
): ExhibitMaterialSet {
  const safeAccent = accentColor || '#e9536a';
  const complement = isHero ? '#80dbff' : '#ffafd9';

  return {
    bodyMaterial: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: safeAccent,
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.18,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }),
    accentMaterial: new THREE.MeshStandardMaterial({
      color: safeAccent,
      emissive: safeAccent,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.34,
      flatShading: true,
      transparent: true,
      opacity: 0.94,
    }),
    plinthMaterial: new THREE.MeshStandardMaterial({
      color: SCENE_THEME_PALETTES.light.stageBase,
      emissive: SCENE_THEME_PALETTES.light.stageEdge,
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.16,
      transparent: true,
      opacity: 0.92,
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
      opacity: isHero ? 0.88 : 0.78,
    }),
    beamMaterial: createSelectionBeamMaterial(safeAccent),
    lightCore: new THREE.Color(SCENE_THEME_PALETTES.light.crystalCore),
    darkCore: new THREE.Color(SCENE_THEME_PALETTES.dark.crystalCore),
    lightPlinth: new THREE.Color(SCENE_THEME_PALETTES.light.stageBase),
    darkPlinth: new THREE.Color(SCENE_THEME_PALETTES.dark.stageBase),
    lightEdge: new THREE.Color(SCENE_THEME_PALETTES.light.stageEdge),
    darkEdge: new THREE.Color(SCENE_THEME_PALETTES.dark.stageEdge),
  };
}

export function syncExhibitTheme(
  materials: ExhibitMaterialSet,
  mix: number,
): void {
  materials.fresnelMaterial.uniforms.uThemeMix.value = mix;
  materials.bodyMaterial.color
    .copy(materials.lightCore)
    .lerp(materials.darkCore, mix);
  materials.plinthMaterial.color
    .copy(materials.lightPlinth)
    .lerp(materials.darkPlinth, mix);
  materials.plinthMaterial.emissive
    .copy(materials.lightEdge)
    .lerp(materials.darkEdge, mix);
}

export function disposeExhibitMaterials(materials: ExhibitMaterialSet): void {
  materials.bodyMaterial.dispose();
  materials.accentMaterial.dispose();
  materials.plinthMaterial.dispose();
  materials.haloMaterial.dispose();
  materials.fresnelMaterial.dispose();
  materials.beamMaterial.dispose();
}
