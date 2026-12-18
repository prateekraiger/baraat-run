import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type {
  CityId,
  DancerKind,
  Entity,
  FestivalId,
  GateKind,
  ObstacleKind,
  PickupKind,
} from '../engine/types';

// Palette tokens matching CONFIG.COLORS & classic Baraat Run art direction
export const PAL = {
  ink: 0x0b1526,
  indigo: 0x1d3557,
  slate: 0x5a6b8a,
  night: 0x474d68,
  nightD: 0x272c47,
  cream: 0xfff3d6,
  white: 0xffffff,
  glow: 0xffe9a8,
  marigold: 0xffb627,
  amber: 0xb96a1b,
  orange: 0xf2762e,
  chilli: 0xe4572e,
  rose: 0xc9184a,
  pink: 0xef476f,
  blush: 0xff8fa3,
  plum: 0x5e2140,
  teal: 0x0e7c7b,
  tealB: 0x2ec4b6,
  mint: 0x7fe3d4,
  blue: 0x4361ee,
  sky: 0x4cc9f0,
  paleSky: 0xbfe7f7,
  purple: 0x7b2cbf,
  brown: 0x9a5b23,
  wood: 0x6b4423,
  skinL: 0xe0ac69,
  skinM: 0xc68642,
  skinD: 0x8d5524,
  sand: 0xe9d6ac,
  sandD: 0xcdae7c,
  mauve: 0xa07e8e,
  green: 0x2e9e5b,
} as const;

export const SKIN_TONES = [PAL.skinD, PAL.amber, PAL.skinM, PAL.skinL, PAL.wood] as const;

export function hexToNum(hex: string | null | undefined, fallback: number = PAL.teal): number {
  if (!hex || typeof hex !== 'string') return fallback;
  const cleaned = hex.trim();
  if (cleaned.startsWith('#')) {
    const parsed = parseInt(cleaned.slice(1), 16);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export interface StreetThemeSpec {
  name: string;
  road: number;
  pave: number;
  pave2: number;
  markAlpha: number;
  bld: readonly number[];
  win: number;
  lit: number;
  glow: number;
  tintColor: number;
  tintAlpha: number;
}

export const STREET_THEMES: readonly StreetThemeSpec[] = [
  {
    name: 'Day',
    road: PAL.sand,
    pave: PAL.sandD,
    pave2: PAL.skinM,
    markAlpha: 0.85,
    bld: [PAL.teal, PAL.pink, PAL.marigold, PAL.blue, PAL.purple, PAL.orange, PAL.teal, PAL.rose],
    win: PAL.paleSky,
    lit: PAL.glow,
    glow: 0.22,
    tintColor: 0xffdc8c,
    tintAlpha: 0.08,
  },
  {
    name: 'Golden hour',
    road: PAL.sandD,
    pave: PAL.skinM,
    pave2: PAL.brown,
    markAlpha: 0.8,
    bld: [PAL.teal, PAL.pink, PAL.marigold, PAL.slate, PAL.purple, PAL.amber, PAL.teal, PAL.rose],
    win: PAL.glow,
    lit: PAL.glow,
    glow: 0.5,
    tintColor: 0xff963c,
    tintAlpha: 0.14,
  },
  {
    name: 'Dusk',
    road: PAL.mauve,
    pave: PAL.slate,
    pave2: PAL.night,
    markAlpha: 0.75,
    bld: [PAL.teal, PAL.plum, PAL.amber, PAL.indigo, PAL.night, PAL.brown, PAL.indigo, PAL.plum],
    win: PAL.slate,
    lit: PAL.glow,
    glow: 0.85,
    tintColor: 0x5a328c,
    tintAlpha: 0.18,
  },
  {
    name: 'Night',
    road: PAL.night,
    pave: PAL.indigo,
    pave2: PAL.nightD,
    markAlpha: 0.7,
    bld: [PAL.indigo, PAL.plum, PAL.wood, PAL.indigo, PAL.nightD, PAL.wood, PAL.indigo, PAL.plum],
    win: PAL.indigo,
    lit: PAL.glow,
    glow: 1.0,
    tintColor: 0x141e5a,
    tintAlpha: 0.24,
  },
];

export function resolveStreetTheme(street: number, shopTheme: string): StreetThemeSpec {
  if (shopTheme === 'themeGolden') return STREET_THEMES[1];
  if (shopTheme === 'themeMonsoon') return STREET_THEMES[2];
  if (shopTheme === 'themeNeonNight') return STREET_THEMES[3];
  const idx = Math.max(0, Math.floor((street - 1) % STREET_THEMES.length));
  return STREET_THEMES[idx];
}

// ---- Dhol Skins ----
interface DholSkinLook {
  body: number;
  stripes: readonly number[];
  rope: number;
  face: number;
  peg: number;
}

const DHOL_LOOKS: Record<string, DholSkinLook> = {
  dholClassic: {
    body: PAL.brown,
    stripes: [PAL.chilli, PAL.marigold, PAL.teal, PAL.marigold, PAL.chilli],
    rope: PAL.cream,
    face: PAL.cream,
    peg: PAL.amber,
  },
  dholMarigold: {
    body: PAL.amber,
    stripes: [PAL.marigold, PAL.orange, PAL.cream, PAL.orange, PAL.marigold],
    rope: PAL.cream,
    face: PAL.glow,
    peg: PAL.pink,
  },
  dholRoyal: {
    body: PAL.plum,
    stripes: [PAL.marigold, PAL.purple, PAL.cream, PAL.purple, PAL.marigold],
    rope: PAL.marigold,
    face: PAL.cream,
    peg: PAL.marigold,
  },
  dholNeon: {
    body: PAL.indigo,
    stripes: [PAL.pink, PAL.sky, PAL.purple, PAL.sky, PAL.pink],
    rope: PAL.mint,
    face: PAL.white,
    peg: PAL.sky,
  },
};

export function normalizeDholSkin(skin: string | undefined): string {
  switch (skin) {
    case 'marigold':
    case 'dholMarigold':
      return 'dholMarigold';
    case 'royal':
    case 'dholRoyal':
      return 'dholRoyal';
    case 'neon':
    case 'dholNeon':
      return 'dholNeon';
    default:
      return 'dholClassic';
  }
}

// ---- Character Looks ----
interface CharLook {
  kurta: number;
  vest: number;
  sash: number;
  skin: number;
  trim: number;
}

const CHAR_LOOKS: Record<string, CharLook> = {
  classic: { kurta: PAL.cream, vest: PAL.teal, sash: PAL.pink, skin: PAL.amber, trim: PAL.marigold },
  dj: { kurta: PAL.nightD, vest: PAL.purple, sash: PAL.sky, skin: PAL.amber, trim: PAL.sky },
  groom: { kurta: PAL.cream, vest: PAL.amber, sash: PAL.rose, skin: PAL.skinM, trim: PAL.marigold },
  queen: { kurta: PAL.pink, vest: PAL.teal, sash: PAL.marigold, skin: PAL.skinM, trim: PAL.cream },
  bhangra: { kurta: PAL.marigold, vest: PAL.rose, sash: PAL.teal, skin: PAL.skinD, trim: PAL.cream },
};

export function normalizeCharacterId(charId: string | undefined): string {
  switch (charId) {
    case 'dj':
    case 'dj_bhai':
      return 'dj';
    case 'groom':
      return 'groom';
    case 'queen':
    case 'dhol_queen':
      return 'queen';
    case 'bhangra':
    case 'bhangra_star':
      return 'bhangra';
    default:
      return 'classic';
  }
}

// ---- Outfit Packs ----
const OUTFIT_PACKS: Record<string, readonly number[]> = {
  outfitFestival: [PAL.pink, PAL.teal, PAL.marigold, PAL.blush, PAL.tealB, PAL.skinL],
  outfitRoyal: [PAL.indigo, PAL.blue, PAL.cream, PAL.purple, PAL.amber, PAL.sky],
};

export function resolveDancerColor(outfitPack: string, baseHex: string | null | undefined, seed: number): number {
  const pack = OUTFIT_PACKS[outfitPack];
  if (pack && pack.length > 0) {
    const idx = Math.abs(Math.floor(seed * 3)) % pack.length;
    return pack[idx];
  }
  return hexToNum(baseHex, PAL.teal);
}

// ---- Shared Geometry Helpers ----
export function drawFlower(
  g: Graphics,
  x: number,
  y: number,
  r: number,
  petalColor: number,
  centerColor: number,
): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.58);
  }
  g.fill(petalColor);
  g.circle(x, y, r * 0.42).fill(centerColor);
}

export function drawHeart(g: Graphics, x: number, y: number, s: number, fill: number): void {
  g.moveTo(x, y + s * 0.85)
    .bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.72, y - s * 0.95, x, y - s * 0.32)
    .bezierCurveTo(x + s * 0.72, y - s * 0.95, x + s * 1.25, y + s * 0.1, x, y + s * 0.85)
    .closePath()
    .fill(fill);
}

