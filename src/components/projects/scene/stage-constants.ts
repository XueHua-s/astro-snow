import type { ProjectTier, StageExhibitOrigin } from '@/types/projects';

export type Vec3Tuple = readonly [number, number, number];

export interface CameraPreset {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

export interface ExhibitPlacement {
  readonly projectId: string;
  readonly tier: ProjectTier;
  readonly position: Vec3Tuple;
  readonly sculpturePosition: Vec3Tuple;
  readonly pinAnchor: Vec3Tuple;
  readonly rotationY: number;
  readonly pedestalRadius: number;
  readonly pedestalHeight: number;
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

export interface StageExhibitPlacement extends ExhibitPlacement {
  readonly exhibitId: string;
  readonly origin: StageExhibitOrigin;
  readonly iconBaseY: number;
  readonly crownBoost: number;
}

export interface StagePillarPlacement {
  readonly position: Vec3Tuple;
  readonly rotationY: number;
  readonly scale: number;
}

export const STAGE_CAMERA_FOV = {
  desktop: 34,
  mobile: 38,
} as const;

export const OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 6.6, 14.4],
  target: [0, 1.15, 0.1],
};

export const MOBILE_OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 8.2, 18.6],
  target: [0, 1.05, 0.15],
};

export const STAGE_RADII = {
  heroArc: 4.85,
  heroArcZOffset: 0.35,
  heroTerraceBaseY: 0.42,
  heroSanctuaryRing: 5.75,
  outerOrbitRing: 7.35,
  floorRadius: 11.4,
} as const;

export const STAGE_CENTERPIECE_POSITION: Vec3Tuple = [
  0,
  STAGE_RADII.heroTerraceBaseY,
  STAGE_RADII.heroArcZOffset,
];

export const STAGE_ARCH_PILLARS: readonly StagePillarPlacement[] = [
  { position: [-4.0, 0, -7.8], rotationY: 0.46, scale: 1 },
  { position: [4.0, 0, -7.8], rotationY: -0.46, scale: 1 },
  { position: [-8.5, 0, -4.5], rotationY: 1.02, scale: 0.94 },
  { position: [8.5, 0, -4.5], rotationY: -1.02, scale: 0.94 },
];
