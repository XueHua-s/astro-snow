import * as THREE from 'three';
import {
  SCENE_THEME_PALETTES,
  type Vec3Tuple,
} from '@/lib/projects/scene-theme';

export interface AccentPointLightSpec {
  readonly key: 'sakura' | 'cyan' | 'torii' | 'lantern' | 'under';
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
 * Lean 3-point sanctuary fill rig (sakura wrap, sky wrap, and warm Torii
 * lantern glow) paired with hemisphere ground-bounce so cliffs and canopies
 * stay vivid at minimal per-pixel PBR shader cost.
 */
export const SANCTUARY_POINT_LIGHTS: readonly AccentPointLightSpec[] = [
  {
    key: 'sakura',
    position: [-9.5, 6.2, 5.2],
    colors: [light.sakuraFillColor, dark.sakuraFillColor],
    intensities: [light.sakuraFillIntensity, dark.sakuraFillIntensity],
    distance: 34,
    decay: 1.35,
  },
  {
    key: 'cyan',
    position: [9.5, 5.6, -5.8],
    colors: [light.cyanFillColor, dark.cyanFillColor],
    intensities: [light.cyanFillIntensity, dark.cyanFillIntensity],
    distance: 34,
    decay: 1.35,
  },
  {
    key: 'torii',
    position: [0, 3.3, -7.2],
    colors: ['#fff4e4', '#ffd08e'],
    intensities: [0.32, 2.55],
    distance: 20,
    decay: 1.45,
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
  intensities: readonly [number, number],
  mix: number,
): void {
  if (!target) return;
  target.color.copy(colors[0]).lerp(colors[1], mix);
  target.intensity = THREE.MathUtils.lerp(intensities[0], intensities[1], mix);
}

export function syncSceneLightingRig(
  refs: SceneRigRefs,
  pairs: RigColorPairs,
  mix: number,
): void {
  lerpLight(
    refs.ambient,
    pairs.amb,
    [light.ambientIntensity, dark.ambientIntensity],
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
    [light.keyLightIntensity, dark.keyLightIntensity],
    mix,
  );
  lerpLight(
    refs.rim,
    pairs.rim,
    [light.rimLightIntensity, dark.rimLightIntensity],
    mix,
  );
  for (let i = 0; i < SANCTUARY_POINT_LIGHTS.length; i += 1) {
    lerpLight(
      refs.points[i] ?? null,
      pairs.points[i],
      SANCTUARY_POINT_LIGHTS[i].intensities,
      mix,
    );
  }
  refs.fog.color.copy(pairs.fog[0]).lerp(pairs.fog[1], mix);
  refs.fog.near = THREE.MathUtils.lerp(light.fogNear, dark.fogNear, mix);
  refs.fog.far = THREE.MathUtils.lerp(light.fogFar, dark.fogFar, mix);
}