export function drawShieldIcon(
  g: Graphics,
  x: number,
  y: number,
  s: number,
  fill: number,
  trim: number,
): void {
  g.moveTo(x, y - s)
    .quadraticCurveTo(x + s * 0.85, y - s * 0.78, x + s * 0.82, y - s * 0.1)
    .quadraticCurveTo(x + s * 0.78, y + s * 0.62, x, y + s)
    .quadraticCurveTo(x - s * 0.78, y + s * 0.62, x - s * 0.82, y - s * 0.1)
    .quadraticCurveTo(x - s * 0.85, y - s * 0.78, x, y - s)
    .closePath()
    .fill(fill)
    .stroke({ color: trim, width: Math.max(2, s * 0.16) });

  g.moveTo(x - s * 0.34, y + s * 0.02)
    .lineTo(x - s * 0.08, y + s * 0.3)
    .lineTo(x + s * 0.4, y - s * 0.34)
    .stroke({ color: trim, width: Math.max(2.4, s * 0.2), cap: 'round', join: 'round' });
}

export function drawMusicNote(g: Graphics, x: number, y: number, s: number, fill: number): void {
  g.ellipse(x, y, s * 0.62, s * 0.46).fill(fill);
  g.moveTo(x + s * 0.55, y - s * 0.1)
    .lineTo(x + s * 0.55, y - s * 1.7)
    .stroke({ color: fill, width: Math.max(2, s * 0.22), cap: 'round' });
  g.moveTo(x + s * 0.55, y - s * 1.7)
    .quadraticCurveTo(x + s * 1.25, y - s * 1.45, x + s * 1.05, y - s * 0.75)
    .quadraticCurveTo(x + s * 0.85, y - s * 1.15, x + s * 0.55, y - s * 1.2)
    .closePath()
    .fill(fill);
}

export function drawFlame(
  g: Graphics,
  x: number,
  y: number,
  s: number,
  t: number,
  seed: number,
): void {
  const sway = Math.sin(t * 11 + seed * 3.1) * s * 0.22;
  g.moveTo(x - s * 0.55, y)
    .quadraticCurveTo(x - s * 0.6, y - s * 0.9, x + sway, y - s * 1.7)
    .quadraticCurveTo(x + s * 0.6, y - s * 0.9, x + s * 0.55, y)
    .quadraticCurveTo(x, y + s * 0.35, x - s * 0.55, y)
    .closePath()
    .fill(PAL.orange);

  g.moveTo(x - s * 0.3, y)
    .quadraticCurveTo(x - s * 0.28, y - s * 0.55, x + sway * 0.6, y - s * 1.05)
    .quadraticCurveTo(x + s * 0.3, y - s * 0.5, x + s * 0.3, y)
    .quadraticCurveTo(x, y + s * 0.22, x - s * 0.3, y)
    .closePath()
    .fill(PAL.marigold);
}

function drawDashedEllipse(
  g: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
  width: number,
  alpha: number,
  phaseOffset: number,
  segments = 16,
): void {
  const step = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i += 2) {
    const a0 = i * step + phaseOffset;
    const a1 = (i + 1) * step + phaseOffset;
    g.moveTo(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry);
    for (let k = 1; k <= 4; k++) {
      const a = a0 + ((a1 - a0) * k) / 4;
      g.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
  }
  g.stroke({ color, width, alpha, cap: 'round' });
}

function drawHazardRing(
  g: Graphics,
  x: number,
  y: number,
  rx: number,
  ry: number,
  t: number,
  reduced: boolean,
): void {
  const phase = reduced ? 0 : -t * 1.2;
  drawDashedEllipse(g, x, y, rx, ry, PAL.chilli, 4, 0.9, phase, 18);
  for (let ci = 0; ci < 8; ci++) {
    const ca = (ci * Math.PI) / 4;
    const cx0 = x + Math.cos(ca) * rx;
    const cy0 = y + Math.sin(ca) * ry;
    const tx = -Math.sin(ca) * 5.5;
    const ty = Math.cos(ca) * 5.5;
    g.moveTo(cx0 + Math.cos(ca) * 10, cy0 + Math.sin(ca) * 10)
      .lineTo(cx0 + tx, cy0 + ty)
      .lineTo(cx0 - tx, cy0 - ty)
      .closePath()
      .fill(PAL.chilli);
  }
}

function drawWarnTriangle(g: Graphics, x: number, y: number, s: number): void {
  g.moveTo(x, y - 14 * s)
    .lineTo(x + 13 * s, y + 9 * s)
    .lineTo(x - 13 * s, y + 9 * s)
    .closePath()
    .fill(PAL.chilli)
    .stroke({ color: PAL.cream, width: 2.2 });
  // Exclamation bar + dot
  g.roundRect(x - 1.8 * s, y - 6 * s, 3.6 * s, 8 * s, 1.5 * s).fill(PAL.cream);
  g.circle(x, y + 5 * s, 2 * s).fill(PAL.cream);
}

function drawMotionPath(g: Graphics, x: number, y: number, e: Entity): void {
  const amp = e.amp ?? 0;
  if (!(amp > 24)) return;
  const baseX = e.baseX ?? x;
  const steps = Math.max(4, Math.floor((amp * 2) / 16));
  for (let i = 0; i < steps; i += 2) {
    const x0 = baseX - amp + (i / steps) * amp * 2;
    const x1 = baseX - amp + ((i + 1) / steps) * amp * 2;
    g.moveTo(x0, y).lineTo(x1, y);
  }
  g.stroke({ color: PAL.chilli, width: 3.2, alpha: 0.75 });
  for (const dir of [-1, 1]) {
    const ax = baseX + dir * amp;
    g.moveTo(ax + dir * 10, y)
      .lineTo(ax - dir * 4, y - 7)
      .lineTo(ax - dir * 4, y + 7)
      .closePath()
      .fill({ color: PAL.chilli, alpha: 0.85 });
  }
}

// ---- Dhol Drawing ----
export function drawDhol(
  g: Graphics,
  skinIdRaw: string,
  x: number,
  y: number,
  sc: number,
  t: number,
  reduced: boolean,
): void {
  const skinId = normalizeDholSkin(skinIdRaw);
  const d = DHOL_LOOKS[skinId] || DHOL_LOOKS.dholClassic;

  const cos = Math.cos(-0.09) * sc;
  const sin = Math.sin(-0.09) * sc;
  const tx = (lx: number, ly: number) => x + lx * cos - ly * sin;
  const ty = (lx: number, ly: number) => y + lx * sin + ly * cos;

  if (skinId === 'dholNeon' && !reduced) {
    const a = 0.32 + 0.18 * Math.sin(t * 6);
    g.ellipse(x, y, 50 * sc, 27 * sc).fill({ color: PAL.sky, alpha: a });
  }

  // Body
  const w = 76 * sc;
  const h = 36 * sc;
  g.roundRect(x - w / 2, y - h / 2, w, h, 14 * sc).fill(d.body);

  // Stripes
  const sw = (76 / 5) * sc;
  for (let i = 0; i < 5; i++) {
    g.roundRect(x - w / 2 + i * sw + 2 * sc, y - h / 2 + 2 * sc, sw * 0.52, h - 4 * sc, 3 * sc).fill(
      d.stripes[i],
    );
  }

  // Rope zig-zag
  for (let j = 0; j < 6; j++) {
    const rx0 = -31 + j * 10.3;
    const ry0 = j % 2 ? 14 : -14;
    const rx1 = -31 + (j + 1) * 10.3;
    const ry1 = (j + 1) % 2 ? 14 : -14;
    g.moveTo(tx(rx0, ry0), ty(rx0, ry0)).lineTo(tx(rx1, ry1), ty(rx1, ry1));
  }
  g.stroke({ color: d.rope, width: 2.2 * sc, cap: 'round' });

  for (let peg = 0; peg < 7; peg++) {
    const px = -31 + peg * 10.3;
    g.circle(tx(px, -14), ty(px, -14), 2.1 * sc).fill(d.peg);
    g.circle(tx(px, 14), ty(px, 14), 2.1 * sc).fill(d.peg);
  }

  // Drum heads
  const innerFace = skinId === 'dholNeon' ? PAL.paleSky : PAL.sand;
  g.ellipse(tx(-38, 0), ty(-38, 0), 9.5 * sc, 17.5 * sc).fill(d.face);
  g.ellipse(tx(38, 0), ty(38, 0), 9.5 * sc, 17.5 * sc).fill(d.face);
  g.ellipse(tx(-38, 0), ty(-38, 0), 5.5 * sc, 11 * sc).fill(innerFace);
  g.ellipse(tx(38, 0), ty(38, 0), 5.5 * sc, 11 * sc).fill(innerFace);
  g.circle(tx(-38, 0), ty(-38, 0), 2.5 * sc).fill(d.peg);
  g.circle(tx(38, 0), ty(38, 0), 2.5 * sc).fill(d.peg);

  if (skinId === 'dholMarigold') {
    for (let f = 0; f < 6; f++) {
      const fx = -30 + f * 12;
      drawFlower(g, tx(fx, -18), ty(fx, -18), 5 * sc, f % 2 ? PAL.marigold : PAL.pink, PAL.cream);
      drawFlower(g, tx(fx, 18), ty(fx, 18), 5 * sc, f % 2 ? PAL.pink : PAL.marigold, PAL.cream);
    }
  } else if (skinId === 'dholRoyal') {
    g.moveTo(tx(0, -9), ty(0, -9))
      .lineTo(tx(7, 0), ty(7, 0))
      .lineTo(tx(0, 9), ty(0, 9))
      .lineTo(tx(-7, 0), ty(-7, 0))
      .closePath()
      .fill(PAL.marigold);
    g.circle(tx(0, 0), ty(0, 0), 2.6 * sc).fill(PAL.rose);
  }
}

