import * as THREE from 'three';
import { SCENE_THEME_PALETTES, STAGE_RADII } from '@/lib/projects/scene-theme';

export interface FresnelMaterialOptions {
  colorA: string;
  colorB: string;
  initialThemeMix: number;
  opacity?: number;
}

const FRESNEL_VERTEX = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uThemeMix;
  uniform float uTime;
  uniform float uHover;
  uniform float uSelected;
  uniform float uOpacity;
  uniform float uDim;

  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 v = normalize(vViewDir);
    float ndotv = clamp(abs(dot(n, v)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    float wave = 0.5 + 0.5 * sin(vLocalPos.y * 4.4 - uTime * 2.2 + vLocalPos.x * 2.6);
    float sheen = clamp(wave * 0.7 + fresnel * 0.36, 0.0, 1.0);
    vec3 rimColor = mix(uColorA, uColorB, sheen);

    float intensity = 1.0 + uHover * 0.42 + uSelected * 0.65 + uThemeMix * 0.34;
    vec3 highlight = mix(rimColor, vec3(1.0, 0.98, 1.0), fresnel * (0.28 + uSelected * 0.22));
    vec3 finalColor = highlight * intensity;

    float coreTint = (0.07 + uHover * 0.06 + uSelected * 0.09) * (1.0 - fresnel);
    float alpha = (fresnel * (0.64 + uHover * 0.24 + uSelected * 0.32) + coreTint)
      * uOpacity * mix(0.84, 1.12, uThemeMix) * uDim;

    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.94));
  }
`;

/**
 * Custom GLSL iridescent Sakura-Ice Fresnel rim shader for crystal exhibits.
 * Uses NormalBlending so rim vibrancy holds cleanly over both light and dark canvases.
 */
export function createFresnelMaterial(
  options: FresnelMaterialOptions,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FRESNEL_VERTEX,
    fragmentShader: FRESNEL_FRAGMENT,
    uniforms: {
      uColorA: { value: new THREE.Color(options.colorA) },
      uColorB: { value: new THREE.Color(options.colorB) },
      uThemeMix: { value: options.initialThemeMix },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uSelected: { value: 0 },
      uOpacity: { value: options.opacity ?? 0.8 },
      uDim: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

const FLOOR_VERTEX = /* glsl */ `
  varying vec2 vPlanePos;
  varying float vRadial;

  uniform float uRadius;

  void main() {
    vPlanePos = position.xy;
    vRadial = clamp(length(position.xy) / uRadius, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOOR_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uThemeMix;
  uniform float uRadius;
  uniform float uHeroRing;
  uniform float uOuterRing;
  uniform vec3 uLightInner;
  uniform vec3 uLightOuter;
  uniform vec3 uDarkInner;
  uniform vec3 uDarkOuter;
  uniform vec3 uLightSakura;
  uniform vec3 uDarkSakura;
  uniform vec3 uLightSky;
  uniform vec3 uDarkSky;

  varying vec2 vPlanePos;
  varying float vRadial;

  // Crisp procedural hexagonal lattice distance for crystalline surface texture
  float hexEdge(vec2 p) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float edge = max(abs(gv.x), dot(abs(gv), normalize(r)));
    return smoothstep(0.455, 0.495, edge);
  }

  void main() {
    float dist = length(vPlanePos);
    vec3 innerCol = mix(uLightInner, uDarkInner, uThemeMix);
    vec3 outerCol = mix(uLightOuter, uDarkOuter, uThemeMix);
    vec3 sakura = mix(uLightSakura, uDarkSakura, uThemeMix);
    vec3 sky = mix(uLightSky, uDarkSky, uThemeMix);

    vec3 base = mix(innerCol, outerCol, smoothstep(0.06, 0.88, vRadial));

    // Gentle concentric crystal ripples radiating outward
    float rippleWave = 0.5 + 0.5 * sin(dist * 2.55 - uTime * 0.85);
    float rippleGlow = pow(rippleWave, 4.0) * (1.0 - smoothstep(0.18, 0.94, vRadial));
    vec3 rippleTint = mix(sakura, sky, smoothstep(0.25, 0.78, vRadial));

    // Hexagonal crystal lattice + animated diagonal star shimmer
    float grid = hexEdge(vPlanePos * 0.82);
    float starPulse = 0.5 + 0.5 * sin(vPlanePos.x * 1.6 + vPlanePos.y * 1.4 - uTime * 1.3);
    float latticeStrength = grid * mix(0.2, 0.36, uThemeMix) * (0.55 + 0.45 * starPulse);

    // Subtle luminous concentric guide rings for Hero terrace and Showcase orbit
    float heroTrack = exp(-pow((dist - uHeroRing) * 3.8, 2.0));
    float outerTrack = exp(-pow((dist - uOuterRing) * 3.4, 2.0));
    float coreHalo = exp(-dist * dist * 0.42);

    vec3 color = base;
    color = mix(color, rippleTint, rippleGlow * mix(0.22, 0.34, uThemeMix));
    color = mix(color, mix(sky, sakura, 0.45), latticeStrength);
    color += sakura * heroTrack * mix(0.32, 0.55, uThemeMix);
    color += sky * outerTrack * mix(0.28, 0.5, uThemeMix);
    color += mix(sakura, vec3(1.0), 0.5) * coreHalo * mix(0.18, 0.28, uThemeMix);

    // Smooth radial alpha feathering so stage melts into .site-ambient with zero hard edge
    float outerFeather = smoothstep(1.0, 0.62, vRadial);
    float baseAlpha = mix(0.76, 0.88, uThemeMix) * outerFeather;
    float trackAlpha = (heroTrack * 0.25 + outerTrack * 0.22) * outerFeather;

    gl_FragColor = vec4(color, clamp(baseAlpha + trackAlpha, 0.0, 0.94));
  }
`;

/**
 * Custom GLSL luminous crystal terrace floor with concentric ripples,
 * hexagonal star grid shimmer, and seamless radial alpha feathering.
 */
export function createCrystalFloorMaterial(
  initialThemeMix: number,
): THREE.ShaderMaterial {
  const { light, dark } = SCENE_THEME_PALETTES;
  return new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
      uRadius: { value: STAGE_RADII.floorRadius },
      uHeroRing: { value: STAGE_RADII.heroSanctuaryRing },
      uOuterRing: { value: STAGE_RADII.outerOrbitRing },
      uLightInner: { value: new THREE.Color(light.floorInner) },
      uLightOuter: { value: new THREE.Color(light.floorOuter) },
      uDarkInner: { value: new THREE.Color(dark.floorInner) },
      uDarkOuter: { value: new THREE.Color(dark.floorOuter) },
      uLightSakura: { value: new THREE.Color(light.sakuraPrimary) },
      uDarkSakura: { value: new THREE.Color(dark.sakuraPrimary) },
      uLightSky: { value: new THREE.Color(light.skyPrimary) },
      uDarkSky: { value: new THREE.Color(dark.skyPrimary) },
    },
    transparent: true,
    depthWrite: false,
  });
}

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    float verticalFade = pow(sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265), 1.45);
    float band = 0.65 + 0.35 * sin(vUv.x * 18.8495 + uTime * 1.8 - vUv.y * 5.0);
    float alpha = verticalFade * band * 0.24 * uStrength;
    gl_FragColor = vec4(uColor * (1.05 + 0.25 * band), alpha);
  }
`;

/** Translucent crystalline spotlight column displayed on the active exhibit. */
export function createSelectionBeamMaterial(
  color: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uStrength: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
