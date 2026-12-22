import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { ANIME_SKY_NOISE_GLSL } from './anime-sky-noise';

const ANIME_SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;

  void main() {
    vec4 wp = modelMatrix * vec4( position, 1.0 );
    vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const ANIME_SKY_FRAGMENT_SOURCE = /* glsl */ `
  uniform float uTime;
  uniform float uThemeMix;
  uniform vec3 uDayFogColor;
  uniform vec3 uNightFogColor;

  varying vec3 vWorldPosition;

  ${ANIME_SKY_NOISE_GLSL}

  void main() {
    // 100% seamless 3D view ray on S^2 (zero atan -> zero vertical seam at any
    // 360-degree orbit or pitch). Calibrated for the mountaintop shrine overlook.
    vec3 dir = normalize( vWorldPosition - cameraPosition );
    float h = clamp( ( dir.y + 0.215 ) / 0.29, 0.0, 1.0 );
    float zenithT = clamp( ( dir.y + 0.105 ) / 0.38, 0.0, 1.0 );

    vec3 driftDir = rotateY3( dir, uTime * 0.0038 );
    vec3 sunDir = normalize( vec3( 0.52, 0.34, -0.78 ) );
    float sunDot = max( dot( dir, sunDir ), 0.0 );
    float sakuraHorizonBand =
      smoothstep( -0.22, -0.12, dir.y ) * ( 1.0 - smoothstep( -0.10, 0.03, dir.y ) );
    float lowerFogVeil = 1.0 - smoothstep( -0.36, -0.185, dir.y );

    // Seamless 3D below-rim sea-of-clouds haze (coherent branch skips off-band)
    float seaMask =
      smoothstep( -0.35, -0.22, dir.y ) * ( 1.0 - smoothstep( -0.15, -0.075, dir.y ) );
    float seaNoise = 0.0;
    float seaAlpha = 0.0;
    if ( seaMask > 0.001 ) {
      vec3 seaPos = vec3( driftDir.x * 4.2, driftDir.y * 8.8, driftDir.z * 4.2 );
      seaNoise = fbm3_4( seaPos );
      seaAlpha = smoothstep( 0.40, 0.60, seaNoise ) * seaMask;
    }

    // Ultra-crisp 6-octave 3D Makoto Shinkai sculpted cumulus + ridged billows
    float cloudBandMask =
      smoothstep( -0.195, -0.11, dir.y ) *
      ( 1.0 - smoothstep( 0.17, 0.40, dir.y ) );
    float cloudAlpha = 0.0;
    float crownLight = 0.5;
    float silverRim = 0.0;
    if ( cloudBandMask > 0.001 ) {
      vec3 cloudBase = vec3( driftDir.x * 2.75, ( driftDir.y + 0.16 ) * 4.5, driftDir.z * 2.75 );
      vec3 warp = vec3(
        snoise3( cloudBase * 1.15 + vec3( 2.1, 0.4, 1.7 ) ),
        snoise3( cloudBase * 1.15 + vec3( 5.7, 3.3, 4.9 ) ),
        snoise3( cloudBase * 1.15 + vec3( 8.4, 6.2, 2.3 ) )
      );
      vec3 billowPos = cloudBase + warp * 0.36;
      float macroBillow = fbm3_6( billowPos );
      float ridgedPuffs = ridgedBillow3( billowPos * 1.85 + vec3( 0.0, -0.32, 0.0 ) );
      float fineFringe = snoise3( billowPos * 7.5 ) * 0.045;
      float cloudField = macroBillow * 0.74 + ridgedPuffs * 0.26 + fineFringe;
      cloudAlpha = smoothstep( 0.475, 0.545, cloudField ) * cloudBandMask;
      if ( cloudAlpha > 0.001 ) {
        float sunSample = fbm3_4( billowPos + sunDir * 0.28 );
        crownLight = smoothstep(
          0.24,
          0.66,
          ( macroBillow - sunSample * 0.52 ) + ridgedPuffs * 0.26 + ( dir.y + 0.14 ) * 1.25 + 0.20
        );
        silverRim = smoothstep( 0.48, 0.74, ridgedPuffs ) * smoothstep( 0.46, 0.80, crownLight );
      }
    }

    vec3 daySky = vec3( 0.0 );
    if ( uThemeMix < 0.999 ) {
      vec3 dayMistFog = uDayFogColor;
      vec3 dayHorizon = vec3( 0.99, 0.905, 0.945 );
      vec3 dayMid     = vec3( 0.34, 0.71, 0.99 );
      vec3 dayZenith  = vec3( 0.13, 0.44, 0.89 );
      daySky = mix( dayMistFog, dayHorizon, smoothstep( -0.27, -0.16, dir.y ) );
      daySky = mix( daySky, dayMid, smoothstep( 0.13, 0.54, h ) );
      daySky = mix( daySky, dayZenith, smoothstep( 0.24, 1.0, zenithT ) );
      daySky += vec3( 1.0, 0.955, 0.85 ) * pow( sunDot, 5.2 ) * 0.24;
      daySky = mix( daySky, vec3( 0.99, 0.895, 0.938 ), sakuraHorizonBand * 0.24 );

      if ( seaAlpha > 0.001 ) {
        vec3 daySeaCol = mix(
          vec3( 0.83, 0.90, 0.99 ),
          vec3( 1.00, 0.975, 0.955 ),
          smoothstep( 0.44, 0.70, seaNoise )
        );
        daySky = mix( daySky, daySeaCol, seaAlpha * 0.76 );
      }

      if ( cloudAlpha > 0.001 ) {
        vec3 cloudUnder = mix( vec3( 0.66, 0.79, 0.965 ), vec3( 0.94, 0.85, 0.94 ), sakuraHorizonBand );
        vec3 cloudMid   = vec3( 0.91, 0.955, 1.00 );
        vec3 cloudTop   = vec3( 1.00, 0.992, 0.955 );
        vec3 dayCloudCol = mix( cloudUnder, cloudMid, smoothstep( 0.16, 0.52, crownLight ) );
        dayCloudCol = mix( dayCloudCol, cloudTop, smoothstep( 0.46, 0.82, crownLight ) );
        dayCloudCol += vec3( 1.0, 0.965, 0.86 ) * ( silverRim * 0.16 + pow( sunDot, 4.0 ) * 0.11 );
        daySky = mix( daySky, dayCloudCol, cloudAlpha * 0.90 );
      }

      float cirrusMask = smoothstep( -0.07, 0.04, dir.y ) * ( 1.0 - smoothstep( 0.28, 0.52, dir.y ) );
      if ( cirrusMask > 0.001 ) {
        vec3 cirrusDir = rotateY3( dir, uTime * 0.0062 );
        vec3 cirrusPos = vec3( cirrusDir.x * 2.1, cirrusDir.y * 10.5, cirrusDir.z * 5.6 );
        float cirrusField = fbm3_4( cirrusPos ) * 0.78 + ( snoise3( cirrusPos * 4.4 ) * 0.5 + 0.5 ) * 0.22;
        float cirrus = smoothstep( 0.56, 0.73, cirrusField ) * cirrusMask;
        daySky = mix( daySky, vec3( 0.99, 0.985, 1.00 ), cirrus * 0.36 );
      }

      daySky = mix( daySky, dayMistFog, lowerFogVeil * 0.86 );
    }

    vec3 nightSky = vec3( 0.0 );
    if ( uThemeMix > 0.001 ) {
      vec3 nightMistFog = uNightFogColor;
      vec3 nightHorizon = vec3( 0.20, 0.145, 0.33 );
      vec3 nightMid     = vec3( 0.065, 0.085, 0.22 );
      vec3 nightZenith  = vec3( 0.028, 0.044, 0.128 );
      nightSky = mix( nightMistFog, nightHorizon, smoothstep( -0.27, -0.16, dir.y ) );
      nightSky = mix( nightSky, nightMid, smoothstep( 0.16, 0.56, h ) );
      nightSky = mix( nightSky, nightZenith, smoothstep( 0.24, 1.0, zenithT ) );

      // Subtle painted diagonal Milky Way lavender-cyan nebula band (pure 3D dot)
      vec3 mwNormal = normalize( vec3( 0.56, 0.42, 0.71 ) );
      float mwBand = exp( -pow( abs( dot( dir, mwNormal ) ) * 4.2, 2.0 ) );
      float mwVis = smoothstep( -0.16, 0.04, dir.y );
      if ( mwBand * mwVis > 0.01 ) {
        float mwCloud = fbm3_4( dir * 5.2 + vec3( 1.7, 3.1, 2.4 ) );
        float mwRift = smoothstep( 0.36, 0.72, mwCloud );
        vec3 mwCol = mix( vec3( 0.24, 0.26, 0.54 ), vec3( 0.46, 0.32, 0.62 ), mwCloud );
        nightSky += mwCol * mwBand * mwRift * mwVis * 0.28;
      }

      if ( seaAlpha > 0.001 ) {
        vec3 nightSeaCol = mix(
          vec3( 0.12, 0.12, 0.27 ),
          vec3( 0.25, 0.21, 0.42 ),
          smoothstep( 0.44, 0.70, seaNoise )
        );
        nightSky = mix( nightSky, nightSeaCol, seaAlpha * 0.46 );
      }

      // Razor-sharp full moon with subtle procedural lunar maria detail
      vec3 moonDir = normalize( vec3( -0.015, -0.022, -0.9996 ) );
      float moonCos = dot( dir, moonDir );
      float moonAngle = acos( clamp( moonCos, -1.0, 1.0 ) );
      float moonDisc = smoothstep( 0.0245, 0.0226, moonAngle );
      float moonInnerGlow = exp( -moonAngle * 18.0 ) * 0.56;
      float moonOuterHalo = exp( -moonAngle * 5.0 ) * 0.24;

      if ( cloudAlpha > 0.001 ) {
        float moonCloudRim = pow( max( moonCos, 0.0 ), 4.0 );
        vec3 nightCloudCol = mix( vec3( 0.13, 0.13, 0.29 ), vec3( 0.34, 0.28, 0.51 ), crownLight );
        nightCloudCol += vec3( 0.50, 0.46, 0.68 ) * moonCloudRim * silverRim * 0.62;
        nightSky = mix( nightSky, nightCloudCol, cloudAlpha * 0.36 );
      }

      nightSky += vec3( 0.84, 0.82, 1.00 ) * moonOuterHalo;
      nightSky += vec3( 1.00, 0.95, 0.85 ) * moonInnerGlow;
      if ( moonDisc > 0.001 ) {
        float maria = fbm3_4( dir * 64.0 + vec3( 3.2, 1.4, 5.8 ) );
        vec3 moonSurface = mix( vec3( 0.91, 0.87, 0.80 ), vec3( 1.00, 0.985, 0.93 ), smoothstep( 0.30, 0.74, maria ) );
        nightSky = mix( nightSky, moonSurface, moonDisc );
      }

      // 100% seamless 3D dual-layer pinpoint starfield (zero atan seam!)
      float starHorizonFade = smoothstep( -0.17, -0.06, dir.y ) * ( 1.0 - moonDisc ) * ( 1.0 - cloudAlpha * 0.72 );
      if ( starHorizonFade > 0.001 ) {
        vec3 heroStars = starLayer3D( dir, 66.0, 0.915, 0.14, uTime ) * 1.35;
        vec3 fineStars = starLayer3D( dir + vec3( 0.37, 0.19, 0.61 ), 142.0, 0.865, 0.125, uTime * 1.15 ) * 0.92;
        nightSky += ( heroStars + fineStars ) * starHorizonFade;
      }

      nightSky = mix( nightSky, nightMistFog, lowerFogVeil * 0.86 );
    }

    vec3 finalSky = mix( daySky, nightSky, uThemeMix );
    gl_FragColor = vec4( finalSky, 1.0 );
  }
`;

function hexToSrgbVec3(hex: string): THREE.Vector3 {
  const rgb = { r: 0, g: 0, b: 0 };
  new THREE.Color(hex).getRGB(rgb, THREE.SRGBColorSpace);
  return new THREE.Vector3(rgb.r, rgb.g, rgb.b);
}

/**
 * 100% seamless 3D Makoto Shinkai / Genshin Impact Inazuma painted anime sky
 * dome rendered on a BackSide sphere with fog disabled (zero atan seams at any
 * 360° orbit angle, Retina-crisp 6-octave 3D cumulus + 3D seamless starfield).
 */
export function createAnimeSkyMaterial(
  initialThemeMix: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'MAT_ANIME_SKY_DOME',
    vertexShader: ANIME_SKY_VERTEX,
    fragmentShader: ANIME_SKY_FRAGMENT_SOURCE,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
      uDayFogColor: {
        value: hexToSrgbVec3(SCENE_THEME_PALETTES.light.fogColor),
      },
      uNightFogColor: {
        value: hexToSrgbVec3(SCENE_THEME_PALETTES.dark.fogColor),
      },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}