// ---- Hero Renderer ----
export interface HeroDrawParams {
  x: number;
  y: number;
  t: number;
  beatPulse: number;
  beatClock: number;
  character: string;
  dholSkin: string;
  invuln: number;
  magnetT: number;
  djT: number;
  shieldT: number;
  shieldMax: number;
  blastFresh: number;
  running: boolean;
  reduced: boolean;
}

export function drawHero(g: Graphics, params: HeroDrawParams): void {
  g.clear();
  const {
    x,
    y,
    t,
    beatPulse,
    beatClock,
    invuln,
    magnetT,
    djT,
    shieldT,
    shieldMax,
    blastFresh,
    running,
    reduced,
  } = params;
  const chId = normalizeCharacterId(params.character);
  const ch = CHAR_LOOKS[chId] || CHAR_LOOKS.classic;

  // Magnet aura
  if (magnetT > 0) {
    const r = 64 + (reduced ? 0 : Math.sin(t * 6) * 5);
    const a = reduced ? 0.6 : 0.5 + 0.25 * Math.sin(t * 6);
    drawDashedEllipse(g, x, y - 6, r, r, PAL.marigold, 4, a, reduced ? 0 : t * 1.5, 16);
  }

  // DJ music notes
  if (djT > 0) {
    drawMusicNote(g, x - 54, y - 60 + Math.sin(t * 7) * 5, 11, PAL.marigold);
    drawMusicNote(g, x + 48, y - 76 + Math.cos(t * 6.4) * 5, 9, PAL.cream);
    drawMusicNote(g, x + 60, y - 30 + Math.sin(t * 8.2) * 4, 8, PAL.teal);
  }

  // Ground shadow
  g.ellipse(x, y + 44, 36, 10).fill({ color: PAL.ink, alpha: 0.32 });

  // Blast shockwave flash
  if (blastFresh > 0 && !reduced) {
    g.circle(x, y - 4, 52 + (1 - blastFresh) * 86).stroke({
      color: PAL.marigold,
      width: 7 * blastFresh + 2,
      alpha: blastFresh * 0.75,
    });
    g.circle(x, y - 4, 66).fill({ color: PAL.glow, alpha: blastFresh * 0.35 });
  }

  const invulnAlpha =
    invuln > 0 && running ? (reduced ? 0.65 : Math.floor(t * 12) % 2 === 0 ? 0.45 : 0.92) : 1;

  const s = 1.34;
  const bob = reduced ? 2.5 : running ? 2 + beatPulse * 7 : Math.abs(Math.sin(t * 6)) * 5;
  const hx = x;
  const hy = y - bob;

  const lx = (ox: number) => hx + ox * s;
  const ly = (oy: number) => hy + oy * s;

  // Feet / mojari shoes
  const step = (running ? Math.sin(Math.PI * 2 * beatClock) : Math.sin(t * 8)) * 8;
  g.ellipse(lx(-11), ly(35 + Math.max(0, step) * 0.45), 9 * s, 5 * s).fill({ color: PAL.indigo, alpha: invulnAlpha });
  g.ellipse(lx(11), ly(35 + Math.max(0, -step) * 0.45), 9 * s, 5 * s).fill({ color: PAL.indigo, alpha: invulnAlpha });
  g.ellipse(lx(-11), ly(32 + Math.max(0, step) * 0.45), 7 * s, 3.4 * s).fill({ color: PAL.marigold, alpha: invulnAlpha });
  g.ellipse(lx(11), ly(32 + Math.max(0, -step) * 0.45), 7 * s, 3.4 * s).fill({ color: PAL.marigold, alpha: invulnAlpha });

  // Kurta body
  g.moveTo(lx(-17), ly(-8))
    .quadraticCurveTo(lx(0), ly(-15), lx(17), ly(-8))
    .lineTo(lx(23), ly(31))
    .quadraticCurveTo(lx(0), ly(38), lx(-23), ly(31))
    .closePath()
    .fill({ color: ch.kurta, alpha: invulnAlpha })
    .stroke({ color: PAL.indigo, width: 2, alpha: 0.25 * invulnAlpha });

  // Vest panels
  g.moveTo(lx(-17), ly(-8))
    .lineTo(lx(-4), ly(-11))
    .lineTo(lx(-6), ly(32))
    .lineTo(lx(-23), ly(31))
    .closePath()
    .fill({ color: ch.vest, alpha: invulnAlpha });
  g.moveTo(lx(17), ly(-8))
    .lineTo(lx(4), ly(-11))
    .lineTo(lx(6), ly(32))
    .lineTo(lx(23), ly(31))
    .closePath()
    .fill({ color: ch.vest, alpha: invulnAlpha });

  for (let v = 0; v < 3; v++) {
    drawFlower(g, lx(-13), ly(v * 11), 3.4 * s, ch.trim, PAL.cream);
    drawFlower(g, lx(13), ly(v * 11), 3.4 * s, ch.trim, PAL.cream);
  }

  // Sash
  g.moveTo(lx(-16), ly(-6))
    .lineTo(lx(16), ly(24))
    .stroke({ color: ch.sash, width: 6 * s, alpha: 0.88 * invulnAlpha, cap: 'round' });

  // Queen flowing dupatta
  if (chId === 'queen') {
    const sway = reduced ? 0 : Math.sin(t * 7) * 4;
    g.moveTo(lx(-18), ly(-34))
      .quadraticCurveTo(lx(-32 + sway), ly(6), lx(-20 + sway), ly(30))
      .lineTo(lx(-8), ly(30))
      .quadraticCurveTo(lx(-14), ly(-8), lx(-8), ly(-30))
      .closePath()
      .fill({ color: PAL.teal, alpha: invulnAlpha });
    g.moveTo(lx(18), ly(-34))
      .quadraticCurveTo(lx(32 + sway), ly(6), lx(20 + sway), ly(30))
      .lineTo(lx(8), ly(30))
      .quadraticCurveTo(lx(14), ly(-8), lx(8), ly(-30))
      .closePath()
      .fill({ color: PAL.teal, alpha: invulnAlpha });
    g.circle(lx(15), ly(-42), 8 * s).fill(PAL.ink);
  }

  if (chId === 'dj' || chId === 'bhangra') {
    g.circle(lx(0), ly(-28), 17.5 * s).fill(PAL.ink);
  }

  // Head & ears
  g.circle(lx(0), ly(-26), 16.5 * s).fill({ color: ch.skin, alpha: invulnAlpha });
  g.circle(lx(-16), ly(-25), 4.2 * s).fill(ch.skin);
  g.circle(lx(16), ly(-25), 4.2 * s).fill(ch.skin);
  g.circle(lx(-16), ly(-19), 2.4 * s).fill(PAL.marigold);

  // Headgear
  if (chId === 'dj') {
    g.arc(lx(0), ly(-30), 17 * s, Math.PI, Math.PI * 2)
      .closePath()
      .fill(PAL.indigo);
    g.ellipse(lx(14), ly(-31), 15 * s, 4.5 * s).fill(PAL.pink);
    g.moveTo(lx(-18), ly(-27))
      .arc(lx(0), ly(-27), 20 * s, Math.PI * 1.05, Math.PI * 1.95)
      .stroke({ color: PAL.ink, width: 5 * s });
    g.roundRect(lx(-25), ly(-34), 11 * s, 17 * s, 5 * s).fill(PAL.pink);
    g.roundRect(lx(14), ly(-34), 11 * s, 17 * s, 5 * s).fill(PAL.pink);
    g.circle(lx(-19.5), ly(-25.5), 3.4 * s).fill(PAL.cream);
    g.circle(lx(19.5), ly(-25.5), 3.4 * s).fill(PAL.cream);
  } else if (chId === 'queen') {
    g.arc(lx(0), ly(-29), 16.5 * s, Math.PI * 1.02, Math.PI * 1.98)
      .quadraticCurveTo(lx(0), ly(-40), lx(-16.5), ly(-29))
      .closePath()
      .fill(PAL.ink);
    g.moveTo(lx(-19), ly(-38))
      .quadraticCurveTo(lx(0), ly(-52), lx(19), ly(-38))
      .quadraticCurveTo(lx(0), ly(-44), lx(-19), ly(-38))
      .closePath()
      .fill(PAL.teal);
    drawFlower(g, lx(15), ly(-46), 5.5 * s, PAL.marigold, PAL.pink);
    g.circle(lx(0), ly(-34), 2.4 * s).fill(PAL.rose);
    g.circle(lx(-17), ly(-16), 3 * s).fill(PAL.marigold);
    g.circle(lx(17), ly(-16), 3 * s).fill(PAL.marigold);
  } else {
    const turban = chId === 'groom' ? PAL.rose : chId === 'bhangra' ? PAL.pink : PAL.marigold;
    const turban2 = chId === 'groom' ? PAL.pink : chId === 'bhangra' ? PAL.blush : PAL.marigold;
    const tailSway = reduced ? 0 : Math.sin(t * 7.5) * 4;

    if (chId === 'bhangra') {
      for (let fan = -2; fan <= 2; fan++) {
        const fx = lx(fan * 7);
        const fy = ly(-56);
        g.ellipse(fx, fy, 6 * s, 14 * s).fill(fan % 2 ? PAL.teal : PAL.marigold);
      }
    }

    // Flowing turban tail
    g.moveTo(lx(14), ly(-34))
      .quadraticCurveTo(lx(26 + tailSway), ly(-22), lx(21 + tailSway), ly(-6))
      .quadraticCurveTo(lx(15), ly(-14), lx(13), ly(-26))
      .closePath()
      .fill(turban);
    g.ellipse(lx(0), ly(-39), 19.5 * s, 12 * s).fill(turban);
    g.ellipse(lx(0), ly(-45), 14.5 * s, 9 * s).fill(turban2);

    // Kalgi plume
    g.moveTo(lx(-4), ly(-50))
      .quadraticCurveTo(lx(0), ly(-68), lx(10), ly(-56))
      .quadraticCurveTo(lx(3), ly(-49), lx(-4), ly(-50))
      .closePath()
      .fill(chId === 'groom' ? PAL.marigold : PAL.teal);
    g.circle(lx(0), ly(-42), 4.8 * s).fill(chId === 'groom' ? PAL.marigold : PAL.teal);
    g.circle(lx(0), ly(-42), 2.1 * s).fill(PAL.cream);
  }

  // Eyes & smile
  g.circle(lx(-6), ly(-26), 2.1 * s).fill(PAL.ink);
  g.circle(lx(6), ly(-26), 2.1 * s).fill(PAL.ink);
  g.moveTo(lx(-5.5), ly(-18))
    .quadraticCurveTo(lx(0), ly(-13), lx(5.5), ly(-18))
    .stroke({ color: PAL.ink, width: 2.4 * s, cap: 'round' });

  // Mustache
  if (chId !== 'queen' && chId !== 'dj') {
    g.moveTo(lx(-9), ly(-19.5))
      .quadraticCurveTo(lx(0), ly(-15), lx(9), ly(-19.5))
      .quadraticCurveTo(lx(0), ly(-17), lx(-9), ly(-19.5))
      .closePath()
      .fill(PAL.ink);
  }

  // Cheeks
  g.circle(lx(-11), ly(-20), 3.8 * s).fill({ color: PAL.pink, alpha: 0.45 });
  g.circle(lx(11), ly(-20), 3.8 * s).fill({ color: PAL.pink, alpha: 0.45 });

  // Groom sehra
  if (chId === 'groom') {
    for (let seh = -4; seh <= 4; seh++) {
      g.moveTo(lx(seh * 3.6), ly(-40))
        .lineTo(lx(seh * 4.4), ly(-4))
        .stroke({ color: seh % 2 ? PAL.cream : PAL.marigold, width: 1.9 * s, alpha: 0.78 });
    }
    for (let sf = -2; sf <= 2; sf++) {
      drawFlower(g, lx(sf * 8), ly(-38), 3.6 * s, PAL.marigold, PAL.pink);
    }
  }

  // Dhol strap
  g.moveTo(lx(-15), ly(-8)).lineTo(lx(18), ly(22)).stroke({ color: PAL.wood, width: 6 * s, cap: 'round' });
  g.moveTo(lx(-15), ly(-8)).lineTo(lx(18), ly(22)).stroke({ color: PAL.marigold, width: 2.2 * s, cap: 'round' });

  // Dhol
  const drumPulse = 1 + beatPulse * 0.05 + blastFresh * 0.1;
  drawDhol(g, params.dholSkin, lx(0), ly(17), s * drumPulse, t, reduced);

  // Beat-synced arm strikes
  const beatSide = Math.floor(beatClock) % 2 === 0 ? 1 : -1;
  const hit = Math.max(0, Math.min(1, beatPulse));
  let raiseL = (beatSide > 0 ? 1 - hit : hit) * 13;
  let raiseR = (beatSide > 0 ? hit : 1 - hit) * 13;
  if (!running) {
    raiseL = 6 + Math.sin(t * 6) * 5;
    raiseR = 6 + Math.cos(t * 6) * 5;
  }
  const blastArm = blastFresh * 26;

  // Left arm + dhol stick
  g.moveTo(lx(-16), ly(-2))
    .lineTo(lx(-34 - blastArm * 0.5), ly(2 - raiseL - blastArm))
    .stroke({ color: ch.vest, width: 10 * s, cap: 'round' });
  g.moveTo(lx(-34 - blastArm * 0.5), ly(2 - raiseL - blastArm))
    .lineTo(lx(-42 - blastArm * 0.7), ly(11 - raiseL - blastArm * 1.2))
    .stroke({ color: ch.skin, width: 7.5 * s, cap: 'round' });
  g.moveTo(lx(-42 - blastArm * 0.7), ly(11 - raiseL - blastArm * 1.2))
    .lineTo(lx(-34 - blastArm * 0.7), ly(22 - raiseL * 1.5 - blastArm * 1.3))
    .stroke({ color: PAL.wood, width: 3.6 * s, cap: 'round' });
  g.circle(lx(-42 - blastArm * 0.7), ly(11 - raiseL - blastArm * 1.2), 5.5 * s).fill(ch.skin);

  // Right arm + dhol stick
  g.moveTo(lx(16), ly(-2))
    .lineTo(lx(34 + blastArm * 0.5), ly(2 - raiseR - blastArm))
    .stroke({ color: ch.vest, width: 10 * s, cap: 'round' });
  g.moveTo(lx(34 + blastArm * 0.5), ly(2 - raiseR - blastArm))
    .lineTo(lx(42 + blastArm * 0.7), ly(11 - raiseR - blastArm * 1.2))
    .stroke({ color: ch.skin, width: 7.5 * s, cap: 'round' });
  g.moveTo(lx(42 + blastArm * 0.7), ly(11 - raiseR - blastArm * 1.2))
    .lineTo(lx(34 + blastArm * 0.7), ly(22 - raiseR * 1.5 - blastArm * 1.3))
    .stroke({ color: PAL.wood, width: 3.6 * s, cap: 'round' });
  g.circle(lx(42 + blastArm * 0.7), ly(11 - raiseR - blastArm * 1.2), 5.5 * s).fill(ch.skin);

  // Shield bubble
  if (shieldT > 0) {
    const sa = reduced ? 0.16 : 0.13 + 0.06 * Math.sin(t * 6);
    g.circle(x, y - 8, 72).fill({ color: PAL.mint, alpha: sa });
    g.circle(x, y - 8, 72).stroke({ color: PAL.tealB, width: 4, alpha: 0.85 });
    const frac = Math.max(0, Math.min(1, shieldT / Math.max(1, shieldMax)));
    const endA = -Math.PI / 2 + frac * Math.PI * 2;
    g.moveTo(x, y - 8 - 72)
      .arc(x, y - 8, 72, -Math.PI / 2, endA)
      .stroke({ color: PAL.cream, width: 5, cap: 'round' });
    drawShieldIcon(g, x + 58, y - 66, 13, PAL.teal, PAL.cream);
  }
}

