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
  uniform float uLayerScale;
  uniform float uOpacityScale;
  uniform float uDriftSpeed;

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

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.02 + vec2(11.3, 7.1);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vPlanePos * (0.145 * uLayerScale);
    vec2 driftA = vec2(uTime * 0.032 * uDriftSpeed, -uTime * 0.018 * uDriftSpeed);
    vec2 driftB = vec2(-uTime * 0.021 * uDriftSpeed, uTime * 0.025 * uDriftSpeed);

    float warp = fbm(uv * 0.85 + driftB);
    float cloudA = fbm(uv + driftA + vec2(warp * 0.65, -warp * 0.45));
    float cloudB = fbm(uv * 1.55 - driftA * 0.8 + vec2(3.7, 1.9));
    float billow = smoothstep(0.32, 0.78, cloudA * 0.68 + cloudB * 0.32);
    float crest = smoothstep(0.56, 0.86, cloudA);

    // Subtle soft ambient shadow directly beneath the floating island mass
    float distSq = dot(vPlanePos, vPlanePos);
    float islandShadow = exp(-distSq * 0.019);

    // Light Mode: Makoto Shinkai sky-azure troughs + pearl cumulus + sakura rim
    vec3 dayTrough = vec3(0.71, 0.85, 0.97);
    vec3 dayBody = vec3(0.96, 0.98, 1.0);
    vec3 daySakuraRim = vec3(1.0, 0.84, 0.92);
    vec3 dayCol = mix(dayTrough, dayBody, billow);
    dayCol = mix(dayCol, daySakuraRim, crest * 0.34);
    dayCol = mix(dayCol, vec3(0.67, 0.79, 0.93), islandShadow * 0.28);

    // Dark Mode: Starlit deep indigo nebula mist + rose-cyan ridge highlights
    vec3 nightTrough = vec3(0.08, 0.11, 0.22);
    vec3 nightNebula = vec3(0.22, 0.19, 0.38);
    vec3 nightSakura = vec3(0.76, 0.44, 0.65);
    vec3 nightCyan = vec3(0.34, 0.64, 0.88);
    vec3 nightCol = mix(nightTrough, nightNebula, billow);
    nightCol = mix(nightCol, mix(nightCyan, nightSakura, warp), crest * 0.38);
    // Faint crystalline mist reflection directly under the floating island
    nightCol += vec3(0.18, 0.48, 0.72) * islandShadow * 0.22;

    // Distant micro-star pinpoints twinkling in open dark sky troughs
    vec2 starCell = floor(vPlanePos * 1.35);
    vec2 starLocal = fract(vPlanePos * 1.35) - 0.5;
    float starSeed = hash21(starCell);
    float starMask = step(0.955, starSeed) * (1.0 - billow * 0.75);
    float starDot = smoothstep(0.16, 0.02, length(starLocal));
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + starSeed * 3.0) + starSeed * 30.0);
    nightCol += vec3(0.84, 0.92, 1.0) * starMask * starDot * twinkle * 0.85;

    vec3 color = mix(dayCol, nightCol, uThemeMix);

    float outerFeather = smoothstep(1.0, 0.32, vRadial);
    float dayAlpha = mix(0.14, 0.68, billow);
    float nightAlpha = mix(0.18, 0.74, billow);
    float alpha = mix(dayAlpha, nightAlpha, uThemeMix) * outerFeather * uOpacityScale;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.82));
  }
`;

/**
 * Multi-layered animated Celestial Cloud-Sea & Horizon Mist GLSL backdrop
 * floating seamlessly beneath the sanctuary cliffs and feathering into `.site-ambient`.
 */
export function createCloudSeaMaterial(
  initialThemeMix: number,
  options?: {
    radius?: number;
    layerScale?: number;
    opacityScale?: number;
    driftSpeed?: number;
  },
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CLOUD_SEA_VERTEX,
    fragmentShader: CLOUD_SEA_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
      uRadius: { value: options?.radius ?? STAGE_RADII.cloudSeaRadius },
      uLayerScale: { value: options?.layerScale ?? 1.0 },
      uOpacityScale: { value: options?.opacityScale ?? 1.0 },
      uDriftSpeed: { value: options?.driftSpeed ?? 1.0 },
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

    // Concentric outward-traveling crystal water ripples cradling the centerpiece
    float waveA = 0.5 + 0.5 * sin(r * 17.5 - uTime * 1.45);
    float waveB = 0.5 + 0.5 * sin(r * 27.0 - uTime * 2.1 + sin(angle * 4.0) * 0.45);
    float rings = pow(waveA, 4.2) * 0.72 + pow(waveB, 5.0) * 0.28;

    // Soft foam sheen hugging the inner lotus dais and outer basin coping
    float innerRim = exp(-pow(normR * 7.5, 2.0)) * 0.55;
    float edgeMask = smoothstep(0.0, 0.08, normR) * smoothstep(1.0, 0.84, normR);

    // Gentle angular caustic sparkle shimmer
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
