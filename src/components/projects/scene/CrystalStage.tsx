import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES, STAGE_RADII } from '@/lib/projects/scene-theme';
import {
  createContactShadowMaterial,
  syncContactShadowTheme,
} from './contact-shadow-shader';
import { createCrystalFloorMaterial } from './fresnel-shader';
import { useSceneThemeBridge } from './scene-context';
import StageArchitecture from './StageArchitecture';
import StageUnderShards from './StageUnderShards';

interface CrystalStageProps {
  onStageMiss?: () => void;
  enhanced?: boolean;
  hasSelection?: boolean;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

function syncAccentRing(
  mat: THREE.MeshStandardMaterial | null,
  lightCol: THREE.Color,
  darkCol: THREE.Color,
  lightEmissive: THREE.Color,
  darkEmissive: THREE.Color,
  mix: number,
  intensity: number,
): void {
  if (!mat) return;
  mat.color.copy(lightCol).lerp(darkCol, mix);
  mat.emissive.copy(lightEmissive).lerp(darkEmissive, mix);
  mat.emissiveIntensity = intensity;
}

export default function CrystalStage({
  onStageMiss,
  enhanced = false,
  hasSelection = false,
}: CrystalStageProps) {
  const themeBridge = useSceneThemeBridge();
  const heroDeckMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const heroChamferMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const heroSkirtMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const sakuraRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const skyRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const outerSkyRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const outerSakuraRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const floorMaterial = useMemo(
    () => createCrystalFloorMaterial(themeBridge.initialMix),
    [themeBridge.initialMix],
  );
  const terraceShadowMat = useMemo(
    () => createContactShadowMaterial(themeBridge.initialMix, 0.18, 0.46),
    [themeBridge.initialMix],
  );

  const c = useMemo(() => {
    const { light, dark } = SCENE_THEME_PALETTES;
    return {
      lBase: new THREE.Color(light.stageBase),
      dBase: new THREE.Color(dark.stageBase),
      lEdge: new THREE.Color(light.stageEdge),
      dEdge: new THREE.Color(dark.stageEdge),
      lSakura: new THREE.Color(light.sakuraPrimary),
      dSakura: new THREE.Color(dark.sakuraPrimary),
      lSakuraGlow: new THREE.Color(light.sakuraGlow),
      dSakuraGlow: new THREE.Color(dark.sakuraGlow),
      lSky: new THREE.Color(light.skyPrimary),
      dSky: new THREE.Color(dark.skyPrimary),
      lSkyIce: new THREE.Color(light.skyIce),
      dSkyIce: new THREE.Color(dark.skyIce),
    };
  }, []);

  const applyThemeMix = useMemo(
    () => (mix: number) => {
      floorMaterial.uniforms.uThemeMix.value = mix;
      syncContactShadowTheme(terraceShadowMat, mix);
      const em = THREE.MathUtils.lerp(
        SCENE_THEME_PALETTES.light.emissiveScale,
        SCENE_THEME_PALETTES.dark.emissiveScale,
        mix,
      );

      if (heroDeckMatRef.current) {
        heroDeckMatRef.current.color.copy(c.lBase).lerp(c.dBase, mix);
        heroDeckMatRef.current.emissive.copy(c.lEdge).lerp(c.dEdge, mix);
        heroDeckMatRef.current.emissiveIntensity = 0.04 + mix * 0.12;
        heroDeckMatRef.current.envMapIntensity = THREE.MathUtils.lerp(
          0.92,
          1.25,
          mix,
        );
      }
      if (heroChamferMatRef.current) {
        heroChamferMatRef.current.color.copy(c.lEdge).lerp(c.dEdge, mix);
        heroChamferMatRef.current.envMapIntensity = THREE.MathUtils.lerp(
          1.0,
          1.28,
          mix,
        );
      }
      if (heroSkirtMatRef.current) {
        heroSkirtMatRef.current.color.copy(c.lEdge).lerp(c.dEdge, mix);
      }

      syncAccentRing(
        sakuraRingMatRef.current,
        c.lSakura,
        c.dSakura,
        c.lSakura,
        c.dSakura,
        mix,
        0.55 + em * 0.85,
      );
      syncAccentRing(
        skyRingMatRef.current,
        c.lSky,
        c.dSky,
        c.lSky,
        c.dSky,
        mix,
        0.5 + em * 0.8,
      );
      syncAccentRing(
        outerSkyRingMatRef.current,
        c.lSkyIce,
        c.dSkyIce,
        c.lSky,
        c.dSky,
        mix,
        0.42 + em * 0.65,
      );
      syncAccentRing(
        outerSakuraRingMatRef.current,
        c.lSakuraGlow,
        c.dSakuraGlow,
        c.lSakura,
        c.dSakura,
        mix,
        0.35 + em * 0.58,
      );
    },
    [c, floorMaterial, terraceShadowMat],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeMix);
    return () => {
      unsub();
      floorMaterial.dispose();
      terraceShadowMat.dispose();
    };
  }, [applyThemeMix, floorMaterial, terraceShadowMat, themeBridge]);

  useFrame((state) => {
    floorMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    applyThemeMix(themeBridge.mixRef.current);
  });

  const handleFloorPointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleFloorClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onStageMiss) return;
    const down = pointerDownRef.current;
    pointerDownRef.current = null;
    if (
      down &&
      Math.hypot(event.clientX - down.x, event.clientY - down.y) >
        CLICK_DRAG_THRESHOLD_PX
    ) {
      return;
    }
    onStageMiss();
  };

  return (
    <group name="crystal-stage">
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        material={floorMaterial}
        onPointerDown={handleFloorPointerDown}
        onClick={handleFloorClick}>
        <circleGeometry args={[STAGE_RADII.floorRadius, 96]} />
      </mesh>

      <mesh
        position={[0, 0.006, STAGE_RADII.heroArcZOffset]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={terraceShadowMat}>
        <planeGeometry args={[13.0, 13.0]} />
      </mesh>

      {/* 64-segment glossy chamfered Hero crystal terrace */}
      <group position={[0, 0, STAGE_RADII.heroArcZOffset]}>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[5.56, 5.88, 0.42, 64]} />
          <meshPhysicalMaterial
            ref={heroDeckMatRef}
            color={SCENE_THEME_PALETTES.light.stageBase}
            roughness={0.24}
            metalness={0.1}
            clearcoat={0.65}
            clearcoatRoughness={0.16}
          />
        </mesh>
        {/* FIXED: Keep chamfer top cap (0.412) 0.008u below heroDeck top (0.420) to eliminate Z-fighting */}
        <mesh position={[0, 0.382, 0]}>
          <cylinderGeometry args={[5.62, 5.74, 0.06, 64]} />
          <meshPhysicalMaterial
            ref={heroChamferMatRef}
            color={SCENE_THEME_PALETTES.light.stageEdge}
            roughness={0.22}
            metalness={0.48}
            clearcoat={0.5}
            clearcoatRoughness={0.14}
          />
        </mesh>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[5.82, 4.1, 0.38, 32]} />
          <meshStandardMaterial
            ref={heroSkirtMatRef}
            color={SCENE_THEME_PALETTES.light.stageEdge}
            roughness={0.36}
            metalness={0.24}
            flatShading
            transparent
            opacity={0.74}
          />
        </mesh>
        <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[STAGE_RADII.heroSanctuaryRing, 0.034, 14, 96]}
          />
          <meshStandardMaterial
            ref={sakuraRingMatRef}
            color={SCENE_THEME_PALETTES.light.sakuraPrimary}
            emissive={SCENE_THEME_PALETTES.light.sakuraPrimary}
            emissiveIntensity={0.85}
            roughness={0.22}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0, 0.434, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.85, 0.018, 10, 72]} />
          <meshStandardMaterial
            ref={skyRingMatRef}
            color={SCENE_THEME_PALETTES.light.skyPrimary}
            emissive={SCENE_THEME_PALETTES.light.skyPrimary}
            emissiveIntensity={0.75}
            roughness={0.22}
            metalness={0.4}
          />
        </mesh>
      </group>

      {/* Theme-reactive outer floating satellite orbit rings */}
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[STAGE_RADII.outerOrbitRing, 0.028, 12, 120]} />
        <meshStandardMaterial
          ref={outerSkyRingMatRef}
          color={SCENE_THEME_PALETTES.light.skyIce}
          emissive={SCENE_THEME_PALETTES.light.skyPrimary}
          emissiveIntensity={0.68}
          roughness={0.24}
          metalness={0.38}
          transparent
          opacity={0.84}
        />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry
          args={[STAGE_RADII.outerOrbitRing + 0.4, 0.013, 10, 96]}
        />
        <meshStandardMaterial
          ref={outerSakuraRingMatRef}
          color={SCENE_THEME_PALETTES.light.sakuraGlow}
          emissive={SCENE_THEME_PALETTES.light.sakuraPrimary}
          emissiveIntensity={0.55}
          roughness={0.28}
          metalness={0.3}
          transparent
          opacity={0.62}
        />
      </mesh>

      {enhanced && <StageArchitecture hasSelection={hasSelection} />}
      <StageUnderShards />
    </group>
  );
}