// ---- Dancer Renderer ----
export interface DancerDrawParams {
  x: number;
  y: number;
  color: number;
  phase: number;
  kind: DancerKind | string;
  scale: number;
  t: number;
  beatPulse: number;
  joined: boolean;
  alpha: number;
  reduced: boolean;
}

export function drawDancer(g: Graphics, p: DancerDrawParams): void {
  const { x, y, color, phase, scale, t, beatPulse, joined, alpha, reduced } = p;
  const kind = p.kind === 'drunk_uncle' ? 'uncle' : p.kind;
  const s = scale || 1;
  const bounce = reduced ? 1 : Math.abs(Math.sin(t * 7 + phase)) * (joined ? 4.5 + beatPulse * 4 : 2.5);
  const sway = reduced ? 0 : Math.sin(t * 5 + phase) * (kind === 'uncle' ? 5 : 2.2);

  const dx = x + sway;
  const dy = y - bounce;

  // Shadow
  g.ellipse(x, y + 20 * s, 14 * s, 5 * s).fill({ color: PAL.ink, alpha: 0.25 * alpha });

  // Waiting halo for unjoined street dancers
  if (!joined) {
    const pulse = reduced ? 0.5 : 0.45 + 0.3 * Math.sin(t * 4 + phase);
    g.ellipse(x, y + 18 * s, 22 * s, 8 * s).stroke({ color: PAL.marigold, width: 2.5, alpha: pulse });
  }

  const skin = SKIN_TONES[Math.abs(Math.floor(phase * 7)) % SKIN_TONES.length];

  // Legs
  g.moveTo(dx - 5 * s, dy + 10 * s)
    .lineTo(dx - 6 * s, dy + 19 * s)
    .stroke({ color: PAL.indigo, width: 4 * s, alpha, cap: 'round' });
  g.moveTo(dx + 5 * s, dy + 10 * s)
    .lineTo(dx + 6 * s, dy + 19 * s)
    .stroke({ color: PAL.indigo, width: 4 * s, alpha, cap: 'round' });

  // Kurta / saree body
  g.moveTo(dx - 11 * s, dy - 6 * s)
    .quadraticCurveTo(dx, dy - 10 * s, dx + 11 * s, dy - 6 * s)
    .lineTo(dx + 14 * s, dy + 14 * s)
    .quadraticCurveTo(dx, dy + 18 * s, dx - 14 * s, dy + 14 * s)
    .closePath()
    .fill({ color, alpha });

  // Arms raised in dance
  const armL = reduced ? 0 : Math.sin(t * 8 + phase) * 5;
  const armR = reduced ? 0 : Math.cos(t * 8 + phase) * 5;
  g.moveTo(dx - 10 * s, dy - 2 * s)
    .lineTo(dx - 18 * s, dy - (11 + armL) * s)
    .stroke({ color, width: 4.5 * s, alpha, cap: 'round' });
  g.moveTo(dx + 10 * s, dy - 2 * s)
    .lineTo(dx + 18 * s, dy - (11 + armR) * s)
    .stroke({ color, width: 4.5 * s, alpha, cap: 'round' });

  // Head
  g.circle(dx, dy - 16 * s, 9.5 * s).fill({ color: skin, alpha });
  // Hair / headgear by kind
  if (kind === 'vip') {
    g.ellipse(dx, dy - 24 * s, 12 * s, 6.5 * s).fill({ color: PAL.marigold, alpha });
    g.circle(dx, dy - 27 * s, 3.2 * s).fill({ color: PAL.rose, alpha });
  } else if (kind === 'aunty') {
    g.circle(dx + 7 * s, dy - 22 * s, 5 * s).fill({ color: PAL.ink, alpha });
    g.arc(dx, dy - 18 * s, 9.5 * s, Math.PI, Math.PI * 2).fill({ color: PAL.ink, alpha });
    g.circle(dx, dy - 20 * s, 1.8 * s).fill({ color: PAL.rose, alpha });
  } else if (kind === 'kid') {
    g.arc(dx, dy - 18 * s, 9.5 * s, Math.PI, Math.PI * 2).fill({ color: PAL.ink, alpha });
    g.circle(dx - 5 * s, dy - 23 * s, 3.5 * s).fill({ color: PAL.pink, alpha });
  } else if (kind === 'uncle') {
    g.arc(dx, dy - 18 * s, 9.5 * s, Math.PI, Math.PI * 2).fill({ color: PAL.slate, alpha });
    // Little mustache
    g.roundRect(dx - 5 * s, dy - 13 * s, 10 * s, 2.2 * s, 1).fill({ color: PAL.slate, alpha });
  } else {
    g.arc(dx, dy - 18 * s, 9.5 * s, Math.PI, Math.PI * 2).fill({ color: PAL.ink, alpha });
  }

  // Eyes
  g.circle(dx - 3.2 * s, dy - 16 * s, 1.4 * s).fill({ color: PAL.ink, alpha });
  g.circle(dx + 3.2 * s, dy - 16 * s, 1.4 * s).fill({ color: PAL.ink, alpha });
}

