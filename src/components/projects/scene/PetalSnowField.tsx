import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createCuppedSakuraPetalGeometry,
  createMoteSeeds,
  createPetalSeeds,
  PETAL_FIELD_BOUNDS,
} from './petal-geometry';
import { useSceneThemeBridge } from './scene-context';

interface PetalSnowFieldProps {
  coarsePointer: boolean;
}

const DESKTOP_PETAL_COUNT = 110;
const MOBILE_PETAL_COUNT = 60;
const DESKTOP_MOTE_COUNT = 80;
const MOBILE_MOTE_COUNT = 40;

export default function PetalSnowField({ coarsePointer }: PetalSnowFieldProps) {
  const themeBridge = useSceneThemeBridge();
  const petalCount = coarsePointer ? MOBILE_PETAL_COUNT : DESKTOP_PETAL_COUNT;
  const moteCount = coarsePointer ? MOBILE_MOTE_COUNT : DESKTOP_MOTE_COUNT;

  const petalMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const petalMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const moteMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const moteMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const petalGeometry = useMemo(() => createCuppedSakuraPetalGeometry(), []);
  const moteGeometry = useMemo(
    () => new THREE.OctahedronGeometry(0.038, 0),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const petalSeeds = useMemo(() => createPetalSeeds(petalCount), [petalCount]);
  const moteSeeds = useMemo(() => createMoteSeeds(moteCount), [moteCount]);

  const applyThemeColors = useMemo(
    () => (mix: number) => {
      const lightCols = SCENE_THEME_PALETTES.light.petalColors;
      const darkCols = SCENE_THEME_PALETTES.dark.petalColors;
      const blended = [0, 1, 2].map((idx) =>
        new THREE.Color(lightCols[idx]).lerp(
          new THREE.Color(darkCols[idx]),
          mix,
        ),
      );

      if (petalMeshRef.current) {
        for (let i = 0; i < petalSeeds.length; i += 1) {
          petalMeshRef.current.setColorAt(i, blended[petalSeeds[i].colorIndex]);
        }
        if (petalMeshRef.current.instanceColor) {
          petalMeshRef.current.instanceColor.needsUpdate = true;
        }
      }

      if (moteMeshRef.current) {
        for (let i = 0; i < moteSeeds.length; i += 1) {
          moteMeshRef.current.setColorAt(i, blended[moteSeeds[i].colorIndex]);
        }
        if (moteMeshRef.current.instanceColor) {
          moteMeshRef.current.instanceColor.needsUpdate = true;
        }
      }

      if (petalMatRef.current) {
        petalMatRef.current.emissiveIntensity = 0.18 + mix * 0.44;
        petalMatRef.current.opacity = 0.84 + mix * 0.08;
      }
      if (moteMatRef.current) {
        moteMatRef.current.emissiveIntensity = 0.55 + mix * 0.95;
        moteMatRef.current.opacity = 0.65 + mix * 0.24;
      }
    },
    [moteSeeds, petalSeeds],
  );

  useEffect(() => {
    applyThemeColors(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeColors);
    return () => {
      unsub();
      petalGeometry.dispose();
      moteGeometry.dispose();
    };
  }, [applyThemeColors, moteGeometry, petalGeometry, themeBridge]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mix = themeBridge.mixRef.current;
    const camPos = state.camera.position;

    if (petalMatRef.current) {
      petalMatRef.current.emissiveIntensity = 0.18 + mix * 0.44;
    }
    if (moteMatRef.current) {
      moteMatRef.current.emissiveIntensity = 0.55 + mix * 0.95;
    }

    const petalMesh = petalMeshRef.current;
    if (petalMesh) {
      for (let i = 0; i < petalSeeds.length; i += 1) {
        const seed = petalSeeds[i];
        const wrapped =
          (((seed.yOffset - t * seed.fallSpeed) % PETAL_FIELD_BOUNDS.ySpan) +
            PETAL_FIELD_BOUNDS.ySpan) %
          PETAL_FIELD_BOUNDS.ySpan;
        const y = PETAL_FIELD_BOUNDS.yMin + wrapped;
        const normY = wrapped / PETAL_FIELD_BOUNDS.ySpan;
        const edgeScale =
          THREE.MathUtils.smoothstep(normY, 0, 0.14) *
          (1 - THREE.MathUtils.smoothstep(normY, 0.86, 1));

        const orbitAngle = seed.angle + t * seed.swirlSpeed;
        const radial =
          seed.radius + Math.sin(t * 0.9 + seed.phase) * seed.swayRadius;
        const x = Math.sin(orbitAngle) * radial;
        const z = Math.cos(orbitAngle) * radial;

        // FIXED: Exclude petals within distance < 4.5 of camera to kill lens blobs
        const distToCam = Math.hypot(x - camPos.x, y - camPos.y, z - camPos.z);
        const camFade =
          distToCam <= PETAL_FIELD_BOUNDS.cameraExcludeMin
            ? 0
            : THREE.MathUtils.smoothstep(
                distToCam,
                PETAL_FIELD_BOUNDS.cameraExcludeMin,
                PETAL_FIELD_BOUNDS.cameraExcludeFadeEnd,
              );

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          seed.phase + t * seed.tumbleX,
          seed.phase * 0.7 + t * seed.tumbleY,
          t * seed.tumbleZ,
        );
        dummy.scale.setScalar(seed.baseScale * edgeScale * camFade);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;
    }

    const moteMesh = moteMeshRef.current;
    if (moteMesh) {
      for (let i = 0; i < moteSeeds.length; i += 1) {
        const seed = moteSeeds[i];
        const wrapped =
          (seed.yOffset + t * seed.riseSpeed) % PETAL_FIELD_BOUNDS.moteYSpan;
        const y = PETAL_FIELD_BOUNDS.moteYMin + wrapped;
        const normY = wrapped / PETAL_FIELD_BOUNDS.moteYSpan;
        const lifeFade =
          THREE.MathUtils.smoothstep(normY, 0, 0.18) *
          (1 - THREE.MathUtils.smoothstep(normY, 0.82, 1));
        const twinkle = 0.55 + 0.45 * Math.sin(t * 3.1 + seed.phase * 2.1);

        const angle = seed.angle + t * seed.orbitSpeed;
        const x = Math.sin(angle) * seed.radius;
        const z = Math.cos(angle) * seed.radius;
        const distToCam = Math.hypot(x - camPos.x, y - camPos.y, z - camPos.z);
        const camFade =
          distToCam <= 3.2
            ? 0
            : THREE.MathUtils.smoothstep(distToCam, 3.2, 4.8);

        dummy.position.set(x, y, z);
        dummy.rotation.set(t * 0.8 + seed.phase, t * 1.1, 0);
        dummy.scale.setScalar(seed.baseScale * lifeFade * twinkle * camFade);
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="atmospheric-particles">
      <instancedMesh
        ref={petalMeshRef}
        name="petal-snow-field"
        args={[petalGeometry, undefined, petalCount]}
        frustumCulled={false}>
        <meshStandardMaterial
          ref={petalMatRef}
          color="#ffffff"
          emissive="#ffe7f4"
          emissiveIntensity={0.22}
          roughness={0.32}
          metalness={0.08}
          side={THREE.DoubleSide}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={moteMeshRef}
        name="stardust-motes"
        args={[moteGeometry, undefined, moteCount]}
        frustumCulled={false}>
        <meshStandardMaterial
          ref={moteMatRef}
          color="#ffffff"
          emissive="#dff4ff"
          emissiveIntensity={0.7}
          roughness={0.15}
          metalness={0.25}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
