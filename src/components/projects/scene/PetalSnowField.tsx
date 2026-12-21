import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSeededRandom,
  SCENE_THEME_PALETTES,
} from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

interface PetalSnowFieldProps {
  coarsePointer: boolean;
}

interface PetalSeed {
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

const DESKTOP_PETAL_COUNT = 120;
const MOBILE_PETAL_COUNT = 65;
const FIELD_Y_MIN = -2.2;
const FIELD_Y_MAX = 11.4;
const FIELD_Y_SPAN = FIELD_Y_MAX - FIELD_Y_MIN;

function createSakuraPetalGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.14);
  shape.bezierCurveTo(0.11, -0.05, 0.13, 0.08, 0.055, 0.145);
  shape.lineTo(0, 0.095);
  shape.lineTo(-0.055, 0.145);
  shape.bezierCurveTo(-0.13, 0.08, -0.11, -0.05, 0, -0.14);
  return new THREE.ShapeGeometry(shape, 5);
}

export default function PetalSnowField({ coarsePointer }: PetalSnowFieldProps) {
  const themeBridge = useSceneThemeBridge();
  const count = coarsePointer ? MOBILE_PETAL_COUNT : DESKTOP_PETAL_COUNT;
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const geometry = useMemo(() => createSakuraPetalGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo<PetalSeed[]>(() => {
    const rand = createSeededRandom(202605);
    const items: PetalSeed[] = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        angle: rand() * Math.PI * 2,
        radius: 1.6 + rand() * 12.2,
        yOffset: rand() * FIELD_Y_SPAN,
        fallSpeed: 0.36 + rand() * 0.56,
        swirlSpeed: (rand() > 0.5 ? 1 : -1) * (0.06 + rand() * 0.14),
        swayRadius: 0.25 + rand() * 0.65,
        tumbleX: (rand() - 0.5) * 1.9,
        tumbleY: (rand() - 0.5) * 1.7,
        tumbleZ: (rand() - 0.5) * 1.5,
        phase: rand() * Math.PI * 2,
        baseScale: 0.65 + rand() * 0.85,
        colorIndex: i % 3,
      });
    }
    return items;
  }, [count]);

  const applyThemeColors = useMemo(
    () => (mix: number) => {
      const mesh = meshRef.current;
      if (mesh) {
        const lightCols = SCENE_THEME_PALETTES.light.petalColors;
        const darkCols = SCENE_THEME_PALETTES.dark.petalColors;
        const blended = [0, 1, 2].map((idx) =>
          new THREE.Color(lightCols[idx]).lerp(
            new THREE.Color(darkCols[idx]),
            mix,
          ),
        );
        for (let i = 0; i < seeds.length; i += 1) {
          mesh.setColorAt(i, blended[seeds[i].colorIndex]);
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      if (materialRef.current) {
        materialRef.current.emissiveIntensity = 0.22 + mix * 0.46;
        materialRef.current.opacity = 0.86 + mix * 0.08;
      }
    },
    [seeds],
  );

  useEffect(() => {
    applyThemeColors(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeColors);
    return () => {
      unsub();
      geometry.dispose();
    };
  }, [applyThemeColors, geometry, themeBridge]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = state.clock.elapsedTime;
    const mix = themeBridge.mixRef.current;
    if (materialRef.current) {
      materialRef.current.emissiveIntensity = 0.22 + mix * 0.46;
    }

    for (let i = 0; i < seeds.length; i += 1) {
      const seed = seeds[i];
      const wrapped =
        (((seed.yOffset - t * seed.fallSpeed) % FIELD_Y_SPAN) + FIELD_Y_SPAN) %
        FIELD_Y_SPAN;
      const y = FIELD_Y_MIN + wrapped;
      const normY = wrapped / FIELD_Y_SPAN;

      // Softly shrink near top spawn and bottom dissolve so petals never pop
      const edgeScale =
        THREE.MathUtils.smoothstep(normY, 0, 0.14) *
        (1 - THREE.MathUtils.smoothstep(normY, 0.86, 1));
      const scale = seed.baseScale * edgeScale;

      const orbitAngle = seed.angle + t * seed.swirlSpeed;
      const sway = Math.sin(t * 0.9 + seed.phase) * seed.swayRadius;
      const radial = seed.radius + sway;

      dummy.position.set(
        Math.sin(orbitAngle) * radial,
        y,
        Math.cos(orbitAngle) * radial,
      );
      dummy.rotation.set(
        seed.phase + t * seed.tumbleX,
        seed.phase * 0.7 + t * seed.tumbleY,
        t * seed.tumbleZ,
      );
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="petal-snow-field"
      args={[geometry, undefined, count]}
      frustumCulled={false}>
      <meshStandardMaterial
        ref={materialRef}
        color="#ffffff"
        emissive="#ffe7f4"
        emissiveIntensity={0.28}
        roughness={0.35}
        metalness={0.08}
        side={THREE.DoubleSide}
        transparent
        opacity={0.88}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