// ---- Obstacle Renderer ----
export function drawObstacle(
  g: Graphics,
  e: Entity,
  sx: number,
  sy: number,
  t: number,
  beatPulse: number,
  reduced: boolean,
): void {
  g.clear();
  const kind = (e.kind || 'barricade') as ObstacleKind;
  const phase = e.phase || 0;

  if (kind === 'puddle') {
    const w = Math.max(60, Math.min(220, e.w || 118));
    const h = Math.max(30, Math.min(90, e.h || 46));
    drawHazardRing(g, sx, sy + 4, w / 2 + 10, h / 2 + 9, t, reduced);
    g.ellipse(sx, sy, w / 2, h / 2).fill(PAL.teal);
    g.ellipse(sx, sy - 2, w / 2 - 9, h / 2 - 6).fill(PAL.tealB);
    g.ellipse(sx, sy - 3, w / 2 - 22, h / 2 - 11).fill(PAL.sky);
    g.ellipse(sx - w * 0.2, sy - h * 0.16, w * 0.17, h * 0.13).fill({ color: PAL.paleSky, alpha: 0.8 });
    g.circle(sx + w * 0.24, sy + 2, 3.4).fill(PAL.marigold);
    g.circle(sx + w * 0.34, sy - 4, 2.6).fill(PAL.pink);
    for (let i = 0; i < 2; i++) {
      const rp = reduced ? 0.4 : (t * 0.7 + i * 0.5 + phase) % 1;
      g.ellipse(sx + (i ? w * 0.22 : -w * 0.08), sy, 8 + rp * 22, 3.5 + rp * 8).stroke({
        color: PAL.cream,
        width: 2.2,
        alpha: 0.55 * (1 - rp),
      });
    }
    drawWarnTriangle(g, sx + w / 2 - 2, sy - h / 2 - 12, 0.85);
    return;
  }

  if (kind === 'barricade' || kind === 'shifter') {
    if (kind === 'shifter') drawMotionPath(g, sx, sy, e);
    const w = Math.max(80, Math.min(270, e.w || 158));
    drawHazardRing(g, sx, sy + 26, w / 2 + 8, 17, t, reduced);
    for (const lx of [-w / 2 + 14, w / 2 - 14]) {
      g.moveTo(sx + lx, sy + 6).lineTo(sx + lx - 11, sy + 30).stroke({ color: PAL.indigo, width: 8, cap: 'round' });
      g.moveTo(sx + lx, sy + 6).lineTo(sx + lx + 11, sy + 30).stroke({ color: PAL.indigo, width: 8, cap: 'round' });
      g.ellipse(sx + lx - 11, sy + 31, 9, 4).fill(PAL.indigo);
      g.ellipse(sx + lx + 11, sy + 31, 9, 4).fill(PAL.indigo);
    }
    g.roundRect(sx - w / 2, sy - 22, w, 34, 7).fill(PAL.cream).stroke({ color: PAL.indigo, width: 3.5 });
    // Stripes
    const stripeCount = Math.floor(w / 38);
    for (let i = 0; i < stripeCount; i++) {
      const bx = sx - w / 2 + 10 + i * 38;
      g.roundRect(bx, sy - 19, 16, 28, 3).fill(PAL.chilli);
    }
    // Blinking top lights
    const lightXs = [-w / 2 + 16, 0, w / 2 - 16];
    lightXs.forEach((lx, i) => {
      const on = reduced || Math.sin(t * 3.2 + i * 2.1) > -0.2;
      g.moveTo(sx + lx, sy - 22).lineTo(sx + lx, sy - 28).stroke({ color: PAL.indigo, width: 4 });
      g.circle(sx + lx, sy - 33, 7.5).fill(PAL.indigo);
      g.circle(sx + lx, sy - 33, 5).fill(on ? PAL.marigold : PAL.brown);
      if (on) g.circle(sx + lx, sy - 33, 13).fill({ color: PAL.glow, alpha: 0.32 });
    });
    drawWarnTriangle(g, sx, sy - 5, 0.9);
    return;
  }

  if (kind === 'cow') {
    const breathe = reduced ? 0 : Math.sin(t * 1.6 + phase) * 1.6;
    const tailSway = reduced ? 0 : Math.sin(t * 2.4 + phase) * 9;
    const blink = !reduced && Math.sin(t * 1.1 + phase) > 0.94;
    drawHazardRing(g, sx, sy + 36, 94, 20, t, reduced);
    g.ellipse(sx, sy + 34, 62, 14).fill({ color: PAL.ink, alpha: 0.28 });

    // Legs
    for (const lx of [-34, -14, 14, 34]) {
      g.roundRect(sx + lx - 6, sy + 12, 12, 22, 4).fill(PAL.cream);
      g.roundRect(sx + lx - 6, sy + 29, 12, 6, 2).fill(PAL.ink);
    }

    // Body
    g.ellipse(sx, sy + breathe, 54, 28).fill(PAL.cream).stroke({ color: PAL.indigo, width: 2.5 });
    // Spots
    g.ellipse(sx - 18, sy - 6 + breathe, 14, 10).fill(PAL.brown);
    g.ellipse(sx + 16, sy + 4 + breathe, 12, 9).fill(PAL.brown);

    // Tail
    g.moveTo(sx - 52, sy - 4 + breathe)
      .quadraticCurveTo(sx - 66, sy + 8 + tailSway * 0.4, sx - 60 + tailSway, sy + 22)
      .stroke({ color: PAL.cream, width: 4, cap: 'round' });
    g.circle(sx - 60 + tailSway, sy + 24, 4.5).fill(PAL.brown);

    // Head
    const hx = sx + 44;
    const hy = sy - 10 + breathe;
    g.ellipse(hx, hy, 20, 16).fill(PAL.cream).stroke({ color: PAL.indigo, width: 2.2 });
    // Ears & horns
    g.ellipse(hx - 16, hy - 8, 9, 4.5).fill(PAL.blush);
    g.ellipse(hx + 14, hy - 8, 9, 4.5).fill(PAL.blush);
    g.moveTo(hx - 10, hy - 14).quadraticCurveTo(hx - 18, hy - 28, hx - 6, hy - 24).stroke({ color: PAL.amber, width: 4, cap: 'round' });
    g.moveTo(hx + 8, hy - 14).quadraticCurveTo(hx + 16, hy - 28, hx + 4, hy - 24).stroke({ color: PAL.amber, width: 4, cap: 'round' });
    // Snout
    g.ellipse(hx + 6, hy + 8, 12, 8).fill(PAL.blush);
    g.circle(hx + 2, hy + 8, 2).fill(PAL.ink);
    g.circle(hx + 10, hy + 8, 2).fill(PAL.ink);
    // Eyes
    if (blink) {
      g.moveTo(hx - 7, hy - 2).lineTo(hx - 2, hy - 2).stroke({ color: PAL.ink, width: 2.2 });
      g.moveTo(hx + 6, hy - 2).lineTo(hx + 11, hy - 2).stroke({ color: PAL.ink, width: 2.2 });
    } else {
      g.circle(hx - 4, hy - 2, 2.8).fill(PAL.ink);
      g.circle(hx + 8, hy - 2, 2.8).fill(PAL.ink);
    }
    // Marigold garland around neck
    drawFlower(g, sx + 30, sy + 4 + breathe, 5, PAL.marigold, PAL.pink);
    drawWarnTriangle(g, sx - 20, sy - 38, 0.85);
    return;
  }

  if (kind === 'scooter') {
    const dir = (e.vx ?? 170) >= 0 ? 1 : -1;
    drawHazardRing(g, sx, sy + 20, 48, 16, t, reduced);
    // Headlight beam
    g.moveTo(sx + dir * 24, sy - 4)
      .lineTo(sx + dir * 95, sy - 26)
      .lineTo(sx + dir * 95, sy + 20)
      .closePath()
      .fill({ color: PAL.glow, alpha: 0.28 });

    // Wheels
    g.circle(sx - dir * 18, sy + 16, 10).fill(PAL.ink);
    g.circle(sx - dir * 18, sy + 16, 4.5).fill(PAL.cream);
    g.circle(sx + dir * 20, sy + 16, 10).fill(PAL.ink);
    g.circle(sx + dir * 20, sy + 16, 4.5).fill(PAL.cream);

    // Body
    g.roundRect(sx - 26, sy - 8, 52, 22, 9).fill(PAL.teal).stroke({ color: PAL.indigo, width: 2.5 });
    g.roundRect(sx + dir * 8 - 10, sy - 24, 20, 22, 6).fill(PAL.marigold).stroke({ color: PAL.indigo, width: 2.2 });
    // Headlight
    g.circle(sx + dir * 24, sy - 4, 6).fill(PAL.glow);
    // Rider
    g.circle(sx - dir * 4, sy - 24, 10).fill(PAL.chilli);
    g.roundRect(sx - dir * 4 - 6, sy - 26, 12, 6, 2).fill(PAL.paleSky);
    drawWarnTriangle(g, sx, sy - 42, 0.8);
    return;
  }

  if (kind === 'barrel') {
    drawMotionPath(g, sx, sy, e);
    drawHazardRing(g, sx, sy + 16, 36, 14, t, reduced);
    const spin = reduced ? 0 : Math.sin(t * 6 + phase) * 8;
    g.roundRect(sx - 24, sy - 22, 48, 44, 10).fill(PAL.chilli).stroke({ color: PAL.indigo, width: 3 });
    g.roundRect(sx - 24, sy - 8 + spin * 0.3, 48, 10, 2).fill(PAL.marigold);
    g.roundRect(sx - 24, sy - 20, 48, 6, 3).fill(PAL.amber);
    g.roundRect(sx - 24, sy + 14, 48, 6, 3).fill(PAL.amber);
    drawWarnTriangle(g, sx, sy - 34, 0.8);
    return;
  }

  if (kind === 'djtruck') {
    const w = e.w || 136;
    const h = e.h || 190;
    const side = e.side ?? 1;
    // Zone glow
    g.ellipse(sx + side * 65, sy, 130, 95).fill({ color: PAL.purple, alpha: 0.14 + beatPulse * 0.08 });
    g.roundRect(sx - w / 2 + 12, sy - h / 2 + 6, w - 24, h - 56, 14)
      .fill(PAL.purple)
      .stroke({ color: PAL.indigo, width: 3.5 });
    g.roundRect(sx - w / 2 + 12, sy - h / 2 + 6, w - 24, 10, 4).fill(PAL.marigold);
    // Speakers
    for (let j = 0; j < 3; j++) {
      const dy = -62 + j * 38;
      const r = (j === 1 ? 26 : 21) * (reduced ? 1 : 1 + beatPulse * 0.1);
      g.circle(sx - side * 20, sy + dy, r).fill(PAL.indigo);
      g.circle(sx - side * 20, sy + dy, r * 0.62).fill(PAL.teal);
      g.circle(sx - side * 20, sy + dy, r * 0.3).fill(PAL.marigold);
    }
    // Cab
    g.roundRect(sx - w / 2 + 20, sy + h / 2 - 50, w - 40, 42, 12)
      .fill(PAL.teal)
      .stroke({ color: PAL.indigo, width: 3.5 });
    g.roundRect(sx - w / 2 + 30, sy + h / 2 - 42, w - 60, 18, 7).fill(PAL.paleSky);
    // Wheels
    for (const d of [-1, 1]) {
      const wx = sx + d * (w / 2 - 16);
      g.circle(wx, sy + h / 2 - 12, 13).fill(PAL.ink);
      g.circle(wx, sy + h / 2 - 12, 5.5).fill(PAL.cream);
      g.circle(wx, sy - h / 2 + 22, 13).fill(PAL.ink);
      g.circle(wx, sy - h / 2 + 22, 5.5).fill(PAL.cream);
    }
    if (!reduced) {
      drawMusicNote(g, sx + side * 34, sy - 86 + Math.sin(t * 6) * 4, 9, PAL.teal);
      drawMusicNote(g, sx + side * 52, sy - 44 + Math.cos(t * 5.4) * 4, 7, PAL.marigold);
    }
  }
}

