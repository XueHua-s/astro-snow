import * as THREE from 'three';

const ANIME_SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;

  void main() {
    vec4 wp = modelMatrix * vec4( position, 1.0 );
    vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ANIME_SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uThemeMix;

  varying vec3 vWorldPosition;

  float hash21( vec2 p ) {
    p = fract( p * vec2( 234.34, 435.345 ) );
    p += dot( p, p + 34.23 );
    return fract( p.x * p.y );
  }

  float noise2( vec2 p ) {
    vec2 i = floor( p );
    vec2 f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    float a = hash21( i );
    float b = hash21( i + vec2( 1.0, 0.0 ) );
    float c = hash21( i + vec2( 0.0, 1.0 ) );
    float d = hash21( i + vec2( 1.0, 1.0 ) );
    return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
  }

  float fbmCloud( vec2 p ) {
    float v = 0.0;
    float a = 0.54;
    mat2 rot = mat2( 0.8, 0.6, -0.6, 0.8 );
    for ( int i = 0; i < 4; i ++ ) {
      v += a * noise2( p );
      p = rot * p * 2.05 + vec2( 1.3, 0.7 );
      a *= 0.48;
    }
    return v;
  }

  void main() {
    // Infinite-horizon view ray so sky gradient, clouds, and moon stay crisp
    // regardless of camera orbit height or focus distance.
    vec3 dir = normalize( vWorldPosition - cameraPosition );
    float h = clamp( ( dir.y + 0.115 ) / 0.28, 0.0, 1.0 );
    float zenithT = clamp( ( dir.y + 0.045 ) / 0.42, 0.0, 1.0 );

    // --- Light Mode: Makoto Shinkai Spring Cerulean + Sakura-Peach Horizon ---
    vec3 dayHorizon = vec3( 1.00, 0.90, 0.94 );
    vec3 dayMist    = vec3( 0.78, 0.90, 0.99 );
    vec3 dayMid     = vec3( 0.42, 0.76, 0.99 );
    vec3 dayZenith  = vec3( 0.19, 0.52, 0.92 );
    vec3 daySky = mix( dayHorizon, dayMist, smoothstep( 0.0, 0.22, h ) );
    daySky = mix( daySky, dayMid, smoothstep( 0.18, 0.58, h ) );
    daySky = mix( daySky, dayZenith, smoothstep( 0.34, 1.0, zenithT ) );

    // Soft sunlit warmth glow toward upper-right sun direction
    vec3 sunDir = normalize( vec3( 0.52, 0.36, -0.78 ) );
    float sunDot = max( dot( dir, sunDir ), 0.0 );
    daySky += vec3( 1.0, 0.94, 0.82 ) * pow( sunDot, 6.0 ) * 0.22;

    // Stylized layered cel anime cumulus clouds visible behind sakura vista
    float az = atan( dir.x, -dir.z );
    vec2 cloudUvA = vec2( az * 2.4 + uTime * 0.008, ( dir.y + 0.11 ) * 9.5 );
    vec2 cloudUvB = vec2( az * 4.2 - uTime * 0.005, ( dir.y + 0.11 ) * 14.0 );
    float cA = fbmCloud( cloudUvA );
    float cB = fbmCloud( cloudUvB );
    float cloudBandMask =
      smoothstep( -0.095, -0.03, dir.y ) *
      ( 1.0 - smoothstep( 0.12, 0.36, dir.y ) );
    float cloudDensity = smoothstep( 0.48, 0.72, cA * 0.72 + cB * 0.28 ) * cloudBandMask;
    float cloudLitTop = smoothstep( 0.46, 0.66, cA + dir.y * 1.1 );
    vec3 dayCloudShade = vec3( 0.78, 0.86, 0.98 );
    vec3 dayCloudLit   = vec3( 1.00, 0.98, 0.96 );
    vec3 dayCloudCol   = mix( dayCloudShade, dayCloudLit, cloudLitTop );
    daySky = mix( daySky, dayCloudCol, cloudDensity * 0.72 );

    // --- Dark Mode: Inazuma Night Sakura Twilight + Moon + Starfield ---
    vec3 nightHorizon = vec3( 0.23, 0.15, 0.33 );
    vec3 nightMist    = vec3( 0.11, 0.11, 0.24 );
    vec3 nightMid     = vec3( 0.08, 0.10, 0.24 );
    vec3 nightZenith  = vec3( 0.04, 0.06, 0.15 );
    vec3 nightSky = mix( nightHorizon, nightMist, smoothstep( 0.0, 0.22, h ) );
    nightSky = mix( nightSky, nightMid, smoothstep( 0.18, 0.56, h ) );
    nightSky = mix( nightSky, nightZenith, smoothstep( 0.32, 1.0, zenithT ) );

    // Soft moonlit dusk-cloud silhouettes
    vec3 nightCloudCol = mix( vec3( 0.16, 0.14, 0.32 ), vec3( 0.34, 0.26, 0.48 ), cloudLitTop );
    nightSky = mix( nightSky, nightCloudCol, cloudDensity * 0.32 );

    // Glowing anime moon positioned cleanly inside the open sky vista above Central Shrine
    vec3 moonDir = normalize( vec3( -0.015, -0.002, -0.9998 ) );
    float moonCos = dot( dir, moonDir );
    float moonAngle = acos( clamp( moonCos, -1.0, 1.0 ) );
    float moonDisc = smoothstep( 0.024, 0.0185, moonAngle );
    float moonInnerGlow = exp( -moonAngle * 18.0 ) * 0.56;
    float moonOuterHalo = exp( -moonAngle * 5.0 ) * 0.24;
    nightSky += vec3( 0.86, 0.82, 1.0 ) * moonOuterHalo;
    nightSky += vec3( 1.0, 0.94, 0.84 ) * moonInnerGlow;
    nightSky = mix( nightSky, vec3( 1.0, 0.97, 0.90 ), moonDisc );

    // Crisp twinkling starfield across visible upper sky
    vec2 starGrid = vec2( az * 34.0, ( dir.y + 0.12 ) * 52.0 );
    vec2 starCell = floor( starGrid );
    vec2 starLocal = fract( starGrid ) - 0.5;
    float starRnd = hash21( starCell );
    float starPresence = step( 0.935, starRnd );
    float starDist = length( starLocal - ( vec2( hash21( starCell + 3.1 ), hash21( starCell + 7.7 ) ) - 0.5 ) * 0.55 );
    float starCore = smoothstep( 0.16, 0.02, starDist ) * starPresence;
    float twinkle = 0.62 + 0.38 * sin( uTime * ( 2.2 + starRnd * 3.5 ) + starRnd * 40.0 );
    float starHorizonFade = smoothstep( -0.065, 0.01, dir.y ) * ( 1.0 - moonDisc );
    vec3 starTint = mix( vec3( 0.86, 0.92, 1.0 ), vec3( 1.0, 0.86, 0.95 ), fract( starRnd * 13.7 ) );
    nightSky += starTint * starCore * twinkle * starHorizonFade * 1.15;

    vec3 finalSky = mix( daySky, nightSky, uThemeMix );
    gl_FragColor = vec4( finalSky, 1.0 );
  }
`;

/**
 * Makoto Shinkai / Genshin Impact Inazuma painted anime sky dome rendered on a
 * BackSide sphere with fog disabled so zenith sky, cel clouds, anime moon, and
 * twinkling stars stay razor-sharp while blending smoothly into horizon mist.
 */
export function createAnimeSkyMaterial(
  initialThemeMix: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'MAT_ANIME_SKY_DOME',
    vertexShader: ANIME_SKY_VERTEX,
    fragmentShader: ANIME_SKY_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uThemeMix: { value: initialThemeMix },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}
