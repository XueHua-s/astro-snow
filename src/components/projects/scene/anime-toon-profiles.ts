type DualHex = readonly [light: string, dark: string];
type DualNum = readonly [light: number, dark: number];

export interface AnimeToonProfile {
  readonly color: DualHex;
  readonly shadowTint: DualHex;
  readonly highlightTint: DualHex;
  readonly rimColor: DualHex;
  readonly rimStrength: DualNum;
  readonly rimPower: number;
  readonly emissive?: DualHex;
  readonly emissiveIntensity: DualNum;
  readonly specStrength?: number;
  readonly specPower?: number;
  readonly alphaTest?: number;
  readonly doubleSided?: boolean;
  readonly transparent?: boolean;
  readonly depthWrite?: boolean;
  readonly opacity?: DualNum;
  readonly breezeSway?: boolean;
  readonly foliageWrap?: boolean;
  readonly waterShimmer?: boolean;
  readonly lanternPulse?: boolean;
  readonly preserveMap?: boolean;
}

/**
 * Calibrated Genshin Impact Inazuma / Makoto Shinkai anime cel-shading profiles
 * for all 15 MAT_ANIME_* world slots plus the 4 Japanese pedestal restyle slots.
 * Shadows shift into cool pastel lavender-blue (Day) and deep indigo-violet
 * (Night) — never sterile grey PBR.
 */