// ---- Pickup Renderer ----
export function drawPickup(
  g: Graphics,
  e: Entity,
  sx: number,
  sy: number,
  t: number,
  reduced: boolean,
): void {
  g.clear();
  const kind = (e.kind || 'garland') as PickupKind;
  const phase = e.phase || 0;
  const bob = reduced ? 0 : Math.sin(t * 4.5 + phase) * 6;
  const cy = sy + bob;

  const ringA = reduced ? 0.7 : 0.55 + 0.3 * Math.sin(t * 5 + phase);
  g.ellipse(sx, sy + 34, 34, 11).stroke({ color: PAL.marigold, width: 4, alpha: ringA });

  if (kind === 'chai') {
    // Glass
    g.moveTo(sx - 17, cy - 16)
      .lineTo(sx + 17, cy - 16)
      .lineTo(sx + 12, cy + 24)
      .lineTo(sx - 12, cy + 24)
      .closePath()
      .fill({ color: PAL.cream, alpha: 0.92 })
      .stroke({ color: PAL.indigo, width: 2.5, alpha: 0.4 });
    // Tea
    g.moveTo(sx - 15, cy - 8)
      .lineTo(sx + 15, cy - 8)
      .lineTo(sx + 11, cy + 21)
      .lineTo(sx - 11, cy + 21)
      .closePath()
      .fill(PAL.skinM);
    g.ellipse(sx, cy - 9, 15, 4.5).fill(PAL.skinL);
    g.ellipse(sx, cy + 29, 24, 6).fill(PAL.teal);
    drawHeart(g, sx, cy + 6, 6.5, PAL.cream);
    if (!reduced) {
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * 9;
        const steamY = cy - 22 - ((t * 14 + i * 9) % 16);
        g.moveTo(sx + dx, steamY + 12)
          .quadraticCurveTo(sx + dx + 6, steamY + 5, sx + dx, steamY)
          .stroke({ color: PAL.slate, width: 3, alpha: 0.75, cap: 'round' });
      }
    }
    return;
  }

  if (kind === 'dj') {
    g.roundRect(sx - 44, cy - 34, 58, 58, 8).fill(PAL.teal).stroke({ color: PAL.indigo, width: 3 });
    for (const [ox, oy, sr] of [
      [-29, -18, 12],
      [-29, 8, 14],
    ] as const) {
      g.circle(sx + ox, cy + oy, sr).fill(PAL.indigo);
      g.circle(sx + ox, cy + oy, sr * 0.55).fill(PAL.night);
      g.circle(sx + ox, cy + oy, sr * 0.24).fill(PAL.marigold);
    }
    for (let i = 0; i < 3; i++) {
      const bh = reduced ? 14 : 8 + Math.abs(Math.sin(t * 9 + i * 1.4)) * 16;
      g.roundRect(sx - 8 + i * 8, cy + 18 - bh, 5.5, bh, 2).fill(PAL.marigold);
    }
    g.moveTo(sx + 14, cy + 24)
      .lineTo(sx + 14, cy - 8)
      .lineTo(sx + 30, cy - 8)
      .lineTo(sx + 44, cy + 8)
      .lineTo(sx + 44, cy + 24)
      .closePath()
      .fill(PAL.marigold)
      .stroke({ color: PAL.indigo, width: 3 });
    g.circle(sx - 26, cy + 27, 10).fill(PAL.indigo);
    g.circle(sx - 26, cy + 27, 4.5).fill(PAL.cream);
    g.circle(sx + 30, cy + 27, 10).fill(PAL.indigo);
    g.circle(sx + 30, cy + 27, 4.5).fill(PAL.cream);
    drawMusicNote(g, sx - 48, cy - 44 + Math.sin(t * 7) * 4, 10, PAL.marigold);
    drawMusicNote(g, sx + 40, cy - 52 + Math.cos(t * 6) * 4, 8, PAL.cream);
    return;
  }

  if (kind === 'shield') {
    const a = reduced ? 0.25 : 0.22 + 0.12 * Math.sin(t * 5);
    g.circle(sx, cy, 40).fill({ color: PAL.mint, alpha: a });
    drawShieldIcon(g, sx, cy, 30, PAL.teal, PAL.cream);
    drawShieldIcon(g, sx, cy, 19, PAL.tealB, PAL.marigold);
    if (!reduced) {
      for (let sp2 = 0; sp2 < 4; sp2++) {
        const sa = t * 2.4 + (sp2 * Math.PI) / 2;
        g.circle(sx + Math.cos(sa) * 38, cy + Math.sin(sa) * 30, 3).fill(PAL.marigold);
      }
    }
    return;
  }

  // Garland magnet
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + (reduced ? 0 : Math.sin(t * 2.5) * 0.12);
    drawFlower(
      g,
      sx + Math.cos(a) * 24,
      cy + Math.sin(a) * 24,
      10.5,
      i % 2 ? PAL.marigold : PAL.skinL,
      i % 2 ? PAL.cream : PAL.amber,
    );
  }
  drawHeart(g, sx, cy - 2, 9, PAL.pink);
}

