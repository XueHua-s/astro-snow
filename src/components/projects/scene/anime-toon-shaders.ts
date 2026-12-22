import * as THREE from 'three';
import type { AnimeToonProfile } from './anime-toon-profiles';
import { SHRINE_LANDMARKS } from './stage-constants';

export interface AnimeToonUniforms {
  uAnimeTime: { value: number };
  uAnimeThemeMix: { value: number };
  uAnimeShadowTint: { value: THREE.Color };
  uAnimeHighlightTint: { value: THREE.Color };
  uAnimeRimColor: { value: THREE.Color };
  uAnimeRimStrength: { value: number };
  uAnimeRimPower: { value: number };
  uAnimeSpecStrength: { value: number };
  uAnimeSpecPower: { value: number };
}

const DIR_SHADOW_RE =
  /directLight\.color\s*\*=\s*\(\s*directLight\.visible\s*&&\s*receiveShadow\s*\)\s*\?\s*getShadow\(\s*directionalShadowMap\[\s*i\s*\][^;]+;\s*#endif\s*RE_Direct\(\s*directLight,\s*geometryPosition,\s*geometryNormal,\s*geometryViewDir,\s*geometryClearcoatNormal,\s*material,\s*reflectedLight\s*\);/;

const DIR_SHADOW_REPLACEMENT = /* glsl */ `gAnimeShadowFactor = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		gAnimeShadowFactor = mix( gAnimeShadowFactor, smoothstep( 0.14, 0.86, gAnimeShadowFactor ), 0.32 );
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		gAnimeShadowFactor = 1.0;`;

/**
 * Rewrites Three.js directional shadow attenuation so cast shadows drive the
 * anime cel ramp into `uAnimeShadowTint` (cool lavender-blue / indigo-violet)
 * instead of multiplying `directLight.color` down to harsh black.
 */
export function buildAnimeLightsFragmentBegin(
  baseChunk: string = THREE.ShaderChunk.lights_fragment_begin,
): string {
  const patched = baseChunk.replace(DIR_SHADOW_RE, DIR_SHADOW_REPLACEMENT);
  if (patched === baseChunk && import.meta.env?.DEV) {
    console.warn(
      '[anime-toon-shaders] Failed to patch Three.js lights_fragment_begin directional shadow chunk.',
    );
  }
  return `gAnimeShadowFactor = 1.0;\n${patched}`;
}

const ANIME_RE_DIRECT_BODY = /* glsl */ `
float gAnimeShadowFactor;
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  float ndl = dot( geometryNormal, directLight.direction );
  float hl = ndl * ANIME_WRAP_SCALE + ANIME_WRAP_BIAS;
  float shadowVis = clamp( gAnimeShadowFactor, 0.0, 1.0 );
  float bandMid = smoothstep( 0.44, 0.54, hl ) * shadowVis;
  float bandLit = smoothstep( 0.75, 0.84, hl ) * shadowVis;
  float castTintDepth = mix( 0.88, 1.0, shadowVis );
  vec3 celRamp = mix( uAnimeShadowTint * ( 0.54 * castTintDepth ), vec3( 1.0 ), bandMid );
  celRamp = mix( celRamp, uAnimeHighlightTint * 1.14, bandLit * 0.42 );
  reflectedLight.directDiffuse += directLight.color * celRamp * BRDF_Lambert( material.diffuseColor );
  if ( uAnimeSpecStrength > 0.001 ) {
    vec3 halfVec = normalize( directLight.direction + geometryViewDir );
    float ndh = max( dot( geometryNormal, halfVec ), 0.0 );
    float specStep = smoothstep( 0.45, 0.56, pow( ndh, uAnimeSpecPower ) );
    reflectedLight.directDiffuse += directLight.color * ( specStep * uAnimeSpecStrength * 0.34 ) * bandMid;
  }
}
`;

const ANIME_SAKURA_SWAY_CHUNK = /* glsl */ `
#include <begin_vertex>
vec4 animePreWorld = modelMatrix * vec4( transformed, 1.0 );
float animeCanopyMask = smoothstep( 1.35, 3.0, animePreWorld.y );
float animeSwayPhase = uAnimeTime * 1.38 + animePreWorld.x * 0.42 + animePreWorld.z * 0.35;
float animeGust = sin( animeSwayPhase ) * 0.072 + sin( animeSwayPhase * 2.13 + animePreWorld.y * 0.75 ) * 0.028;
transformed.x += animeGust * animeCanopyMask;
transformed.z += cos( animeSwayPhase * 0.86 + 1.1 ) * 0.044 * animeCanopyMask;
transformed.y += sin( animeSwayPhase * 1.25 ) * 0.018 * animeCanopyMask;
`;

const [KOI_POND_X, , KOI_POND_Z] = SHRINE_LANDMARKS.koiPond.center;

const ANIME_WATER_SHIMMER_CHUNK = /* glsl */ `
vec2 wUv = vAnimeWorldPos.xz * 1.55;
float waveA = sin( wUv.x * 2.4 + uAnimeTime * 1.65 + cos( wUv.y * 1.9 - uAnimeTime * 1.2 ) );
float waveB = sin( wUv.y * 3.1 - uAnimeTime * 1.35 + sin( wUv.x * 2.1 + uAnimeTime * 0.9 ) );
float caustic = smoothstep( 0.62, 0.94, ( waveA * waveB ) * 0.5 + 0.5 );
float ringDist = length( vAnimeWorldPos.xz - vec2( ${KOI_POND_X.toFixed(2)}, ${KOI_POND_Z.toFixed(2)} ) );
float pondRipple = smoothstep( 0.84, 0.98, sin( ringDist * 9.5 - uAnimeTime * 2.2 ) * 0.5 + 0.5 ) * smoothstep( 2.4, 0.4, ringDist );
vec3 shimmerCol = mix( vec3( 0.82, 0.97, 1.0 ), vec3( 0.62, 0.84, 1.0 ), uAnimeThemeMix );
outgoingLight += shimmerCol * ( caustic * 0.28 + pondRipple * 0.16 );
`;

const ANIME_LANTERN_PULSE_CHUNK = /* glsl */ `
float lanternFlicker = 1.0 + 0.045 * sin( uAnimeTime * 4.2 + vAnimeWorldPos.x * 2.7 + vAnimeWorldPos.z * 1.9 );
totalEmissiveRadiance *= lanternFlicker;
`;

const ANIME_GROUND_PETAL_NIGHT_MASK = /* glsl */ `
float petalCanopyT = smoothstep( 1.25, 2.85, vAnimeWorldPos.y );
totalEmissiveRadiance *= mix( 1.0, mix( 0.16, 1.0, petalCanopyT ), uAnimeThemeMix );
diffuseColor.rgb *= mix( 1.0, mix( 0.68, 1.0, petalCanopyT ), uAnimeThemeMix );
`;

const ANIME_RIM_CHUNK = /* glsl */ `
float animeNdv = clamp( dot( normalize( normal ), normalize( vViewPosition ) ), 0.0, 1.0 );
float animeRimRaw = pow( 1.0 - animeNdv, uAnimeRimPower );
float animeRimStep = smoothstep( 0.36, 0.72, animeRimRaw );
float animeRimUp = clamp( vAnimeWorldNormal.y * 0.5 + 0.58, 0.28, 1.0 );
outgoingLight += uAnimeRimColor * ( animeRimStep * animeRimUp * uAnimeRimStrength );
`;

/**
 * Injects Genshin Impact / Makoto Shinkai 3-band colored cel shading, colored
 * soft directional shadow blending, Fresnel rim lighting, canopy breeze sway,
 * koi pond caustics, and lantern flicker into Three.js MeshToonMaterial.
 */
export function injectAnimeCelShader(
  material: THREE.MeshToonMaterial,
  profile: AnimeToonProfile,
  uniforms: AnimeToonUniforms,
): void {
  const variantKey = [
    'inazuma-anime-toon-v2',
    profile.breezeSway ? 'sway' : 'static',
    profile.foliageWrap ? 'wrap' : 'std',
    profile.waterShimmer ? 'water' : 'solid',
    profile.lanternPulse ? 'pulse' : 'steady',
  ].join(':');

  material.customProgramCacheKey = () => variantKey;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      /* glsl */ `#include <common>
uniform float uAnimeTime;
varying vec3 vAnimeWorldPos;
varying vec3 vAnimeWorldNormal;`,
    );

    if (profile.breezeSway) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        ANIME_SAKURA_SWAY_CHUNK,
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      /* glsl */ `
#include <worldpos_vertex>
vec4 animeWorldVertex = modelMatrix * vec4( transformed, 1.0 );
vAnimeWorldPos = animeWorldVertex.xyz;
vAnimeWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      /* glsl */ `#include <common>
uniform float uAnimeTime;
uniform float uAnimeThemeMix;
uniform vec3 uAnimeShadowTint;
uniform vec3 uAnimeHighlightTint;
uniform vec3 uAnimeRimColor;
uniform float uAnimeRimStrength;
uniform float uAnimeRimPower;
uniform float uAnimeSpecStrength;
uniform float uAnimeSpecPower;
varying vec3 vAnimeWorldPos;
varying vec3 vAnimeWorldNormal;`,
    );

    const directRepl = ANIME_RE_DIRECT_BODY.replace(
      'ANIME_WRAP_SCALE',
      profile.foliageWrap ? '0.38' : '0.50',
    ).replace('ANIME_WRAP_BIAS', profile.foliageWrap ? '0.62' : '0.50');

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_toon_pars_fragment>',
      /* glsl */ `
varying vec3 vViewPosition;
struct ToonMaterial {
  vec3 diffuseColor;
};
${directRepl}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`,
    );

    // FIXED: Route directional cast-shadow attenuation into uAnimeShadowTint.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      buildAnimeLightsFragmentBegin(),
    );

    if (profile.lanternPulse) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${ANIME_LANTERN_PULSE_CHUNK}`,
      );
    } else if (profile.foliageWrap) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${ANIME_GROUND_PETAL_NIGHT_MASK}`,
      );
    }

    const postLight = [
      ANIME_RIM_CHUNK,
      profile.waterShimmer ? ANIME_WATER_SHIMMER_CHUNK : '',
      '#include <opaque_fragment>',
    ].join('\n');

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      postLight,
    );
  };
}
