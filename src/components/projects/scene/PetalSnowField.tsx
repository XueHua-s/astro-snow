import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import {
  createCuppedSakuraPetalGeometry,
  createFireflySeeds,
  createPetalSeeds,
  PETAL_FIELD_BOUNDS,
} from './petal-geometry';
import { useSceneThemeBridge } from './scene-context';

interface PetalSnowFieldProps {
  coarsePointer: boolean;
}

const DESKTOP_PETAL_COUNT = 128;
const MOBILE_PETAL_COUNT = 64;
const DESKTOP_FIREFLY_COUNT = 88;
const MOBILE_FIREFLY_COUNT = 44;

function wrapSpan(value: number, span: number): number {
  return (((value % span) + span) % span) - span * 0.5;
}

/**
 * Dual-layer Inazuma shrine atmosphere:
 * 1. Drifting anime sakura petals sweeping gently on a spring breeze across
 *    the grove in both Day and Night modes.
 * 2. Warm glowing golden anime fireflies (萤火虫) pulsing softly around the
 *    Koi Pond, Central Shrine, Torii lanterns, and sakura roots at night.
 */
export default function PetalSnowField({ coarsePointer }: PetalSnowFieldProps) {
  const themeBridge = useSceneThemeBridge();
  const petalCount = coarsePointer ? MOBILE_PETAL_COUNT : DESKTOP_PETAL_COUNT;
  const fireflyCount = coarsePointer
    ? MOBILE_FIREFLY_COUNT
    : DESKTOP_FIREFLY_COUNT;

  const petalMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const petalMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const fireflyMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const fireflyMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const petalGeometry = useMemo(() => createCuppedSakuraPetalGeometry(), []);
  const fireflyGeometry = useMemo(
    () => new THREE.SphereGeometry(0.044, 8, 8),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const petalSeeds = useMemo(() => createPetalSeeds(petalCount), [petalCount]);
  const fireflySeeds = useMemo(
    () => createFireflySeeds(fireflyCount),
    [fireflyCount],
  );

  const colorScratch = useMemo(
    () => ({
      dayPetals: SCENE_THEME_PALETTES.light.petalColors.map(
        (hex) => new THREE.Color(hex),
      ),
      nightPetals: SCENE_THEME_PALETTES.dark.petalColors.map(
        (hex) => new THREE.Color(hex),
      ),
      dayFireflies: SCENE_THEME_PALETTES.light.fireflyColors.map(
        (hex) => new THREE.Color(hex),
      ),
      nightFireflies: SCENE_THEME_PALETTES.dark.fireflyColors.map(
        (hex) => new THREE.Color(hex),
      ),
      blended: [new THREE.Color(), new THREE.Color(), new THREE.Color()],
      dayFireflyEmissive: new THREE.Color('#fff1c2'),
      nightFireflyEmissive: new THREE.Color('#ffbe42'),
      dayPetalEmissive: new THREE.Color('#ffdce9'),
      nightPetalEmissive: new THREE.Color('#e88ec4'),
    }),
    [],
  );

  const applyThemeColors = useMemo(
    () => (mix: number) => {
      const {
        dayPetals,
        nightPetals,
        dayFireflies,
        nightFireflies,
        blended,
        dayFireflyEmissive,
        nightFireflyEmissive,
        dayPetalEmissive,
        nightPetalEmissive,
      } = colorScratch;

      if (petalMeshRef.current) {
        for (let idx = 0; idx < 3; idx += 1) {
          blended[idx].copy(dayPetals[idx]).lerp(nightPetals[idx], mix);
        }
        for (let i = 0; i < petalSeeds.length; i += 1) {
          petalMeshRef.current.setColorAt(i, blended[petalSeeds[i].colorIndex]);
        }
        if (petalMeshRef.current.instanceColor) {
          petalMeshRef.current.instanceColor.needsUpdate = true;
        }
      }

      if (fireflyMeshRef.current) {
        for (let idx = 0; idx < 3; idx += 1) {
          blended[idx].copy(dayFireflies[idx]).lerp(nightFireflies[idx], mix);
        }
        for (let i = 0; i < fireflySeeds.length; i += 1) {
          fireflyMeshRef.current.setColorAt(
            i,
            blended[fireflySeeds[i].colorIndex],
          );
        }
        if (fireflyMeshRef.current.instanceColor) {
          fireflyMeshRef.current.instanceColor.needsUpdate = true;
        }
      }

      if (petalMatRef.current) {
        petalMatRef.current.emissive
          .copy(dayPetalEmissive)
          .lerp(nightPetalEmissive, mix);
        petalMatRef.current.emissiveIntensity = 0.24 + mix * 0.34;
        petalMatRef.current.opacity = 0.88 + mix * 0.06;
      }
      if (fireflyMatRef.current) {
        fireflyMatRef.current.emissive
          .copy(dayFireflyEmissive)
          .lerp(nightFireflyEmissive, mix);
        fireflyMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
          0.45,
          2.8,
          mix,
        );
        fireflyMatRef.current.opacity = THREE.MathUtils.lerp(0.26, 0.94, mix);
      }
    },
    [colorScratch, fireflySeeds, petalSeeds],
  );

  useEffect(() => {
    applyThemeColors(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeColors);
    return () => {
      unsub();
      petalGeometry.dispose();
      fireflyGeometry.dispose();
    };
  }, [applyThemeColors, fireflyGeometry, petalGeometry, themeBridge]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mix = themeBridge.mixRef.current;
    const camPos = state.camera.position;

    if (petalMatRef.current) {
      petalMatRef.current.emissiveIntensity = 0.24 + mix * 0.34;
    }
    if (fireflyMatRef.current) {
      fireflyMatRef.current.emissive
        .copy(colorScratch.dayFireflyEmissive)
        .lerp(colorScratch.nightFireflyEmissive, mix);
      fireflyMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        0.45,
        2.8,
        mix,
      );
      fireflyMatRef.current.opacity = THREE.MathUtils.lerp(0.26, 0.94, mix);
    }

    const petalMesh = petalMeshRef.current;
    if (petalMesh) {
      for (let i = 0; i < petalSeeds.length; i += 1) {
        const seed = petalSeeds[i];
        const wrappedY =
          (((seed.yOffset - t * seed.fallSpeed) % PETAL_FIELD_BOUNDS.ySpan) +
            PETAL_FIELD_BOUNDS.ySpan) %
          PETAL_FIELD_BOUNDS.ySpan;
        const y = PETAL_FIELD_BOUNDS.yMin + wrappedY;
        const normY = wrappedY / PETAL_FIELD_BOUNDS.ySpan;
        const edgeScale =
          THREE.MathUtils.smoothstep(normY, 0, 0.14) *
          (1 - THREE.MathUtils.smoothstep(normY, 0.86, 1));

        const x =
          wrapSpan(seed.startX + t * seed.driftX, PETAL_FIELD_BOUNDS.xSpan) +
          Math.sin(t * 1.15 + seed.phase) * seed.swayAmp;
        const z =
          wrapSpan(
            seed.startZ + t * seed.driftZ + 1.5,
            PETAL_FIELD_BOUNDS.zSpan,
          ) -
          1.5 +
          Math.cos(t * 0.92 + seed.phase) * seed.swayAmp * 0.65;

        // FIXED: Exclude petals near camera lens to eliminate foreground blobs.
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

    const fireflyMesh = fireflyMeshRef.current;
    if (fireflyMesh) {
      const themeScale = THREE.MathUtils.lerp(0.42, 1.24, mix);
      for (let i = 0; i < fireflySeeds.length; i += 1) {
        const seed = fireflySeeds[i];
        const angle = seed.phase + t * seed.orbitSpeed;
        const x = seed.anchorX + Math.sin(angle) * seed.radius;
        const z = seed.anchorZ + Math.cos(angle * 0.92) * seed.radius;
        const y =
          seed.yBase + Math.sin(t * seed.bobSpeed + seed.phase) * seed.bobAmp;
        const pulse =
          0.35 +
          0.65 *
            Math.pow(
              0.5 + 0.5 * Math.sin(t * seed.pulseSpeed + seed.phase * 2.3),
              1.6,
            );

        const distToCam = Math.hypot(x - camPos.x, y - camPos.y, z - camPos.z);
        const camFade =
          distToCam <= 3.0
            ? 0
            : THREE.MathUtils.smoothstep(distToCam, 3.0, 4.8);

        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(seed.baseScale * themeScale * pulse * camFade);
        dummy.updateMatrix();
        fireflyMesh.setMatrixAt(i, dummy.matrix);
      }
      fireflyMesh.instanceMatrix.needsUpdate = true;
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
          emissive="#ffdce9"
          emissiveIntensity={0.24}
          roughness={0.35}
          metalness={0.02}
          side={THREE.DoubleSide}
          transparent
          opacity={0.88}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={fireflyMeshRef}
        name="shrine-fireflies"
        args={[fireflyGeometry, undefined, fireflyCount]}
        frustumCulled={false}>
        <meshStandardMaterial
          ref={fireflyMatRef}
          color="#fff4c4"
          emissive="#ffbe42"
          emissiveIntensity={0.45}
          roughness={0.12}
          metalness={0.0}
          transparent
          opacity={0.26}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
