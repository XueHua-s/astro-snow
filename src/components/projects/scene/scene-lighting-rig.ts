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
 * 5-point sanctuary fill rig pairing cool sky/sakura wrap with subtle Torii
 * lantern warmth, front step lantern glow, and underside cliff crystal bounce.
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
    position: [0, 2.8, -7.6],
    colors: ['#fff2e2', '#ffc88a'],
    intensities: [0.25, 2.2],
    distance: 12,
    decay: 1.55,
  },
  {
    key: 'lantern',
    position: [0, 1.8, 4.4],
    colors: ['#fff0d8', '#ffbe73'],
    intensities: [0.16, 1.8],
    distance: 12,
    decay: 1.55,
  },
  {
    key: 'under',
    position: [0, -2.8, 2.4],
    colors: ['#9ad8ff', '#4ec8ff'],
    intensities: [0.85, 1.5],
    distance: 16,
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
