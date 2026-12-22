import * as THREE from 'three';
import { createSeededRandom } from '@/lib/projects/scene-theme';
import { SHRINE_LANDMARKS } from './stage-constants';

export interface PetalSeed {
  startX: number;
  startZ: number;
  yOffset: number;
  fallSpeed: number;
  driftX: number;
  driftZ: number;
  swayAmp: number;
  tumbleX: number;
  tumbleY: number;
  tumbleZ: number;
  phase: number;
  baseScale: number;
  colorIndex: number;
}

export interface FireflySeed {
  anchorX: number;
  anchorZ: number;
  radius: number;
  yBase: number;
  bobAmp: number;
  bobSpeed: number;
  orbitSpeed: number;
  pulseSpeed: number;
  phase: number;
  baseScale: number;
  colorIndex: number;
}

export const PETAL_FIELD_BOUNDS = {
  yMin: 0.25,
  yMax: 10.25,
  ySpan: 10.0,
  xSpan: 28,
  zSpan: 24,
  cameraExcludeMin: 6.2,
  cameraExcludeFadeEnd: 9.0,
  fireflyCameraExcludeMin: 3.0,
  fireflyCameraExcludeFadeEnd: 4.8,
} as const;

const FIREFLY_CLUSTERS: readonly (readonly [number, number, number, number])[] =
  [
    // [centerX, centerZ, radius, minY]
    [
      SHRINE_LANDMARKS.koiPond.center[0],
      SHRINE_LANDMARKS.koiPond.center[2],
      3.4,
      0.7,
    ],
    [
      SHRINE_LANDMARKS.centralShrine.position[0],
      SHRINE_LANDMARKS.centralShrine.position[2],
      4.8,
      1.35,
    ],
    [
      SHRINE_LANDMARKS.grandTorii.position[0],
      SHRINE_LANDMARKS.grandTorii.position[2],
      4.4,
      0.55,
    ],
    [7.2, -1.2, 4.2, 0.85],
    [-8.6, -2.5, 4.0, 0.9],
  ];

/**
 * Builds a subtly cupped 3D sakura petal geometry (arched cross-section and
 * notched upper tip) so petals catch warm sunlight and moonlight rim cleanly.
 */
export function createCuppedSakuraPetalGeometry(): THREE.BufferGeometry {
  const vertices = new Float32Array([
    0, -0.145, 0.014, 0.095, -0.04, 0.032, -0.095, -0.04, 0.032, 0, 0.0, -0.014,
    0.105, 0.075, 0.028, -0.105, 0.075, 0.028, 0.046, 0.142, 0.018, -0.046,
    0.142, 0.018, 0, 0.094, 0.004,
  ]);
  const indices = [
    0, 1, 3, 0, 3, 2, 1, 4, 3, 2, 3, 5, 4, 6, 8, 4, 8, 3, 5, 8, 7, 5, 3, 8,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createPetalSeeds(count: number): PetalSeed[] {
  const rand = createSeededRandom(202605);
  const items: PetalSeed[] = [];
  for (let i = 0; i < count; i += 1) {
    items.push({
      startX: (rand() - 0.5) * PETAL_FIELD_BOUNDS.xSpan,
      startZ: (rand() - 0.5) * PETAL_FIELD_BOUNDS.zSpan - 1.5,
      yOffset: rand() * PETAL_FIELD_BOUNDS.ySpan,
      fallSpeed: 0.36 + rand() * 0.44,
      driftX: 0.52 + rand() * 0.65,
      driftZ: 0.18 + rand() * 0.32,
      swayAmp: 0.25 + rand() * 0.52,
      tumbleX: (rand() - 0.5) * 2.1,
      tumbleY: (rand() - 0.5) * 1.8,
      tumbleZ: (rand() - 0.5) * 1.6,
      phase: rand() * Math.PI * 2,
      baseScale: 0.42 + rand() * 0.44,
      colorIndex: i % 3,
    });
  }
  return items;
}

export function createFireflySeeds(count: number): FireflySeed[] {
  const rand = createSeededRandom(202609);
  const items: FireflySeed[] = [];
  for (let i = 0; i < count; i += 1) {
    const cluster = FIREFLY_CLUSTERS[i % FIREFLY_CLUSTERS.length];
    items.push({
      anchorX: cluster[0],
      anchorZ: cluster[1],
      radius: 0.45 + rand() * cluster[2],
      yBase: cluster[3] + rand() * 2.35,
      bobAmp: 0.16 + rand() * 0.36,
      bobSpeed: 0.75 + rand() * 0.95,
      orbitSpeed: (rand() > 0.5 ? 1 : -1) * (0.08 + rand() * 0.16),
      pulseSpeed: 1.8 + rand() * 2.4,
      phase: rand() * Math.PI * 2,
      baseScale: 0.78 + rand() * 0.72,
      colorIndex: i % 3,
    });
  }
  return items;
}
