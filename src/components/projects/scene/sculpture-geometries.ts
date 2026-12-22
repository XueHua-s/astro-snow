import * as THREE from 'three';

export const PRISM_SHARD_OFFSETS: readonly [number, number, number][] = [
  [0.95, 0.2, 0],
  [-0.95, -0.18, 0],
  [0.48, 0.38, 0.82],
  [-0.48, -0.34, 0.82],
  [0.48, -0.26, -0.82],
  [-0.48, 0.34, -0.82],
];

export const TOWER_SPIRES: readonly {
  x: number;
  z: number;
  height: number;
  accent: boolean;
}[] = [
  { x: -0.34, z: 0.14, height: 0.56, accent: false },
  { x: -0.16, z: -0.22, height: 0.92, accent: true },
  { x: 0.04, z: 0.02, height: 1.32, accent: true },
  { x: 0.28, z: -0.18, height: 0.78, accent: false },
  { x: 0.26, z: 0.24, height: 1.06, accent: false },
];

export const ORB_GEMS: readonly [number, number, number][] = [
  [0.86, 0.16, 0],
  [-0.43, -0.22, 0.74],
  [-0.43, 0.24, -0.74],
];

export interface SculptureGeometrySet {
  // Pedestal & spotlight geometry
  readonly heroPlinth: THREE.CylinderGeometry;
  readonly heroPlinthCap: THREE.CylinderGeometry;
  readonly showcasePlinth: THREE.CylinderGeometry;
  readonly showcasePlinthCap: THREE.CylinderGeometry;
  readonly plinthRing: THREE.TorusGeometry;
  readonly underShard: THREE.ConeGeometry;
  readonly selectionHalo: THREE.RingGeometry;
  readonly selectionBeam: THREE.CylinderGeometry;

  // 'prism' (fast-md5-web): faceted octahedron + dual rings + energy bits
  readonly prismCore: THREE.OctahedronGeometry;
  readonly prismAura: THREE.OctahedronGeometry;
  readonly prismOuterRing: THREE.TorusGeometry;
  readonly prismInnerRing: THREE.TorusGeometry;
  readonly microCrystal: THREE.OctahedronGeometry;

  // 'ribbons' (svg2lottie): luminous torus knot + diamond core + anchor ring
  readonly ribbonKnot: THREE.TorusKnotGeometry;
  readonly ribbonCore: THREE.OctahedronGeometry;
  readonly ribbonRing: THREE.TorusGeometry;

  // 'radar' (DroidXRay): rounded crystal device frame + holographic rings
  readonly radarFrame: THREE.ExtrudeGeometry;
  readonly radarScreen: THREE.PlaneGeometry;
  readonly radarOuterRing: THREE.TorusGeometry;
  readonly radarInnerRing: THREE.TorusGeometry;
  readonly radarBeacon: THREE.OctahedronGeometry;

  // 'towers' (dsh-bybit-ai-quant): hexagonal crystal spires + orbital data ring
  readonly towerSpire: THREE.CylinderGeometry;
  readonly towerBase: THREE.CylinderGeometry;
  readonly towerRing: THREE.TorusGeometry;
  readonly towerApex: THREE.OctahedronGeometry;

  // 'orb' (RaidenShinBoot): geodesic resonance sphere + stylized torii/crescent arcs
  readonly orbCore: THREE.IcosahedronGeometry;
  readonly orbAura: THREE.IcosahedronGeometry;
  readonly orbArc: THREE.TorusGeometry;
  readonly orbCrest: THREE.TorusGeometry;

  // 'monolith' (Showcase ring): sculpted tapered hexagonal quartz obelisk
  readonly monolithSpire: THREE.LatheGeometry;
  readonly monolithAura: THREE.LatheGeometry;
  readonly monolithRing: THREE.TorusGeometry;

  dispose(): void;
}

