import type { ProjectTier, StageExhibitOrigin } from '@/types/projects';

export type Vec3Tuple = readonly [number, number, number];

export interface CameraPreset {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

export interface StageExhibitPlacement {
  readonly exhibitId: string;
  readonly projectId: string;
  readonly origin: StageExhibitOrigin;
  readonly tier: ProjectTier;
  readonly position: Vec3Tuple;
  readonly sculpturePosition: Vec3Tuple;
  readonly pinAnchor: Vec3Tuple;
  readonly iconBaseY: number;
  readonly crownBoost: number;
  readonly rotationY: number;
  readonly pedestalRadius: number;
  readonly pedestalHeight: number;
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

export const STAGE_CAMERA_FOV = {
  desktop: 35,
  mobile: 40,
} as const;

// Calibrated against exact world-island.glb + world-flora.glb bounds
// (Y in [-2.58, 4.55], X in [-9.60, 9.68]) so cliffs stay above StageDock
// and the Torii + billowing sakura crowns retain balanced sky margin.
export const OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 7.1, 16.4],
  target: [0, 0.52, -0.45],
};

export const MOBILE_OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 9.0, 22.4],
  target: [0, 0.52, -0.45],
};

export const STAGE_RADII = {
  heroArc: 4.85,
  heroArcZOffset: 0.35,
  heroTerraceBaseY: 0.42,
  outerOrbitRing: 7.35,
  cloudSeaRadius: 26,
  cloudSeaY: -3.6,
  waterSurfaceY: 0.372,
  waterDaisRadius: 1.34,
  waterOuterRadius: 2.22,
} as const;

export const STAGE_CENTERPIECE_POSITION: Vec3Tuple = [
  0,
  STAGE_RADII.heroTerraceBaseY,
  STAGE_RADII.heroArcZOffset,
];
