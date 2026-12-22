import * as THREE from 'three';

export interface FresnelMaterialOptions {
  colorA: string;
  colorB: string;
  initialThemeMix: number;
  opacity?: number;
}

const FRESNEL_VERTEX = /* glsl */ `
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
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

  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vViewNormal);
    vec3 v = normalize(vViewDir);
    float ndotv = clamp(abs(dot(n, v)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    float wave = 0.5 + 0.5 * sin(vLocalPos.y * 4.4 - uTime * 2.2 + vLocalPos.x * 2.6);
    float sheen = clamp(wave * 0.7 + fresnel * 0.36, 0.0, 1.0);
    vec3 rimColor = mix(uColorA, uColorB, sheen);

    float intensity = 1.0 + uHover * 0.42 + uSelected * 0.65 + uThemeMix * 0.34;
    vec3 highlight = mix(rimColor, vec3(1.0, 0.98, 1.0), fresnel * (0.28 + uSelected * 0.22));
    vec3 finalColor = highlight * intensity;

    float coreTint = (0.06 + uHover * 0.05 + uSelected * 0.08) * (1.0 - fresnel);
    float alpha = (fresnel * (0.62 + uHover * 0.24 + uSelected * 0.3) + coreTint)
      * uOpacity * mix(0.8, 1.1, uThemeMix) * uDim;

    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.92));
  }
`;

/**
 * Custom GLSL iridescent Sakura-Ice Fresnel rim shader using view-space
 * normalMatrix transforms so rims remain exact under non-uniform scales.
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
      uOpacity: { value: options.opacity ?? 0.76 },
      uDim: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uStrength;
  uniform float uThemeMix;

  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  void main() {
    // Soft volumetric cylindrical edge falloff dissolves sharp silhouette edges
    float edgeFade = pow(abs(dot(normalize(vViewNormal), normalize(vViewDir))), 2.2);
    float verticalFade = pow(sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265), 1.55);
    float band = 0.68 + 0.32 * sin(vUv.x * 18.8495 + uTime * 1.6 - vUv.y * 4.5);
    float maxAlpha = mix(0.11, 0.22, uThemeMix);
    float alpha = edgeFade * verticalFade * band * maxAlpha * uStrength;

    gl_FragColor = vec4(uColor * (1.02 + 0.18 * band), clamp(alpha, 0.0, 0.42));
  }
`;

/** Volumetric crystalline spotlight column with view-angle edge falloff. */
export function createSelectionBeamMaterial(
  color: string,
  initialThemeMix = 0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uStrength: { value: 0 },
      uThemeMix: { value: initialThemeMix },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
