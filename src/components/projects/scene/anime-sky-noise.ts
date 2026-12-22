/**
 * Seamless 3D procedural GLSL helpers for the Makoto Shinkai / Genshin Impact
 * sky dome: fast 3D simplex noise, 4/6-octave FBM, ridged cauliflower billow
 * noise, continuous SO(3) Y-axis rotation, and O(1) seamless 3D voxel stars.
 * Zero `atan()` calls anywhere -> mathematically 0 seams at 360° × 180°.
 */
export const ANIME_SKY_NOISE_GLSL = /* glsl */ `
  vec3 rotateY3( vec3 p, float a ) {
    float c = cos( a );
    float s = sin( a );
    return vec3( c * p.x - s * p.z, p.y, s * p.x + c * p.z );
  }

  vec3 hash33( vec3 p ) {
    p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
    p += dot( p, p.yxz + 33.33 );
    return fract( ( p.xxy + p.yxx ) * p.zyx );
  }

  vec4 mod289_4( vec4 x ) { return x - floor( x * ( 1.0 / 289.0 ) ) * 289.0; }
  vec3 mod289_3( vec3 x ) { return x - floor( x * ( 1.0 / 289.0 ) ) * 289.0; }
  vec4 permute4( vec4 x ) { return mod289_4( ( ( x * 34.0 ) + 10.0 ) * x ); }
  vec4 taylorInvSqrt( vec4 r ) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise3( vec3 v ) {
    const vec2 C = vec2( 1.0 / 6.0, 1.0 / 3.0 );
    const vec4 D = vec4( 0.0, 0.5, 1.0, 2.0 );
    vec3 i  = floor( v + dot( v, C.yyy ) );
    vec3 x0 = v - i + dot( i, C.xxx );
    vec3 g = step( x0.yzx, x0.xyz );
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289_3( i );
    vec4 p = permute4( permute4( permute4(
      i.z + vec4( 0.0, i1.z, i2.z, 1.0 ) )
      + i.y + vec4( 0.0, i1.y, i2.y, 1.0 ) )
      + i.x + vec4( 0.0, i1.x, i2.x, 1.0 ) );
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor( p * ns.z * ns.z );
    vec4 x_ = floor( j * ns.z );
    vec4 y_ = floor( j - 7.0 * x_ );
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs( x ) - abs( y );
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor( b0 ) * 2.0 + 1.0;
    vec4 s1 = floor( b1 ) * 2.0 + 1.0;
    vec4 sh = -step( h, vec4( 0.0 ) );
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3( a0.xy, h.x );
    vec3 p1 = vec3( a0.zw, h.y );
    vec3 p2 = vec3( a1.xy, h.z );
    vec3 p3 = vec3( a1.zw, h.w );
    vec4 norm = taylorInvSqrt( vec4( dot( p0, p0 ), dot( p1, p1 ), dot( p2, p2 ), dot( p3, p3 ) ) );
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max( 0.5 - vec4( dot( x0, x0 ), dot( x1, x1 ), dot( x2, x2 ), dot( x3, x3 ) ), 0.0 );
    m = m * m;
    return 105.0 * dot( m * m, vec4( dot( p0, x0 ), dot( p1, x1 ), dot( p2, x2 ), dot( p3, x3 ) ) );
  }

  float fbm3_4( vec3 p ) {
    float v = 0.0;
    float a = 0.52;
    for ( int i = 0; i < 4; i ++ ) {
      v += a * ( snoise3( p ) * 0.5 + 0.5 );
      p = p * 2.04 + vec3( 13.1, 7.7, 5.3 );
      a *= 0.49;
    }
    return v;
  }

  float fbm3_6( vec3 p ) {
    float v = 0.0;
    float a = 0.50;
    for ( int i = 0; i < 6; i ++ ) {
      v += a * ( snoise3( p ) * 0.5 + 0.5 );
      p = p * 2.06 + vec3( 11.7, 5.9, 9.3 );
      a *= 0.50;
    }
    return v;
  }

  float ridgedBillow3( vec3 p ) {
    float v = 0.0;
    float a = 0.55;
    for ( int i = 0; i < 4; i ++ ) {
      float n = 1.0 - abs( snoise3( p ) );
      v += a * n * n;
      p = p * 2.12 + vec3( 4.3, 8.9, 6.1 );
      a *= 0.48;
    }
    return v;
  }

  // O(1) seamless 3D voxel star layer: every star stays strictly inside
  // [0.22, 0.78]^3 so pinpoint discs never clip across voxel boundaries.
  vec3 starLayer3D( vec3 dir, float scale, float threshold, float coreRad, float time ) {
    vec3 sp = dir * scale;
    vec3 cell = floor( sp );
    vec3 local = fract( sp );
    vec3 rnd = hash33( cell );
    float present = step( threshold, rnd.x );
    vec3 center = 0.22 + 0.56 * rnd;
    float d = length( local - center );
    float core = smoothstep( coreRad, coreRad * 0.14, d ) * present;
    float twinkle = 0.64 + 0.36 * sin( time * ( 1.8 + rnd.y * 3.4 ) + rnd.z * 62.8 );
    vec3 tint = mix( vec3( 0.80, 0.91, 1.0 ), vec3( 1.0, 0.87, 0.94 ), rnd.y );
    tint = mix( tint, vec3( 1.0, 0.97, 0.86 ), step( 0.72, rnd.z ) );
    return tint * core * twinkle;
  }
`;
