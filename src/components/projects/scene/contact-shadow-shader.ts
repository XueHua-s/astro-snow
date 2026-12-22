import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';

const CONTACT_SHADOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CONTACT_SHADOW_FRAGMENT = /* glsl */ `
  uniform vec3 uLightColor;
  uniform vec3 uDarkColor;
  uniform float uThemeMix;
  uniform float uLightOpacity;
  uniform float uDarkOpacity;
  uniform float uDim;

  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    float core = exp(-r * r * 3.8);
    float feather = smoothstep(1.0, 0.24, r);
    float opacity = mix(uLightOpacity, uDarkOpacity, uThemeMix) * uDim;
    vec3 color = mix(uLightColor, uDarkColor, uThemeMix);

    gl_FragColor = vec4(color, clamp(core * feather * opacity, 0.0, 0.85));
  }
`;

const CAUSTIC_POOL_FRAGMENT = /* glsl */ `
  uniform vec3 uLightShadow;
  uniform vec3 uDarkShadow;
  uniform vec3 uAccentColor;
  uniform float uThemeMix;
  uniform float uPulse;
  uniform float uEnergy;
  uniform float uDim;

  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    // Inner ambient occlusion directly beneath the floating 3D icon
    float ao = exp(-r * r * 7.2) * mix(0.24, 0.44, uThemeMix) * uPulse;
    // Outer soft accent-colored caustic bounce ring on the lacquer pedestal inlay
    float ring = exp(-pow((r - 0.56) * 4.2, 2.0)) * smoothstep(1.0, 0.65, r);
    float causticStrength =
      ring *
      mix(0.22, 0.38, uThemeMix) *
      (0.85 + 0.3 * uPulse) *
      (1.0 + uEnergy * 0.95);

    vec3 shadowCol = mix(uLightShadow, uDarkShadow, uThemeMix);
    vec3 causticCol = mix(uAccentColor, vec3(1.0), 0.18 + uEnergy * 0.16);
    float totalAlpha = clamp((ao + causticStrength) * uDim, 0.0, 0.9);
    vec3 finalCol = mix(shadowCol, causticCol, clamp(causticStrength / max(ao + causticStrength, 0.001), 0.0, 1.0));

    gl_FragColor = vec4(finalCol, totalAlpha);
  }
`;

/**
 * Radial Gaussian AO contact shadow shader (zero shadow-map cost) tinted cool
 * slate-indigo in Light Mode and abyssal indigo in Dark Mode.
 */
export function createContactShadowMaterial(
  initialThemeMix: number,
  lightOpacity: number,
  darkOpacity: number,
): THREE.ShaderMaterial {
  const { light, dark } = SCENE_THEME_PALETTES;
  return new THREE.ShaderMaterial({
    vertexShader: CONTACT_SHADOW_VERTEX,
    fragmentShader: CONTACT_SHADOW_FRAGMENT,
    uniforms: {
      uLightColor: { value: new THREE.Color(light.contactShadowColor) },
      uDarkColor: { value: new THREE.Color(dark.contactShadowColor) },
      uThemeMix: { value: initialThemeMix },
      uLightOpacity: { value: lightOpacity },
      uDarkOpacity: { value: darkOpacity },
      uDim: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

/**
 * Combined inner AO shadow + outer accent caustic bounce disc resting on top
 * of each pedestal beneath its hovering 3D icon sculpture.
 */
export function createCausticPoolMaterial(
  accentColor: string,
  initialThemeMix: number,
): THREE.ShaderMaterial {
  const { light, dark } = SCENE_THEME_PALETTES;
  return new THREE.ShaderMaterial({
    vertexShader: CONTACT_SHADOW_VERTEX,
    fragmentShader: CAUSTIC_POOL_FRAGMENT,
    uniforms: {
      uLightShadow: { value: new THREE.Color(light.contactShadowColor) },
      uDarkShadow: { value: new THREE.Color(dark.contactShadowColor) },
      uAccentColor: { value: new THREE.Color(accentColor || '#e9536a') },
      uThemeMix: { value: initialThemeMix },
      uPulse: { value: 1 },
      uEnergy: { value: 0 },
      uDim: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function syncContactShadowTheme(
  material: THREE.ShaderMaterial,
  mix: number,
  dim = 1,
): void {
  material.uniforms.uThemeMix.value = mix;
  material.uniforms.uDim.value = dim;
}

export function syncCausticPoolTheme(
  material: THREE.ShaderMaterial,
  mix: number,
  pulse: number,
  energy: number,
  dim: number,
): void {
  material.uniforms.uThemeMix.value = mix;
  material.uniforms.uPulse.value = pulse;
  material.uniforms.uEnergy.value = energy;
  material.uniforms.uDim.value = dim;
}
