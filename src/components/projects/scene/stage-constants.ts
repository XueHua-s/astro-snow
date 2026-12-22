import type { ProjectTier, StageExhibitOrigin } from '@/types/projects';

export type Vec3Tuple = readonly [number, number, number];

export interface CameraPreset {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

export interface StageExhibitPlacement {
  readonly exhibitId: string;
  readonly origin: StageExhibitOrigin;
  readonly tier: ProjectTier;
  readonly position: Vec3Tuple;
  readonly sculpturePosition: Vec3Tuple;
  readonly pinAnchor: Vec3Tuple;
  readonly iconBaseY: number;
  readonly rotationY: number;
  readonly pedestalRadius: number;
  readonly pedestalHeight: number;
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

export const CLICK_DRAG_THRESHOLD_PX = 6;
export const EXHIBIT_ICON_HEIGHT = 1.25;

export const STAGE_CAMERA_FOV = {
  desktop: 35,
  mobile: 40,
} as const;

// Exact camera presets from Inazuma Sakura Shrine v3 layout (shrine_layout.json):
// frames Grand Vermilion Torii, Central Shrine pavilion, Koi Pond, sacred
// sakura grove, and all 9 exhibit pedestals with clean sky headroom.
export const OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 7.65, 20.8],
  target: [0, 1.48, -0.7],
};

export const MOBILE_OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 9.6, 25.4],
  target: [0, 1.48, -0.7],
};

export const SHRINE_LANDMARKS = {
  centralShrine: {
    position: [0, 1.24, -2.35] as Vec3Tuple,
    width: 3.4,
    depth: 2.55,
    height: 3.22,
  },
  grandTorii: {
    position: [0, -0.62, 5.75] as Vec3Tuple,
    pillarHalfSpan: 1.46,
    kasagiHalfSpan: 1.94,
    height: 2.75,
  },
  koiPond: {
    center: [-5.55, 0.42, 1.25] as Vec3Tuple,
    radiusX: 2.15,
    radiusZ: 1.48,
    waterSurfaceY: 0.42,
  },
  emaRack: {
    position: [-9.5, 0.78, -4.95] as Vec3Tuple,
    yaw: 0.42,
  },
} as const;

export const STAGE_RADII = {
  skyDomeRadius: 115,
  courtyardCenterZ: -0.7,
  heroArc: 5.5,
  outerOrbitRing: 8.6,
  waterSurfaceY: SHRINE_LANDMARKS.koiPond.waterSurfaceY,
} as const;
