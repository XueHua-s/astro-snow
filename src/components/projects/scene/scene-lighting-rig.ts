import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import type { Vec3Tuple } from './stage-constants';

export interface AccentPointLightSpec {
  readonly key: 'shrine' | 'torii' | 'pond' | 'east';
  readonly position: Vec3Tuple;
  readonly colors: readonly [light: string, dark: string];
  readonly intensities: readonly [light: number, dark: number];
  readonly distance: number;
  readonly decay: number;
}

export interface RigColorPairs {
  readonly amb: readonly [THREE.Color, THREE.Color];
  readonly sky: readonly [THREE.Color, THREE.Color];
  readonly gnd: readonly [THREE.Color, THREE.Color];
  readonly key: readonly [THREE.Color, THREE.Color];
  readonly rim: readonly [THREE.Color, THREE.Color];
  readonly fog: readonly [THREE.Color, THREE.Color];
  readonly points: readonly (readonly [THREE.Color, THREE.Color])[];
}

export interface SceneRigRefs {
  readonly ambient: THREE.AmbientLight | null;
  readonly hemi: THREE.HemisphereLight | null;
  readonly key: THREE.DirectionalLight | null;
  readonly rim: THREE.DirectionalLight | null;
  readonly points: readonly (THREE.PointLight | null)[];
  readonly fog: THREE.Fog;
}

const { light, dark } = SCENE_THEME_PALETTES;

/**
 * Inazuma Sakura Shrine 4-point festival lighting rig:
 * - Soft daylight bounce across the courtyard, pond, and sakura groves
 * - Rich warm amber festival pools around the Central Shrine shoji/chochin,
 *   Grand Vermilion Torii lanterns, Koi Pond, and East terrace in Night Mode.
 */
export const SANCTUARY_POINT_LIGHTS: readonly AccentPointLightSpec[] = [
  {
    key: 'shrine',
    position: [0, 2.75, -0.85],
    colors: ['#ffe6c2', '#ffaa44'],
    intensities: [0.65, 16.0],
    distance: 16,
    decay: 1.45,
  },
  {
    key: 'torii',
    position: [0, 1.55, 5.4],
    colors: ['#ffeed8', '#ffb352'],
    intensities: [0.4, 10.5],
    distance: 15,
    decay: 1.5,
  },
  {
    key: 'pond',
    position: [-5.6, 2.2, 1.2],
    colors: ['#b8e4ff', '#ffbe6c'],
    intensities: [0.55, 5.5],
    distance: 15,
    decay: 1.5,
  },
  {
    key: 'east',
    position: [4.6, 2.6, 1.5],
    colors: ['#ffe0ef', '#ffba72'],
    intensities: [0.45, 4.2],
    distance: 15,
    decay: 1.5,
  },
];

function colorPair(a: string, b: string): readonly [THREE.Color, THREE.Color] {
  return [new THREE.Color(a), new THREE.Color(b)] as const;
}

export function createRigColorPairs(): RigColorPairs {
  return {
    amb: colorPair(light.ambientColor, dark.ambientColor),
    sky: colorPair(light.hemiSkyColor, dark.hemiSkyColor),
    gnd: colorPair(light.hemiGroundColor, dark.hemiGroundColor),
    key: colorPair(light.keyLightColor, dark.keyLightColor),
    rim: colorPair(light.rimLightColor, dark.rimLightColor),
    fog: colorPair(light.fogColor, dark.fogColor),
    points: SANCTUARY_POINT_LIGHTS.map((item) =>
      colorPair(item.colors[0], item.colors[1]),
    ),
  };
}

function lerpLight(
  target: THREE.Light | null,
  colors: readonly [THREE.Color, THREE.Color],
  lightIntensity: number,
  darkIntensity: number,
  mix: number,
): void {
  if (!target) return;
  target.color.copy(colors[0]).lerp(colors[1], mix);
  target.intensity = THREE.MathUtils.lerp(lightIntensity, darkIntensity, mix);
}

export function syncSceneLightingRig(
  refs: SceneRigRefs,
  pairs: RigColorPairs,
  mix: number,
): void {
  lerpLight(
    refs.ambient,
    pairs.amb,
    light.ambientIntensity,
    dark.ambientIntensity,
    mix,
  );
  if (refs.hemi) {
    refs.hemi.color.copy(pairs.sky[0]).lerp(pairs.sky[1], mix);
    refs.hemi.groundColor.copy(pairs.gnd[0]).lerp(pairs.gnd[1], mix);
    refs.hemi.intensity = THREE.MathUtils.lerp(
      light.hemiIntensity,
      dark.hemiIntensity,
      mix,
    );
  }
  lerpLight(
    refs.key,
    pairs.key,
    light.keyLightIntensity,
    dark.keyLightIntensity,
    mix,
  );
  if (refs.key?.shadow) {
    refs.key.shadow.intensity = THREE.MathUtils.lerp(1.0, 0.78, mix);
  }
  lerpLight(
    refs.rim,
    pairs.rim,
    light.rimLightIntensity,
    dark.rimLightIntensity,
    mix,
  );
  for (let i = 0; i < SANCTUARY_POINT_LIGHTS.length; i += 1) {
    const intensities = SANCTUARY_POINT_LIGHTS[i].intensities;
    lerpLight(
      refs.points[i] ?? null,
      pairs.points[i],
      intensities[0],
      intensities[1],
      mix,
    );
  }
  refs.fog.color.copy(pairs.fog[0]).lerp(pairs.fog[1], mix);
  refs.fog.near = THREE.MathUtils.lerp(light.fogNear, dark.fogNear, mix);
  refs.fog.far = THREE.MathUtils.lerp(light.fogFar, dark.fogFar, mix);
}
