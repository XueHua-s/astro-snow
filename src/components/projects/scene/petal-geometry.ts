import * as THREE from 'three';
import { createSeededRandom } from '@/lib/projects/scene-theme';

export interface PetalSeed {
  angle: number;
  radius: number;
  yOffset: number;
  fallSpeed: number;
  swirlSpeed: number;
  swayRadius: number;
  tumbleX: number;
  tumbleY: number;
  tumbleZ: number;
  phase: number;
  baseScale: number;
  colorIndex: number;
}

export interface MoteSeed {
  angle: number;
  radius: number;
  yOffset: number;
  riseSpeed: number;
  orbitSpeed: number;
  phase: number;
  baseScale: number;
  colorIndex: number;
}

export const PETAL_FIELD_BOUNDS = {
  yMin: -1.8,
  yMax: 10.6,
  ySpan: 12.4,
  moteYMin: 0.25,
  moteYMax: 4.6,
  moteYSpan: 4.35,
  cameraExcludeMin: 4.5,
  cameraExcludeFadeEnd: 6.2,
} as const;

/**
 * Builds a subtly cupped 3D sakura petal geometry (arched cross-section and
 * notched upper tip) so petals catch specular rim light instead of looking flat.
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
      angle: rand() * Math.PI * 2,
      radius: 1.5 + rand() * 10.6,
      yOffset: rand() * PETAL_FIELD_BOUNDS.ySpan,
      fallSpeed: 0.34 + rand() * 0.52,
      swirlSpeed: (rand() > 0.5 ? 1 : -1) * (0.05 + rand() * 0.12),
      swayRadius: 0.22 + rand() * 0.58,
      tumbleX: (rand() - 0.5) * 1.8,
      tumbleY: (rand() - 0.5) * 1.6,
      tumbleZ: (rand() - 0.5) * 1.4,
      phase: rand() * Math.PI * 2,
      baseScale: 0.62 + rand() * 0.72,
      colorIndex: i % 3,
    });
  }
  return items;
}

export function createMoteSeeds(count: number): MoteSeed[] {
  const rand = createSeededRandom(202609);
  const items: MoteSeed[] = [];
  for (let i = 0; i < count; i += 1) {
    items.push({
      angle: rand() * Math.PI * 2,
      radius: 0.9 + rand() * 7.4,
      yOffset: rand() * PETAL_FIELD_BOUNDS.moteYSpan,
      riseSpeed: 0.16 + rand() * 0.28,
      orbitSpeed: (rand() > 0.5 ? 1 : -1) * (0.04 + rand() * 0.08),
      phase: rand() * Math.PI * 2,
      baseScale: 0.72 + rand() * 0.72,
      colorIndex: i % 3,
    });
  }
  return items;
}