// ---- Gate & Venue Renderers ----
const GATE_STYLES: Record<GateKind, { col: number; label: string }> = {
  dancers: { col: PAL.teal, label: '+5 DANCERS' },
  coins: { col: PAL.amber, label: '×2 COINS' },
  magnet: { col: PAL.rose, label: 'MAGNET' },
  shield: { col: PAL.blue, label: 'SHIELD' },
};

export interface GateView {
  container: Container;
  gfx: Graphics;
  labelText: Text;
}

export function createGateView(): GateView {
  const container = new Container();
  const gfx = new Graphics();
  const labelText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontSize: 19,
      fontWeight: '900',
      fill: PAL.indigo,
    }),
  });
  labelText.anchor.set(0.5);
  container.addChild(gfx, labelText);
  return { container, gfx, labelText };
}

export function updateGateView(
  view: GateView,
  e: Entity,
  sx: number,
  sy: number,
  t: number,
  reduced: boolean,
): void {
  const g = view.gfx;
  g.clear();
  const kind = (e.kind || 'dancers') as GateKind;
  const st = GATE_STYLES[kind] || GATE_STYLES.dancers;
  const w = Math.max(110, Math.min(260, e.w || 196));
  const h = Math.max(100, Math.min(210, e.h || 150));
  const left = sx - w / 2;
  const top = sy - h / 2;
  const pulse = reduced ? 0 : Math.sin(t * 5 + (e.phase || 0)) * 0.08;

  g.roundRect(left, top, w, h, 18).fill({ color: st.col, alpha: 0.34 + pulse });
  g.roundRect(left, top, w, h, 18).stroke({ color: st.col, width: 4 });
  g.roundRect(left + 5, top + 5, w - 10, h - 10, 14).stroke({ color: PAL.cream, width: 2, alpha: 0.8 });

  // Pillars
  for (const px of [left, left + w]) {
    g.roundRect(px - 7, top - 14, 14, h + 20, 7).fill(PAL.indigo).stroke({ color: PAL.cream, width: 2.5 });
    g.circle(px, top - 20, 9).fill(PAL.marigold);
    g.circle(px, top - 20, 4).fill(PAL.pink);
  }

  // Marigold garland across arch
  for (let f = 0; f <= 6; f++) {
    const fx = left + 14 + (f / 6) * (w - 28);
    drawFlower(g, fx, top + 4 + Math.sin((f / 6) * Math.PI) * 10, 7, f % 2 ? PAL.marigold : PAL.cream, PAL.pink);
  }

  // Center icon
  const iy = sy - 26;
  if (kind === 'coins') {
    g.circle(sx - 20, iy + 6, 19).fill(PAL.marigold).stroke({ color: PAL.amber, width: 3 });
    g.circle(sx + 20, iy - 8, 19).fill(PAL.marigold).stroke({ color: PAL.amber, width: 3 });
  } else if (kind === 'magnet') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      drawFlower(g, sx + Math.cos(a) * 26, iy + Math.sin(a) * 26, 9.5, i % 2 ? PAL.marigold : PAL.skinL, PAL.cream);
    }
    drawHeart(g, sx, iy - 2, 10, PAL.cream);
  } else if (kind === 'shield') {
    drawShieldIcon(g, sx, iy, 32, PAL.teal, PAL.cream);
    drawShieldIcon(g, sx, iy, 20, PAL.tealB, PAL.marigold);
  } else {
    for (const [ox, oy, c] of [
      [-32, 8, PAL.teal],
      [0, -4, PAL.pink],
      [32, 8, PAL.purple],
    ] as const) {
      g.circle(sx + ox, iy + oy - 12, 8.5).fill(PAL.skinM);
      g.roundRect(sx + ox - 9, iy + oy - 2, 18, 18, 7).fill(c);
    }
  }

  // Pill label
  const lw = Math.min(w - 16, st.label.length * 12 + 36);
  g.roundRect(sx - lw / 2, sy + 22, lw, 36, 18).fill(PAL.cream).stroke({ color: st.col, width: 3 });
  view.labelText.text = st.label;
  view.labelText.position.set(sx, sy + 40);

  // Entry chevrons
  const bobC = reduced ? 0 : Math.sin(t * 6 + (e.phase || 0)) * 4;
  for (const dx of [-26, 0, 26]) {
    g.moveTo(sx + dx - 10, sy + h / 2 - 17 + bobC)
      .lineTo(sx + dx, sy + h / 2 - 5 + bobC)
      .lineTo(sx + dx + 10, sy + h / 2 - 17 + bobC)
      .stroke({ color: PAL.cream, width: 4.5, cap: 'round', join: 'round' });
  }
}

export interface VenueView {
  container: Container;
  gfx: Graphics;
  titleText: Text;
  subText: Text;
}

export function createVenueView(): VenueView {
  const container = new Container();
  const gfx = new Graphics();
  const titleText = new Text({
    text: 'WEDDING',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontSize: 36,
      fontWeight: '900',
      fill: PAL.indigo,
    }),
  });
  titleText.anchor.set(0.5);

  const subText = new Text({
    text: 'STREET 1 BANKED HERE',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontSize: 13,
      fontWeight: '800',
      fill: PAL.skinD,
    }),
  });
  subText.anchor.set(0.5);

  container.addChild(gfx, titleText, subText);
  return { container, gfx, titleText, subText };
}