function createRoundedFrameGeometry(): THREE.ExtrudeGeometry {
  const width = 0.66;
  const height = 1.08;
  const radius = 0.12;
  const x = -width / 2;
  const y = -height / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.035,
  });
  geometry.center();
  return geometry;
}

function createObeliskGeometry(scale = 1): THREE.LatheGeometry {
  const profile = [
    new THREE.Vector2(0.001, -0.78 * scale),
    new THREE.Vector2(0.24 * scale, -0.44 * scale),
    new THREE.Vector2(0.32 * scale, -0.05 * scale),
    new THREE.Vector2(0.26 * scale, 0.46 * scale),
    new THREE.Vector2(0.14 * scale, 0.68 * scale),
    new THREE.Vector2(0.001, 0.88 * scale),
  ];
  const geometry = new THREE.LatheGeometry(profile, 6);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Allocates all shared procedural exhibit geometries once and exposes a single
 * dispose() hook so multiple sculptures reuse GPU buffers cleanly.
 */
export function createSculptureGeometrySet(): SculptureGeometrySet {
  const set = {
    heroPlinth: new THREE.CylinderGeometry(0.92, 1.06, 0.44, 24),
    heroPlinthCap: new THREE.CylinderGeometry(0.84, 0.92, 0.14, 24),
    showcasePlinth: new THREE.CylinderGeometry(0.74, 0.86, 0.36, 24),
    showcasePlinthCap: new THREE.CylinderGeometry(0.66, 0.74, 0.12, 24),
    plinthRing: new THREE.TorusGeometry(0.94, 0.026, 12, 48),
    underShard: new THREE.ConeGeometry(0.46, 0.68, 6),
    selectionHalo: new THREE.RingGeometry(1.08, 1.24, 48),
    selectionBeam: new THREE.CylinderGeometry(0.76, 1.08, 2.8, 32, 1, true),

    prismCore: new THREE.OctahedronGeometry(0.62, 0),
    prismAura: new THREE.OctahedronGeometry(0.76, 0),
    prismOuterRing: new THREE.TorusGeometry(0.92, 0.026, 12, 56),
    prismInnerRing: new THREE.TorusGeometry(0.74, 0.02, 10, 48),
    microCrystal: new THREE.OctahedronGeometry(0.105, 0),

    ribbonKnot: new THREE.TorusKnotGeometry(0.47, 0.11, 96, 16, 2, 3),
    ribbonCore: new THREE.OctahedronGeometry(0.26, 0),
    ribbonRing: new THREE.TorusGeometry(0.82, 0.018, 10, 48),

    radarFrame: createRoundedFrameGeometry(),
    radarScreen: new THREE.PlaneGeometry(0.54, 0.94),
    radarOuterRing: new THREE.TorusGeometry(0.84, 0.022, 12, 56),
    radarInnerRing: new THREE.TorusGeometry(0.62, 0.016, 10, 48),
    radarBeacon: new THREE.OctahedronGeometry(0.14, 0),

    towerSpire: new THREE.CylinderGeometry(0.105, 0.135, 1.0, 6),
    towerBase: new THREE.CylinderGeometry(0.66, 0.74, 0.1, 6),
    towerRing: new THREE.TorusGeometry(0.88, 0.024, 12, 56),
    towerApex: new THREE.OctahedronGeometry(0.16, 0),

    orbCore: new THREE.IcosahedronGeometry(0.44, 1),
    orbAura: new THREE.IcosahedronGeometry(0.56, 1),
    orbArc: new THREE.TorusGeometry(0.84, 0.036, 12, 48, Math.PI * 1.15),
    orbCrest: new THREE.TorusGeometry(0.96, 0.024, 10, 40, Math.PI * 0.56),

    monolithSpire: createObeliskGeometry(1),
    monolithAura: createObeliskGeometry(1.14),
    monolithRing: new THREE.TorusGeometry(0.66, 0.02, 10, 48),
  };

  return {
    ...set,
    dispose() {
      for (const geometry of Object.values(set)) {
        geometry.dispose();
      }
    },
  };
}
