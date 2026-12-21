import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES, STAGE_RADII } from '@/lib/projects/scene-theme';
import { createCrystalFloorMaterial } from './fresnel-shader';
import { useSceneThemeBridge } from './scene-context';
import StageUnderShards from './StageUnderShards';

interface CrystalStageProps {
  onStageMiss?: () => void;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

export default function CrystalStage({ onStageMiss }: CrystalStageProps) {
  const themeBridge = useSceneThemeBridge();
  const heroDeckMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const heroRimMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const sakuraRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const skyRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const floorMaterial = useMemo(
    () => createCrystalFloorMaterial(themeBridge.initialMix),
    [themeBridge.initialMix],
  );

  const paletteColors = useMemo(() => {
    const { light, dark } = SCENE_THEME_PALETTES;
    return {
      lightStageBase: new THREE.Color(light.stageBase),
      darkStageBase: new THREE.Color(dark.stageBase),
      lightStageEdge: new THREE.Color(light.stageEdge),
      darkStageEdge: new THREE.Color(dark.stageEdge),
      lightSakura: new THREE.Color(light.sakuraPrimary),
      darkSakura: new THREE.Color(dark.sakuraPrimary),
      lightSky: new THREE.Color(light.skyPrimary),
      darkSky: new THREE.Color(dark.skyPrimary),
      temp: new THREE.Color(),
    };
  }, []);

  const applyThemeMix = useMemo(
    () => (mix: number) => {
      floorMaterial.uniforms.uThemeMix.value = mix;
      const emissiveScale = THREE.MathUtils.lerp(
        SCENE_THEME_PALETTES.light.emissiveScale,
        SCENE_THEME_PALETTES.dark.emissiveScale,
        mix,
      );

      if (heroDeckMatRef.current) {
        heroDeckMatRef.current.color
          .copy(paletteColors.lightStageBase)
          .lerp(paletteColors.darkStageBase, mix);
        heroDeckMatRef.current.emissive
          .copy(paletteColors.lightStageEdge)
          .lerp(paletteColors.darkStageEdge, mix);
        heroDeckMatRef.current.emissiveIntensity = 0.08 + mix * 0.16;
      }

      if (heroRimMatRef.current) {
        heroRimMatRef.current.color
          .copy(paletteColors.lightStageEdge)
          .lerp(paletteColors.darkStageEdge, mix);
      }

      if (sakuraRingMatRef.current) {
        paletteColors.temp
          .copy(paletteColors.lightSakura)
          .lerp(paletteColors.darkSakura, mix);
        sakuraRingMatRef.current.color.copy(paletteColors.temp);
        sakuraRingMatRef.current.emissive.copy(paletteColors.temp);
        sakuraRingMatRef.current.emissiveIntensity =
          0.65 + emissiveScale * 0.85;
      }

      if (skyRingMatRef.current) {
        paletteColors.temp
          .copy(paletteColors.lightSky)
          .lerp(paletteColors.darkSky, mix);
        skyRingMatRef.current.color.copy(paletteColors.temp);
        skyRingMatRef.current.emissive.copy(paletteColors.temp);
        skyRingMatRef.current.emissiveIntensity = 0.58 + emissiveScale * 0.82;
      }
    },
    [floorMaterial, paletteColors],
  );

  useEffect(() => {
    applyThemeMix(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyThemeMix);
    return () => {
      unsub();
      floorMaterial.dispose();
    };
  }, [applyThemeMix, floorMaterial, themeBridge]);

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
    if (down) {
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      if (moved > CLICK_DRAG_THRESHOLD_PX) return;
    }
    onStageMiss();
  };

  return (
    <group name="crystal-stage">
      {/* Custom GLSL luminous floor feathered seamlessly into .site-ambient */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={floorMaterial}
        onPointerDown={handleFloorPointerDown}
        onClick={handleFloorClick}>
        <circleGeometry args={[STAGE_RADII.floorRadius, 96]} />
      </mesh>

      {/* Multi-tiered elevated Hero crystal terrace */}
      <group position={[0, 0, STAGE_RADII.heroArcZOffset]}>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[5.55, 5.95, 0.42, 16]} />
          <meshStandardMaterial
            ref={heroDeckMatRef}
            color={SCENE_THEME_PALETTES.light.stageBase}
            roughness={0.28}
            metalness={0.14}
            transparent
            opacity={0.9}
          />
        </mesh>

        {/* Faceted lower crystal skirt beneath the floating sanctuary */}
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[5.82, 4.1, 0.38, 16]} />
          <meshStandardMaterial
            ref={heroRimMatRef}
            color={SCENE_THEME_PALETTES.light.stageEdge}
            roughness={0.42}
            metalness={0.22}
            flatShading
            transparent
            opacity={0.62}
          />
        </mesh>

        {/* Glowing sakura outer accent ring on Hero terrace rim */}
        <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[STAGE_RADII.heroSanctuaryRing, 0.036, 14, 96]}
          />
          <meshStandardMaterial
            ref={sakuraRingMatRef}
            color={SCENE_THEME_PALETTES.light.sakuraPrimary}
            emissive={SCENE_THEME_PALETTES.light.sakuraPrimary}
            emissiveIntensity={0.9}
            roughness={0.25}
            metalness={0.35}
          />
        </mesh>

        {/* Delicate inner ice-blue compass accent ring */}
        <mesh position={[0, 0.435, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.95, 0.018, 10, 72]} />
          <meshStandardMaterial
            ref={skyRingMatRef}
            color={SCENE_THEME_PALETTES.light.skyPrimary}
            emissive={SCENE_THEME_PALETTES.light.skyPrimary}
            emissiveIntensity={0.8}
            roughness={0.25}
            metalness={0.35}
          />
        </mesh>

        {/* Low-profile central crystal crest (never blocks camera sightlines) */}
        <mesh position={[0, 0.44, 0]} scale={[1.15, 0.14, 1.15]}>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffafd9"
            emissiveIntensity={0.42}
            roughness={0.18}
            metalness={0.2}
            flatShading
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      {/* Outer floating Showcase crystalline orbit rings */}
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[STAGE_RADII.outerOrbitRing, 0.03, 12, 120]} />
        <meshStandardMaterial
          color="#80dbff"
          emissive="#38a3db"
          emissiveIntensity={0.78}
          roughness={0.25}
          metalness={0.35}
          transparent
          opacity={0.88}
        />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry
          args={[STAGE_RADII.outerOrbitRing + 0.42, 0.013, 10, 96]}
        />
        <meshStandardMaterial
          color="#ffafd9"
          emissive="#e9536a"
          emissiveIntensity={0.62}
          roughness={0.3}
          metalness={0.25}
          transparent
          opacity={0.65}
        />
      </mesh>

      <StageUnderShards />
    </group>
  );
}
