import * as THREE from 'three';
import { STAGE_RADII } from './stage-constants';

const CLOUD_SEA_VERTEX = /* glsl */ `
  varying vec2 vPlanePos;
  varying float vRadial;

  uniform float uRadius;

  void main() {
    vPlanePos = position.xy;
    vRadial = clamp(length(position.xy) / uRadius, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_SEA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uThemeMix;

  varying vec2 vPlanePos;
  varying float vRadial;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Fast 3-octave stylized FBM for crisp Makoto Shinkai clouds at high FPS
  float fbm3(vec2 p) {
    float v = 0.54 * noise(p);
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    p = rot * p * 2.02 + vec2(11.3, 7.1);
    v += 0.28 * noise(p);
    p = rot * p * 2.02 + vec2(5.7, 9.3);
    v += 0.14 * noise(p);
    return v;
  }

  void main() {
    float outerFeather = smoothstep(1.0, 0.30, vRadial);
    if (outerFeather <= 0.002) discard;

    vec2 uv = vPlanePos * 0.145;
    vec2 driftA = vec2(uTime * 0.032, -uTime * 0.018);
    vec2 driftB = vec2(-uTime * 0.022, uTime * 0.024);

    // Dual-layer parallax billows synthesized in a single draw call
    float cloudA = fbm3(uv + driftA);
    float cloudB = fbm3(uv * 1.48 + driftB + vec2(cloudA * 0.45, -cloudA * 0.35));
    float billow = smoothstep(0.30, 0.78, cloudA * 0.62 + cloudB * 0.38);
    float crest = smoothstep(0.54, 0.85, cloudA);

    float distSq = dot(vPlanePos, vPlanePos);
    float islandShadow = exp(-distSq * 0.019);
    float spireVeil = exp(-distSq * 0.036);

    // Light Mode: Makoto Shinkai sky-azure troughs + pearl cumulus + sakura rim
    vec3 dayTrough = vec3(0.71, 0.85, 0.97);
    vec3 dayBody = vec3(0.96, 0.98, 1.0);
    vec3 daySakuraRim = vec3(1.0, 0.84, 0.92);
    vec3 dayCol = mix(dayTrough, dayBody, billow);
    dayCol = mix(dayCol, daySakuraRim, crest * 0.35);
    dayCol = mix(dayCol, vec3(0.74, 0.86, 0.97), islandShadow * 0.22);
    dayCol += vec3(0.06, 0.05, 0.04) * spireVeil;

    // Dark Mode: Starlit deep indigo nebula mist + rose-cyan ridge highlights
    vec3 nightTrough = vec3(0.08, 0.11, 0.22);
    vec3 nightNebula = vec3(0.22, 0.19, 0.38);
    vec3 nightSakura = vec3(0.76, 0.44, 0.65);
    vec3 nightCyan = vec3(0.34, 0.64, 0.88);
    vec3 nightCol = mix(nightTrough, nightNebula, billow);
    nightCol = mix(nightCol, mix(nightCyan, nightSakura, cloudB), crest * 0.4);
    // Soft sapphire-gold Celestia cloud-veil glow cradling the inverted spire
    nightCol += vec3(0.20, 0.52, 0.78) * islandShadow * 0.24;
    nightCol += vec3(0.26, 0.22, 0.14) * spireVeil * 0.22;

    if (uThemeMix > 0.05) {
      vec2 starCell = floor(vPlanePos * 1.35);
      vec2 starLocal = fract(vPlanePos * 1.35) - 0.5;
      float starSeed = hash21(starCell);
      float starMask = step(0.955, starSeed) * (1.0 - billow * 0.75);
      float starDot = smoothstep(0.16, 0.02, length(starLocal));
      float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + starSeed * 3.0) + starSeed * 30.0);
      nightCol += vec3(0.84, 0.92, 1.0) * starMask * starDot * twinkle * 0.85;
    }

    vec3 color = mix(dayCol, nightCol, uThemeMix);
    float dayAlpha = mix(0.16, 0.72, billow);
    float nightAlpha = mix(0.20, 0.78, billow);
    float alpha = mix(dayAlpha, nightAlpha, uThemeMix) * outerFeather;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.82));
  }
`;

/**
 * Single-pass dual-layer parallax Celestial Cloud-Sea & Horizon Mist GLSL
 * backdrop floating beneath the sanctuary cliffs and feathering into `.site-ambient`.
 */
export function createCloudSeaMaterial(
  initialThemeMix: number,
  radius: number = STAGE_RADII.cloudSeaRadius,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CLOUD_SEA_VERTEX,
    fragmentShader: CLOUD_SEA_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
      uRadius: { value: radius },
    },
    transparent: true,
    depthWrite: false,
  });
}

const WATER_RIPPLE_VERTEX = /* glsl */ `
  varying vec2 vLocalPos;

  void main() {
    vLocalPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_RIPPLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uThemeMix;
  uniform float uInnerRadius;
  uniform float uOuterRadius;

  varying vec2 vLocalPos;

  void main() {
    float r = length(vLocalPos);
    float normR = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);
    float angle = atan(vLocalPos.y, vLocalPos.x);

    float waveA = 0.5 + 0.5 * sin(r * 17.5 - uTime * 1.45);
    float waveB = 0.5 + 0.5 * sin(r * 27.0 - uTime * 2.1 + sin(angle * 4.0) * 0.45);
    float rings = pow(waveA, 4.2) * 0.72 + pow(waveB, 5.0) * 0.28;

    float innerRim = exp(-pow(normR * 7.5, 2.0)) * 0.55;
    float edgeMask = smoothstep(0.0, 0.08, normR) * smoothstep(1.0, 0.84, normR);
    float sparkle = pow(0.5 + 0.5 * sin(angle * 8.0 + uTime * 0.75 + r * 4.0), 4.0) * 0.35;

    vec3 dayRipple = mix(vec3(0.86, 0.96, 1.0), vec3(1.0, 0.88, 0.95), 0.28);
    vec3 nightRipple = mix(vec3(0.46, 0.84, 1.0), vec3(0.95, 0.64, 0.82), 0.32);
    vec3 color = mix(dayRipple, nightRipple, uThemeMix);

    float strength = (rings + innerRim + sparkle * rings) * edgeMask;
    float alpha = strength * mix(0.44, 0.56, uThemeMix);

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.62));
  }
`;

/**
 * Subtle animated concentric water-ripple ring hovering 0.008u above the
 * central reflecting pool water surface around the astrolabe centerpiece.
 */
export function createWaterRippleMaterial(
  initialThemeMix: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WATER_RIPPLE_VERTEX,
    fragmentShader: WATER_RIPPLE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
      uInnerRadius: { value: STAGE_RADII.waterDaisRadius },
      uOuterRadius: { value: STAGE_RADII.waterOuterRadius },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