export const ANIME_TOON_PROFILES: Readonly<Record<string, AnimeToonProfile>> = {
  MAT_ANIME_GRASS: {
    color: ['#4c9b54', '#1d3746'],
    shadowTint: ['#3e6aa8', '#151940'],
    highlightTint: ['#e4f2c8', '#9bbef5'],
    rimColor: ['#bfe8a8', '#5b88c9'],
    rimStrength: [0.14, 0.14],
    rimPower: 3.5,
    emissive: ['#2a552a', '#0c182a'],
    emissiveIntensity: [0.04, 0.08],
  },
  MAT_ANIME_MOSS: {
    color: ['#4d9c54', '#1c423d'],
    shadowTint: ['#4167ab', '#141a3e'],
    highlightTint: ['#e8ffd4', '#86c4d8'],
    rimColor: ['#b4f0a8', '#5298ad'],
    rimStrength: [0.22, 0.18],
    rimPower: 3.0,
    emissive: ['#285930', '#0c2026'],
    emissiveIntensity: [0.04, 0.08],
  },
  MAT_ANIME_FLAGSTONE: {
    color: ['#dad6e2', '#4c4e78'],
    shadowTint: ['#7687cf', '#22214f'],
    highlightTint: ['#fff9f0', '#b8cbff'],
    rimColor: ['#fff6f0', '#96a8eb'],
    rimStrength: [0.16, 0.18],
    rimPower: 3.5,
    emissive: ['#cfc9de', '#1e2142'],
    emissiveIntensity: [0.05, 0.08],
  },
  MAT_ANIME_GRANITE: {
    color: ['#9496b2', '#373b5c'],
    shadowTint: ['#5c69b2', '#1a1b42'],
    highlightTint: ['#fff8ee', '#aebfff'],
    rimColor: ['#dce6ff', '#8397de'],
    rimStrength: [0.24, 0.24],
    rimPower: 3.0,
    emissive: ['#787da0', '#181b38'],
    emissiveIntensity: [0.04, 0.08],
  },
  MAT_ANIME_WATER: {
    color: ['#34b9ee', '#1a4a82'],
    shadowTint: ['#3a7ecc', '#13224e'],
    highlightTint: ['#e8fcff', '#a8d8ff'],
    rimColor: ['#e8fbff', '#9dd8ff'],
    rimStrength: [0.36, 0.34],
    rimPower: 2.4,
    emissive: ['#2094d4', '#2466b0'],
    emissiveIntensity: [0.18, 0.38],
    specStrength: 0.42,
    specPower: 36,
    transparent: true,
    depthWrite: false,
    opacity: [0.76, 0.84],
    waterShimmer: true,
  },
  MAT_ANIME_VERMILION: {
    color: ['#e84e3d', '#cf3f3a'],
    shadowTint: ['#8f3e7a', '#42163d'],
    highlightTint: ['#ffe8cf', '#ffbfa8'],
    rimColor: ['#ffc0a8', '#ff9882'],
    rimStrength: [0.28, 0.3],
    rimPower: 2.8,
    emissive: ['#a82c22', '#4a151c'],
    emissiveIntensity: [0.07, 0.18],
    specStrength: 0.18,
    specPower: 24,
  },
  MAT_ANIME_DARK_WOOD: {
    color: ['#543634', '#2e1f2e'],
    shadowTint: ['#3f3262', '#1a1436'],
    highlightTint: ['#f5dcc8', '#a692c8'],
    rimColor: ['#d2a79d', '#8e73a6'],
    rimStrength: [0.2, 0.22],
    rimPower: 3.2,
    emissive: ['#342022', '#171022'],
    emissiveIntensity: [0.04, 0.08],
    specStrength: 0.14,
    specPower: 22,
  },
  MAT_ANIME_ROOF_SLATE: {
    color: ['#314c7e', '#262852'],
    shadowTint: ['#2c3370', '#161538'],
    highlightTint: ['#cde6ff', '#b9b4ff'],
    rimColor: ['#9ed8ff', '#bca8ff'],
    rimStrength: [0.4, 0.42],
    rimPower: 2.5,
    emissive: ['#1c3059', '#191a40'],
    emissiveIntensity: [0.06, 0.12],
    specStrength: 0.36,
    specPower: 26,
  },
  MAT_ANIME_GOLD: {
    color: ['#efb950', '#f5c05a'],
    shadowTint: ['#ad704c', '#613b2c'],
    highlightTint: ['#fff8d2', '#ffefc0'],
    rimColor: ['#fff6c8', '#ffeaa6'],
    rimStrength: [0.38, 0.42],
    rimPower: 2.6,
    emissive: ['#c28826', '#d8902a'],
    emissiveIntensity: [0.14, 0.42],
    specStrength: 0.48,
    specPower: 32,
  },
  MAT_ANIME_SHIMENAWA: {
    color: ['#e4c582', '#826e5c'],
    shadowTint: ['#917fa8', '#35284c'],
    highlightTint: ['#fff7dc', '#e6cfac'],
    rimColor: ['#fff5d6', '#dec298'],
    rimStrength: [0.22, 0.22],
    rimPower: 3.0,
    emissive: ['#b08f52', '#3a2d24'],
    emissiveIntensity: [0.06, 0.12],
  },
  MAT_ANIME_SHIDE: {
    color: ['#fffaf4', '#dad2f4'],
    shadowTint: ['#9caae4', '#56568e'],
    highlightTint: ['#ffffff', '#fff6e4'],
    rimColor: ['#ffffff', '#fff2dc'],
    rimStrength: [0.26, 0.28],
    rimPower: 2.8,
    emissive: ['#fff6ea', '#ffe2b6'],
    emissiveIntensity: [0.16, 0.38],
    doubleSided: true,
  },
  MAT_ANIME_SHOJI_GLOW: {
    color: ['#ffebc4', '#ffdc96'],
    shadowTint: ['#dfa480', '#c8804a'],
    highlightTint: ['#fff9e8', '#fff0c8'],
    rimColor: ['#fff5d8', '#ffd88a'],
    rimStrength: [0.22, 0.36],
    rimPower: 2.6,
    emissive: ['#ffc06a', '#ffa636'],
    emissiveIntensity: [0.68, 2.65],
    lanternPulse: true,
  },
  MAT_ANIME_LANTERN_GLOW: {
    color: ['#ffe5ae', '#ffd272'],
    shadowTint: ['#db9872', '#c8763a'],
    highlightTint: ['#fff8e0', '#ffeaad'],
    rimColor: ['#fff2c8', '#ffc96c'],
    rimStrength: [0.26, 0.44],
    rimPower: 2.4,
    emissive: ['#ffb656', '#ff9c26'],
    emissiveIntensity: [0.85, 3.6],
    lanternPulse: true,
  },
  MAT_ANIME_SAKURA_BARK: {
    color: ['#5a3b44', '#2c1d30'],
    shadowTint: ['#3c2f5e', '#18122e'],
    highlightTint: ['#f2ceda', '#a884b8'],
    rimColor: ['#ebb8cf', '#a67bb4'],
    rimStrength: [0.24, 0.26],
    rimPower: 2.8,
    emissive: ['#38222a', '#171022'],
    emissiveIntensity: [0.04, 0.09],
  },
  MAT_ANIME_SAKURA_FOLIAGE: {
    color: ['#fff2f7', '#eab4da'],
    shadowTint: ['#9c86d4', '#584492'],
    highlightTint: ['#fff9fc', '#ffdbf0'],
    rimColor: ['#fff0f7', '#ffbce0'],
    rimStrength: [0.34, 0.42],
    rimPower: 2.4,
    emissive: ['#ffc8e0', '#c96cae'],
    emissiveIntensity: [0.18, 0.34],
    alphaTest: 0.35,
    doubleSided: true,
    breezeSway: true,
    foliageWrap: true,
    preserveMap: true,
  },
  PEDESTAL_GRANITE: {
    color: ['#4e5060', '#2b2d42'],
    shadowTint: ['#3a4172', '#161734'],
    highlightTint: ['#e8ecff', '#a2b2ec'],
    rimColor: ['#c8d6f8', '#7d92d8'],
    rimStrength: [0.22, 0.24],
    rimPower: 3.0,
    emissive: ['#34374a', '#16182c'],
    emissiveIntensity: [0.04, 0.08],
    specStrength: 0.12,
    specPower: 24,
  },
  PEDESTAL_CEDAR: {
    color: ['#5e5058', '#362d40'],
    shadowTint: ['#423868', '#1a1532'],
    highlightTint: ['#f2ded8', '#b09cc8'],
    rimColor: ['#d8bcc2', '#947eb0'],
    rimStrength: [0.2, 0.22],
    rimPower: 3.0,
    emissive: ['#3c303a', '#1b1528'],
    emissiveIntensity: [0.04, 0.08],
    specStrength: 0.16,
    specPower: 24,
  },
  PEDESTAL_BRASS: {
    color: ['#daa958', '#e4b562'],
    shadowTint: ['#9c6848', '#58382c'],
    highlightTint: ['#fff5ce', '#ffebb8'],
    rimColor: ['#fff2c0', '#ffe49e'],
    rimStrength: [0.34, 0.38],
    rimPower: 2.6,
    emissive: ['#ad7c2c', '#c8882c'],
    emissiveIntensity: [0.1, 0.34],
    specStrength: 0.42,
    specPower: 30,
  },
  PEDESTAL_LACQUER: {
    color: ['#34405e', '#1c2540'],
    shadowTint: ['#242c54', '#10142c'],
    highlightTint: ['#c8deff', '#8eaef0'],
    rimColor: ['#a4c6f8', '#7294de'],
    rimStrength: [0.26, 0.28],
    rimPower: 2.6,
    emissive: ['#202c46', '#141d38'],
    emissiveIntensity: [0.08, 0.16],
    specStrength: 0.32,
    specPower: 28,
    transparent: true,
    opacity: [0.94, 0.96],
  },
};

export const PEDESTAL_RESTYLE_MAP: Readonly<Record<string, string>> = {
  MAT_STAGE_PORCELAIN: 'PEDESTAL_GRANITE',
  MAT_STAGE_TRIM_SILVER: 'PEDESTAL_CEDAR',
  MAT_STAGE_TRIM_GOLD: 'PEDESTAL_BRASS',
  MAT_CRYSTAL_ACCENT: 'PEDESTAL_LACQUER',
};