export function updateVenueView(
  view: VenueView,
  sy: number,
  t: number,
  reduced: boolean,
  street: number,
  theme: StreetThemeSpec,
): void {
  const g = view.gfx;
  g.clear();
  const W = 540;

  // Mandap backdrop
  g.rect(96, sy, 348, 118).fill(PAL.plum);
  for (let px = 116; px < 440; px += 36) {
    for (let py = sy + 18; py < sy + 110; py += 30) {
      g.moveTo(px, py - 7)
        .lineTo(px + 7, py)
        .lineTo(px, py + 7)
        .lineTo(px - 7, py)
        .closePath()
        .fill({ color: PAL.marigold, alpha: 0.45 });
    }
  }
  g.rect(96, sy, 348, 6).fill(PAL.cream);
  g.rect(96, sy + 6, 348, 5).fill(PAL.marigold);

  // Diyas
  for (const lx of [112, 428]) {
    for (let d = 0; d < 3; d++) {
      const dy = sy + 26 + d * 36;
      g.ellipse(lx, dy, 11, 6).fill(PAL.skinD);
      drawFlame(g, lx, dy - 2, 5.5, reduced ? 0 : t, d + lx);
      if (theme.glow > 0.4) {
        g.circle(lx, dy - 8, 16).fill({ color: PAL.glow, alpha: 0.28 * theme.glow });
      }
    }
  }

  // Pillars + drapes
  [64, 440].forEach((px2, side) => {
    const dx = side === 0 ? px2 + 36 : px2;
    g.moveTo(dx, sy - 96)
      .quadraticCurveTo(dx + (side === 0 ? 30 : -30), sy - 40, dx, sy + 22)
      .closePath()
      .fill({ color: PAL.rose, alpha: 0.9 });
    g.roundRect(px2, sy - 92, 36, 128, 8).fill(PAL.teal).stroke({ color: PAL.indigo, width: 3 });
    g.rect(px2 - 4, sy - 106, 44, 17).fill(PAL.marigold);
    g.rect(px2 - 4, sy + 19, 44, 17).fill(PAL.marigold);
    for (let f = 0; f < 4; f++) {
      drawFlower(g, px2 + 18, sy - 66 + f * 28, 8.5, f % 2 ? PAL.marigold : PAL.cream, PAL.pink);
    }
  });

  // Top lintel & string bulbs
  g.roundRect(52, sy - 142, 436, 46, 14).fill(PAL.indigo).stroke({ color: PAL.marigold, width: 4 });
  for (let bIdx = 0; bIdx < 13; bIdx++) {
    const bx = 76 + bIdx * 32;
    const on = reduced || Math.sin(t * 4 + bIdx * 1.4) > -0.35;
    g.circle(bx, sy - 142, 5).fill(on ? theme.lit : PAL.brown);
    if (on && theme.glow > 0.35) {
      g.circle(bx, sy - 142, 12).fill({ color: PAL.glow, alpha: 0.32 * theme.glow });
    }
  }

  // Marigold arches
  for (let s = 0; s < 4; s++) {
    const gx = 92 + s * 104;
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      drawFlower(g, gx + u * 88, sy - 134 + Math.sin(u * Math.PI) * 22, 7.5, i % 2 ? PAL.marigold : PAL.cream, PAL.pink);
    }
  }

  // Banner
  const signW = 284;
  g.roundRect(W / 2 - signW / 2, sy - 200, signW, 64, 16)
    .fill(PAL.cream)
    .stroke({ color: PAL.marigold, width: 4 });
  drawFlower(g, W / 2 - signW / 2 + 4, sy - 200, 11, PAL.marigold, PAL.pink);
  drawFlower(g, W / 2 + signW / 2 - 4, sy - 200, 11, PAL.marigold, PAL.pink);

  view.titleText.position.set(W / 2, sy - 176);
  view.subText.text = `STREET ${street} BANKED HERE`;
  view.subText.position.set(W / 2, sy - 148);

  // Hanging lanterns
  [120, 210, 330, 420].forEach((lx, i) => {
    const sway = reduced ? 0 : Math.sin(t * 2.2 + i * 1.6) * 4;
    g.moveTo(lx, sy - 96).lineTo(lx + sway, sy - 72).stroke({ color: PAL.cream, width: 2.2 });
    if (theme.glow > 0.35) {
      g.circle(lx + sway, sy - 59, 22).fill({ color: PAL.glow, alpha: 0.3 * theme.glow });
    }
    g.ellipse(lx + sway, sy - 59, 11, 13).fill(i % 2 ? PAL.marigold : PAL.pink);
    g.moveTo(lx + sway, sy - 46).lineTo(lx + sway, sy - 38).stroke({ color: PAL.marigold, width: 3 });
  });
}

// ---- City Landmarks & Street Props ----
export function drawCityLandmark(
  g: Graphics,
  city: CityId,
  x: number,
  y: number,
  theme: StreetThemeSpec,
): void {
  const accent = theme.lit;
  if (city === 'mumbai') {
    // Gateway of India silhouette
    g.roundRect(x - 16, y - 24, 32, 36, 4).fill(PAL.skinD);
    g.roundRect(x - 7, y - 8, 14, 20, 6).fill(PAL.indigo);
    g.circle(x, y - 24, 7).fill(PAL.amber);
    g.circle(x - 13, y - 22, 4).fill(PAL.amber);
    g.circle(x + 13, y - 22, 4).fill(PAL.amber);
  } else if (city === 'delhi') {
    // India Gate arch
    g.roundRect(x - 15, y - 26, 30, 38, 3).fill(PAL.skinM);
    g.roundRect(x - 6, y - 10, 12, 22, 6).fill(PAL.indigo);
    g.rect(x - 17, y - 28, 34, 5).fill(PAL.cream);
  } else if (city === 'jaipur') {
    // Hawa Mahal pink facade with jharokha windows
    g.roundRect(x - 18, y - 28, 36, 40, 4).fill(PAL.blush);
    for (let r = 0; r < 2; r++) {
      for (let c = -1; c <= 1; c++) {
        g.circle(x + c * 9, y - 16 + r * 12, 3).fill(accent);
      }
    }
  } else if (city === 'kolkata') {
    // Howrah Bridge truss
    g.moveTo(x - 18, y + 10)
      .lineTo(x - 10, y - 24)
      .lineTo(x + 10, y - 24)
      .lineTo(x + 18, y + 10)
      .stroke({ color: PAL.slate, width: 3.5 });
    g.moveTo(x - 16, y - 6).lineTo(x + 16, y - 6).stroke({ color: PAL.teal, width: 2.5 });
  } else {
    // Bengaluru garden city canopy + Vidhana dome
    g.roundRect(x - 15, y - 16, 30, 28, 3).fill(PAL.cream);
    g.circle(x, y - 20, 8).fill(PAL.marigold);
    g.circle(x - 14, y - 4, 9).fill(PAL.green);
    g.circle(x + 14, y - 4, 9).fill(PAL.green);
  }
}

export function drawStreetBackdrop(
  g: Graphics,
  scrollY: number,
  t: number,
  city: CityId,
  theme: StreetThemeSpec,
  festival: FestivalId | null,
  reduced: boolean,
): void {
  g.clear();
  const W = 540;
  const H = 960;
  const STREET_L = 46;
  const STREET_R = 494;

  // Sidewalks
  g.rect(0, 0, STREET_L, H).fill(theme.pave);
  g.rect(STREET_R, 0, W - STREET_R, H).fill(theme.pave);

  // Road surface
  g.rect(STREET_L, 0, STREET_R - STREET_L, H).fill(theme.road);
  g.rect(STREET_L, 0, 5, H).fill(theme.pave2);
  g.rect(STREET_R - 5, 0, 5, H).fill(theme.pave2);

  // Center dashed lane markings
  const dashPeriod = 72;
  const off = ((scrollY % dashPeriod) + dashPeriod) % dashPeriod;
  for (let y = -dashPeriod + off; y < H + dashPeriod; y += dashPeriod) {
    g.roundRect(W / 2 - 4, y, 8, 36, 4).fill({ color: PAL.cream, alpha: theme.markAlpha });
  }

  // Sidewalk buildings, shop awnings, marigold bunting, and city landmarks
  const bldPeriod = 180;
  const bOff = ((scrollY % bldPeriod) + bldPeriod) % bldPeriod;
  const startIdx = Math.floor(scrollY / bldPeriod);

  for (let i = -1; i <= Math.ceil(H / bldPeriod) + 1; i++) {
    const by = i * bldPeriod + bOff;
    const worldIdx = startIdx - i;
    const leftCol = theme.bld[Math.abs(worldIdx) % theme.bld.length];
    const rightCol = theme.bld[Math.abs(worldIdx + 3) % theme.bld.length];

    // Left sidewalk building
    g.roundRect(4, by + 10, 38, 120, 6).fill(leftCol).stroke({ color: PAL.indigo, width: 2, alpha: 0.4 });
    g.roundRect(10, by + 26, 12, 16, 2).fill(theme.win);
    g.roundRect(26, by + 26, 12, 16, 2).fill(theme.lit);
    g.roundRect(10, by + 56, 12, 16, 2).fill(theme.lit);

    // Right sidewalk building
    g.roundRect(STREET_R + 4, by + 22, 38, 120, 6).fill(rightCol).stroke({ color: PAL.indigo, width: 2, alpha: 0.4 });
    g.roundRect(STREET_R + 10, by + 38, 12, 16, 2).fill(theme.win);
    g.roundRect(STREET_R + 26, by + 38, 12, 16, 2).fill(theme.lit);

    // Periodic city landmark every 3 blocks
    if (Math.abs(worldIdx) % 3 === 0) {
      drawCityLandmark(g, city, 23, by + 150, theme);
    }

    // Marigold bunting or Diwali diyas along curb
    if (festival === 'diwali') {
      g.ellipse(STREET_L - 8, by + 80, 6, 3.5).fill(PAL.skinD);
      drawFlame(g, STREET_L - 8, by + 78, 3.8, reduced ? 0 : t, worldIdx);
      g.ellipse(STREET_R + 8, by + 80, 6, 3.5).fill(PAL.skinD);
      drawFlame(g, STREET_R + 8, by + 78, 3.8, reduced ? 0 : t, worldIdx + 1);
    } else {
      drawFlower(g, STREET_L - 8, by + 80, 5, PAL.marigold, PAL.pink);
      drawFlower(g, STREET_R + 8, by + 80, 5, PAL.marigold, PAL.pink);
    }
  }

  // Atmospheric tint overlay (day -> golden -> dusk -> night)
  if (theme.tintAlpha > 0) {
    g.rect(0, 0, W, H).fill({ color: theme.tintColor, alpha: theme.tintAlpha });
  }
}
