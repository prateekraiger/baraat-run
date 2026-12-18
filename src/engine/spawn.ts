import { entityHitbox } from './collide';
import { CITIES, CONFIG } from './config';
import type {
  ChunkDifficultyCtx,
  DancerKind,
  DifficultyName,
  Entity,
  EntityKind,
  EntityType,
  GameState,
  GateKind,
  ObstacleKind,
  PickupKind,
  Rng,
} from './types';

const STREET_L = 46;
const STREET_R = 494;
const CENTRE = 270;
const X_MIN = 70;
const X_MAX = 470;
const HEAD_R = 20;
const CHUNK_H = 1200;

function speed0(): number {
  return CONFIG.SPEED0 || 250;
}

function palette(): readonly string[] {
  return CONFIG.PALETTE;
}

function venueGapRange(): readonly [number, number] {
  return CONFIG.VENUE_GAP;
}

function clamp(v: number, a: number, b: number): number {
  if (typeof v !== 'number' || v !== v) return a;
  return v < a ? a : v > b ? b : v;
}

function finite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function wrapRng(rng: Partial<Rng> | null | undefined): Rng {
  let fb = 123456789;
  function fallbackNext(): number {
    fb = (fb * 1664525 + 1013904223) >>> 0;
    return fb / 4294967296;
  }
  const rawNext =
    rng && typeof rng.next === 'function' ? () => rng.next!() : fallbackNext;
  function next(): number {
    const v = rawNext();
    return typeof v === 'number' && Number.isFinite(v)
      ? Math.min(0.999999999, Math.max(0, v))
      : fallbackNext();
  }
  return {
    next,
    range:
      rng && typeof rng.range === 'function'
        ? (a: number, b: number) => {
            const v = rng.range!(a, b);
            return typeof v === 'number' && Number.isFinite(v)
              ? clamp(v, Math.min(a, b), Math.max(a, b))
              : a + next() * (b - a);
          }
        : (a: number, b: number) => a + next() * (b - a),
    int:
      rng && typeof rng.int === 'function'
        ? (a: number, b: number) => {
            const v = rng.int!(a, b);
            return typeof v === 'number' && Number.isFinite(v)
              ? clamp(Math.floor(v), a, b)
              : a + Math.floor(next() * (b - a + 1));
          }
        : (a: number, b: number) => a + Math.floor(next() * (b - a + 1)),
    pick<T>(arr: readonly T[]): T | undefined {
      if (!arr || !arr.length) return undefined;
      if (rng && typeof rng.pick === 'function') {
        const v = rng.pick(arr);
        if (v !== undefined && arr.indexOf(v) >= 0) return v;
      }
      return arr[Math.floor(next() * arr.length)];
    },
    chance:
      rng && typeof rng.chance === 'function'
        ? (p: number) => !!rng.chance!(p)
        : (p: number) => next() < p,
  };
}

const PROFILE_DENSITY: Record<string, number> = {
  chill: 0.8,
  baraat: 1,
  dhamaka: 1.25,
};

function profileDensity(name: string | undefined): number {
  if (name && name in CONFIG.DIFFICULTIES) {
    const d = CONFIG.DIFFICULTIES[name as DifficultyName].density;
    if (typeof d === 'number' && d > 0) return d;
  }
  return (name && PROFILE_DENSITY[name]) || 1;
}

interface NormCtx {
  d: number;
  street: number;
  profile: string;
  ease: boolean;
  emphasis: ObstacleKind | null;
  unlock: boolean;
}

function normCtx(
  difficulty: number | ChunkDifficultyCtx | null | undefined,
  y0: number,
): NormCtx {
  let base = 0.3;
  let street: number | null | undefined = null;
  let profile = 'baraat';
  let ease = false;
  let emphasis: ObstacleKind | null = null;
  if (typeof difficulty === 'number') {
    base = difficulty;
  } else if (difficulty && typeof difficulty === 'object') {
    base =
      difficulty.difficulty != null
        ? difficulty.difficulty
        : difficulty.d != null
          ? difficulty.d
          : 0.3;
    street = difficulty.street;
    profile = String(difficulty.profile || difficulty.name || profile);
    ease = !!difficulty.ease;
    emphasis = difficulty.emphasis || difficulty.cityEmphasis || null;
    if (!emphasis && difficulty.city) {
      for (let ci = 0; ci < CITIES.length; ci++) {
        if (CITIES[ci].id === difficulty.city) {
          emphasis = CITIES[ci].emphasis;
        }
      }
    }
    base = base * profileDensity(profile) + Math.max(0, (street || 1) - 1) * 0.04;
  }
  if (street == null) street = y0 >= 9000 ? 2 : 1;
  if (ease) base *= 0.5;
  base = finite(base, 0.3);
  const resolvedStreet = clamp(Math.floor(finite(street, 1)), 1, 999);
  return {
    d: clamp(base, 0, 1),
    street: resolvedStreet,
    profile,
    ease,
    emphasis,
    unlock: resolvedStreet >= 2 && !ease,
  };
}

function tutorialVenueY(): number {
  return Math.round(speed0() * 35);
}

function stateCtx(state: GameState, y0: number): ChunkDifficultyCtx {
  let street = state.street || 1 + ((state.player && state.player.venues) || 0);
  if (state._tutorialSeeded && y0 >= tutorialVenueY()) {
    street = Math.max(street, 2);
  }
  return {
    difficulty: spawnDifficulty(y0),
    street,
    profile: state.difficulty || 'baraat',
    ease: (state.easeT || 0) > 0,
    emphasis: state.cityEmphasis || null,
    city: state.city || null,
  };
}

let localId = 1;

const KIND_STYLE: Record<string, { r: number; w: number; h: number; color: string }> = {
  puddle: { r: 44, w: 120, h: 56, color: '#4361EE' },
  barricade: { r: 38, w: 100, h: 32, color: '#E4572E' },
  cow: { r: 48, w: 112, h: 64, color: '#FFF3D6' },
  scooter: { r: 34, w: 78, h: 42, color: '#E4572E' },
  barrel: { r: 30, w: 58, h: 58, color: '#B96A1B' },
  shifter: { r: 38, w: 100, h: 32, color: '#E4572E' },
  garland: { r: 20, w: 40, h: 40, color: '#FFB627' },
  chai: { r: 20, w: 40, h: 40, color: '#0E7C7B' },
  dj: { r: 24, w: 52, h: 52, color: '#5A6B8A' },
  shield: { r: 20, w: 42, h: 42, color: '#0E7C7B' },
  djtruck: { r: 64, w: 150, h: 190, color: '#7B2CBF' },
};

const DANCER_R: Record<DancerKind, number> = {
  normal: 22,
  kid: 16,
  aunty: 24,
  uncle: 23,
  vip: 24,
};

function dancerValue(kind: DancerKind): number {
  return CONFIG.DANCER_VALUES[kind] ?? 1;
}

function dancerScale(kind: DancerKind): number {
  return CONFIG.DANCER_SCALES[kind] ?? 1;
}

function ent(
  type: EntityType,
  kind: EntityKind | null,
  x: number,
  y: number,
  rng: Rng | null,
  color?: string | null,
): Entity {
  const s = (kind && KIND_STYLE[kind]) || undefined;
  return {
    id: localId++,
    type,
    kind: kind || null,
    x: Math.round(x),
    y: Math.round(y),
    r: s ? s.r : type === 'venue' ? 30 : 22,
    w: s ? s.w : type === 'venue' ? STREET_R - STREET_L : 44,
    h: s ? s.h : type === 'venue' ? 48 : 44,
    taken: false,
    phase: rng ? rng.range(0, Math.PI * 2) : (localId % 8) * 0.79,
    color: color || (s ? s.color : null),
  };
}

function rollDancerKind(rng: Rng | null, d: number): DancerKind {
  if (!rng) return 'normal';
  const r = rng.next();
  const vip = 0.015 + d * 0.025;
  const uncle = 0.03 + d * 0.035;
  const aunty = 0.07 + d * 0.05;
  const kid = 0.11;
  if (r < vip) return 'vip';
  if (r < vip + uncle) return 'uncle';
  if (r < vip + uncle + aunty) return 'aunty';
  if (r < vip + uncle + aunty + kid) return 'kid';
  return 'normal';
}

let curD = 0.3;

function dancer(
  x: number,
  y: number,
  rng: Rng | null,
  colorIdx?: number | null,
  kind?: DancerKind,
): Entity {
  const pal = palette();
  const ci = Math.floor(finite(colorIdx, 0));
  const c =
    colorIdx != null
      ? pal[((ci % pal.length) + pal.length) % pal.length]
      : pal[0];
  const k = kind || rollDancerKind(rng, curD);
  const e = ent('dancer', k, clamp(x, X_MIN, X_MAX), y, rng, c);
  e.scale = dancerScale(k);
  e.value = dancerValue(k);
  e.r = DANCER_R[k] || DANCER_R.normal;
  e.w = Math.round(44 * e.scale);
  e.h = e.w;
  return e;
}

function obstacle(kind: ObstacleKind, x: number, y: number, rng: Rng | null): Entity {
  return ent('obstacle', kind, clamp(x, 86, 454), y, rng);
}

function mover(
  kind: ObstacleKind,
  baseX: number,
  y: number,
  amp: number,
  freq: number,
  rng: Rng | null,
  vx?: number,
): Entity {
  const e = ent('obstacle', kind, baseX, y, rng);
  e.baseX = Math.round(clamp(baseX, 90, 450));
  e.amp = Math.round(amp);
  e.freq = Math.round(freq * 100) / 100;
  e.vx = vx ? Math.round(vx) : 0;
  e.x = Math.round(clamp(e.baseX + Math.sin(e.phase) * e.amp, X_MIN, X_MAX));
  return e;
}

function pickup(kind: PickupKind, x: number, y: number, rng: Rng | null): Entity {
  return ent('pickup', kind, clamp(x, X_MIN, X_MAX), y, rng);
}

function venueEnt(y: number): Entity {
  return ent('venue', 'venue', CENTRE, y, null, '#FFB627');
}

const GATE_KIND_COLOR: Record<GateKind, string> = {
  dancers: '#FFB627',
  coins: '#E0AC69',
  magnet: '#EF476F',
  shield: '#0E7C7B',
};

function gatePair(
  list: Entity[],
  y: number,
  kindL: GateKind,
  kindR: GateKind,
  rng: Rng | null,
): void {
  const pairId = 'gate-' + Math.round(y);
  (
    [
      [160, kindL, -1],
      [380, kindR, 1],
    ] as const
  ).forEach(([gx, gKind, side]) => {
    const e = ent('gate', gKind, gx, y, rng, GATE_KIND_COLOR[gKind]);
    e.w = 200;
    e.h = 150;
    e.r = 75;
    e.pairId = pairId;
    e.side = side;
    list.push(e);
  });
}

const GATE_PAIRS: readonly [GateKind, GateKind][] = [
  ['dancers', 'coins'],
  ['coins', 'dancers'],
  ['magnet', 'shield'],
  ['shield', 'magnet'],
  ['dancers', 'shield'],
  ['shield', 'dancers'],
  ['dancers', 'magnet'],
  ['coins', 'magnet'],
];

function barricadeWall(
  list: Entity[],
  y: number,
  gapX: number,
  gapW: number,
  rng: Rng | null,
): void {
  for (let x = 96; x <= 452; x += 89) {
    if (x + 50 > gapX - gapW / 2 && x - 50 < gapX + gapW / 2) continue;
    list.push(obstacle('barricade', x, y, rng));
  }
}

export function tutorialEntities(): Entity[] {
  const list: Entity[] = [];
  const vy = tutorialVenueY();
  curD = 0.1;
  list.push(dancer(CENTRE, 700, null, 0));
  const sCurve: readonly [number, number][] = [
    [270, 1500],
    [196, 1840],
    [178, 2180],
    [229, 2520],
    [312, 2860],
  ];
  for (let i = 0; i < sCurve.length; i++) {
    list.push(
      dancer(sCurve[i][0], sCurve[i][1], null, i + 1, i === 2 ? 'kid' : 'normal'),
    );
  }
  list.push(dancer(270, 3400, null, 6));
  list.push(dancer(300, 3780, null, 7, 'aunty'));
  list.push(obstacle('puddle', 335, 4700, null));
  list.push(dancer(200, 5450, null, 2));
  list.push(dancer(270, 5850, null, 3));
  list.push(dancer(340, 6250, null, 4));
  list.push(dancer(270, 6850, null, 5));
  list.push(dancer(235, 7350, null, 0));
  list.push(venueEnt(vy));
  list.push(dancer(270, vy + 700, null, 1));
  list.push(dancer(210, vy + 1050, null, 2, 'kid'));
  const cluster: readonly [number, number][] = [
    [240, 1700],
    [182, 1790],
    [298, 1790],
    [212, 1890],
    [272, 1890],
    [240, 1980],
  ];
  for (let i = 0; i < cluster.length; i++) {
    list.push(
      dancer(
        cluster[i][0],
        vy + cluster[i][1],
        null,
        i + 1,
        i === 4 ? 'aunty' : i === 0 ? 'vip' : 'normal',
      ),
    );
  }
  list.push(obstacle('puddle', 405, vy + 1840, null));
  list.push(dancer(270, vy + 2400, null, 3));
  barricadeWall(list, vy + 3050, 320, 164, null);
  list.push(pickup('dj', 320, vy + 3750, null));
  list.push(dancer(240, vy + 4100, null, 4));
  list.push(dancer(330, vy + 4400, null, 5));
  gatePair(list, vy + 5050, 'dancers', 'coins', null);
  list.push(dancer(170, vy + 5550, null, 6));
  list.push(dancer(370, vy + 5550, null, 7));
  list.push(pickup('shield', 270, vy + 6000, null));
  list.push(dancer(240, vy + 6400, null, 0));
  list.push(dancer(300, vy + 6400, null, 1, 'uncle'));
  list.sort((a, b) => a.y - b.y);
  return list;
}

export function tutorialCoach(state: GameState | null | undefined): string | null {
  if (!state || !state.player) return null;
  if (state.tutorial && (state.tutorial.done || state.tutorial.active === false)) {
    return null;
  }
  const y = state.player.y;
  const vy = tutorialVenueY();
  if (y < 700) return 'Drag to steer!';
  if (y < 1450) return 'Shabash!';
  if (y < 3350) return 'Dancers join your baraat!';
  if (y < 4700) return 'Puddles scatter dancers — keep going!';
  if (y < vy - 950) return 'Keep the baraat growing!';
  if (y < vy) return 'Deliver everyone to the venue!';
  if (y < vy + 800) return 'Shabash! Banked!';
  if (y < vy + 1250) return 'New street — fresh baraat!';
  if (y < vy + 2200) return 'Tap anywhere — dhol blast gathers dancers!';
  if (y < vy + 2650) return 'Blast pulls dancers in — nice!';
  if (y < vy + 3450) return 'Barricades shed dancers — find the gap!';
  if (y < vy + 4150) return 'DJ truck! Dancers join from further away!';
  if (y < vy + 4850) return 'Choice gate ahead — pick a side!';
  if (y < vy + 5450) return 'Dancers or coins — your call!';
  if (y < vy + 6150) return 'Shield protects your baraat!';
  if (y < vy + 6800) return "You're ready — keep dancing!";
  return null;
}

function dancerArc(
  list: Entity[],
  rng: Rng,
  cx: number,
  y: number,
  n: number,
  spread: number,
  dy: number,
): void {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    list.push(dancer(cx + t * spread, y + Math.abs(t) * dy + i * 46, rng));
  }
}

function dancerLine(
  list: Entity[],
  rng: Rng,
  x0: number,
  y: number,
  n: number,
  dxPer: number,
  dyPer: number,
): void {
  let x = x0;
  for (let i = 0; i < n; i++) {
    list.push(dancer(x, y + i * dyPer, rng));
    x = clamp(x + dxPer, 110, 430);
  }
}

function pickupKind(rng: Rng, d: number): PickupKind {
  const r = rng.next();
  if (r < 0.16) return 'dj';
  if (r < 0.16 + 0.1 + d * 0.08) return 'shield';
  if (r < 0.16 + 0.1 + d * 0.08 + (d > 0.55 ? 0.38 : 0.3)) return 'chai';
  return 'garland';
}

function puddlePair(
  list: Entity[],
  rng: Rng,
  y: number,
  gapX: number,
  gapHalf: number,
): void {
  list.push(obstacle('puddle', gapX - gapHalf - 58, y, rng));
  list.push(obstacle('puddle', gapX + gapHalf + 58, y, rng));
}

type PatternFn = (list: Entity[], rng: Rng, y0: number, ctx: NormCtx) => void;

const PATTERNS: Record<string, PatternFn> = {
  rest(list, rng, y0, ctx) {
    dancerArc(list, rng, CENTRE, y0 + 220, 5, 150, 130);
    dancerArc(list, rng, CENTRE, y0 + 640, 5, 170, 130);
    if (ctx.unlock && rng.chance(0.35)) {
      const gp = rng.pick(GATE_PAIRS)!;
      gatePair(list, y0 + 560, gp[0], gp[1], rng);
    } else {
      list.push(pickup(pickupKind(rng, ctx.d), CENTRE, y0 + 1010, rng));
    }
  },
  arc(list, rng, y0, ctx) {
    const d = ctx.d;
    const cx = rng.range(180, 360);
    dancerArc(list, rng, cx, y0 + 240, 5 + Math.round(d * 3), 140, 150);
    dancerLine(list, rng, rng.range(150, 390), y0 + 780, 4, rng.range(-46, 46), 100);
    if (d > 0.18 && rng.chance(0.85)) {
      list.push(
        obstacle(
          'puddle',
          cx < CENTRE ? rng.range(355, 425) : rng.range(115, 185),
          y0 + 430,
          rng,
        ),
      );
    }
    if (d > 0.55 && rng.chance(0.75)) {
      list.push(
        obstacle(
          'puddle',
          cx < CENTRE ? rng.range(115, 185) : rng.range(355, 425),
          y0 + 870,
          rng,
        ),
      );
    }
  },
  line(list, rng, y0, ctx) {
    const d = ctx.d;
    const x = rng.range(170, 370);
    const dir = rng.chance(0.5) ? 1 : -1;
    for (let i = 0; i < 7; i++) {
      list.push(dancer(x + Math.sin(i * 0.85) * 95 * dir, y0 + 170 + i * 140, rng));
    }
    list.push(pickup(pickupKind(rng, d), x, y0 + 640, rng));
    if (d > 0.22 && rng.chance(0.85)) {
      list.push(obstacle('puddle', x < CENTRE ? 405 : 135, y0 + 420, rng));
    }
    if (d > 0.6 && rng.chance(0.7)) {
      list.push(obstacle('puddle', x < CENTRE ? 135 : 405, y0 + 860, rng));
    }
  },
  pickupTrail(list, rng, y0, ctx) {
    const d = ctx.d;
    const x = rng.range(160, 380);
    const drift = rng.range(-55, 55);
    const kind = pickupKind(rng, d);
    for (let i = 0; i < 3; i++) {
      list.push(
        pickup(
          i === 1 ? kind : 'garland',
          clamp(x + drift * i, 100, 440),
          y0 + 290 + i * 300,
          rng,
        ),
      );
      list.push(dancer(clamp(x + drift * i + 62, 90, 450), y0 + 290 + i * 300, rng));
      list.push(dancer(clamp(x + drift * i - 62, 90, 450), y0 + 290 + i * 300, rng));
    }
    if (d > 0.3 && rng.chance(0.85)) {
      list.push(obstacle('puddle', x < CENTRE ? 410 : 130, y0 + 450, rng));
    }
    if (d > 0.65 && rng.chance(0.7)) {
      list.push(obstacle('puddle', x < CENTRE ? 130 : 410, y0 + 890, rng));
    }
  },
  puddles(list, rng, y0, ctx) {
    const d = ctx.d;
    const gapX = rng.range(175, 365);
    puddlePair(list, rng, y0 + 420, gapX, 98 - d * 34);
    dancerLine(list, rng, gapX, y0 + 180, 2, 0, 110);
    if (d > 0.45 && rng.chance(0.85)) {
      const g2 = clamp(gapX + rng.range(-150, 150), 165, 375);
      puddlePair(list, rng, y0 + 860, g2, 92 - d * 28);
      dancerLine(list, rng, gapX, y0 + 560, 2, (g2 - gapX) / 3, 120);
      list.push(dancer(g2, y0 + 1030, rng));
    } else {
      list.push(obstacle('puddle', gapX < CENTRE ? 428 : 112, y0 + 860, rng));
      dancerLine(list, rng, gapX, y0 + 590, 3, rng.range(-30, 30), 120);
    }
  },
  barricade(list, rng, y0, ctx) {
    const d = ctx.d;
    const gapX = rng.range(165, 375);
    barricadeWall(list, y0 + 400, gapX, 195 - d * 70, rng);
    dancerLine(list, rng, gapX, y0 + 170, 2, 0, 110);
    if (d > 0.5 && rng.chance(0.85)) {
      const g2 = clamp(gapX + rng.range(-110, 110), 175, 365);
      puddlePair(list, rng, y0 + 850, g2, 90 - d * 26);
      dancerLine(list, rng, gapX, y0 + 540, 2, (g2 - gapX) / 3, 120);
      list.push(dancer(g2, y0 + 1020, rng));
    } else {
      dancerArc(list, rng, gapX, y0 + 760, 4, 90, 70);
      if (rng.chance(0.5)) {
        list.push(pickup(pickupKind(rng, d), gapX, y0 + 1030, rng));
      }
    }
  },
  cow(list, rng, y0, ctx) {
    const d = ctx.d;
    const cx = rng.range(205, 335);
    list.push(obstacle('cow', cx, y0 + 440, rng));
    dancerArc(list, rng, 140, y0 + 300, 3, 55, 55);
    dancerArc(list, rng, 400, y0 + 300, 3, 55, 55);
    if (d > 0.45 && rng.chance(0.8)) {
      list.push(
        obstacle(
          'puddle',
          cx < CENTRE ? rng.range(360, 425) : rng.range(115, 180),
          y0 + 880,
          rng,
        ),
      );
    }
    dancerArc(list, rng, CENTRE, y0 + 900, 4, 130, 70);
    if (rng.chance(0.4)) {
      list.push(pickup('garland', cx < CENTRE ? 415 : 125, y0 + 440, rng));
    }
  },
  cowBarricade(list, rng, y0, ctx) {
    const d = ctx.d;
    const cowLeft = rng.chance(0.5);
    const cowX = cowLeft ? rng.range(140, 175) : rng.range(365, 400);
    const gapX = cowLeft ? rng.range(285, 325) : rng.range(215, 255);
    list.push(obstacle('cow', cowX, y0 + 460, rng));
    barricadeWall(list, y0 + 460, gapX, 150 - d * 30, rng);
    dancerLine(list, rng, gapX, y0 + 200, 2, 0, 115);
    dancerArc(list, rng, gapX, y0 + 800, 4, 95, 65);
    if (d > 0.7 && rng.chance(0.7)) {
      list.push(obstacle('puddle', cowLeft ? 130 : 410, y0 + 900, rng));
    }
  },
  slalom(list, rng, y0, ctx) {
    const d = ctx.d;
    const leftFirst = rng.chance(0.5);
    const g1 = leftFirst ? rng.range(155, 215) : rng.range(325, 385);
    const g2 = leftFirst ? rng.range(325, 385) : rng.range(155, 215);
    const gapW = 188 - d * 58;
    if (rng.chance(0.55)) {
      barricadeWall(list, y0 + 360, g1, gapW, rng);
      barricadeWall(list, y0 + 820, g2, gapW, rng);
    } else {
      puddlePair(list, rng, y0 + 360, g1, 88 - d * 24);
      puddlePair(list, rng, y0 + 820, g2, 88 - d * 24);
    }
    dancerLine(list, rng, g1, y0 + 500, 2, (g2 - g1) / 3, 130);
    list.push(dancer(g2, y0 + 1000, rng));
  },
  funnel(list, rng, y0, ctx) {
    const d = ctx.d;
    const gapX = rng.range(195, 345);
    barricadeWall(list, y0 + 360, gapX, 235 - d * 40, rng);
    const g2 = clamp(gapX + rng.range(-45, 45), 180, 360);
    barricadeWall(list, y0 + 820, g2, 152 - d * 40, rng);
    dancerLine(list, rng, gapX, y0 + 500, 2, (g2 - gapX) / 3, 125);
    list.push(dancer(g2, y0 + 1000, rng));
    if (rng.chance(0.25)) {
      list.push(pickup(pickupKind(rng, d), g2, y0 + 1080, rng));
    }
  },
  gauntlet(list, rng, y0, ctx) {
    const d = ctx.d;
    const gapX = rng.range(185, 355);
    barricadeWall(list, y0 + 370, gapX, 162 - (d - 0.5) * 56, rng);
    const g2 = clamp(gapX + rng.range(-95, 95), 170, 370);
    puddlePair(list, rng, y0 + 830, g2, 86 - d * 22);
    dancerLine(list, rng, gapX, y0 + 510, 2, (g2 - gapX) / 3, 125);
    list.push(pickup('chai', g2, y0 + 1030, rng));
  },
  scooter(list, rng, y0, ctx) {
    const d = ctx.d;
    const left = rng.chance(0.5);
    const baseX = left ? 178 : 362;
    const amp = 102 + d * 14;
    const freq = 1.45 + d * 0.55;
    list.push(
      mover('scooter', baseX, y0 + 460, amp, freq, rng, (left ? 1 : -1) * amp * freq),
    );
    const safeX = left ? 400 : 140;
    dancerLine(list, rng, safeX, y0 + 220, 3, 0, 120);
    dancerArc(list, rng, safeX, y0 + 760, 3, 60, 55);
    if (d > 0.5 && rng.chance(0.8)) {
      barricadeWall(list, y0 + 900, safeX, 175 - d * 45, rng);
    }
  },
  barrel(list, rng, y0, ctx) {
    const d = ctx.d;
    const left = rng.chance(0.5);
    const baseX = left ? rng.range(185, 225) : rng.range(315, 355);
    list.push(mover('barrel', baseX, y0 + 450, 72 + d * 26, 1.05 + d * 0.5, rng, 0));
    const safeX = left ? 405 : 135;
    dancerLine(list, rng, safeX, y0 + 230, 3, 0, 115);
    if (d > 0.65 && rng.chance(0.85)) {
      puddlePair(list, rng, y0 + 890, safeX, 88 - d * 24);
    } else if (d > 0.4 && rng.chance(0.85)) {
      list.push(obstacle('puddle', left ? 150 : 390, y0 + 890, rng));
    }
    dancerArc(list, rng, CENTRE, y0 + 920, 4, 120, 65);
  },
  shifter(list, rng, y0, ctx) {
    const d = ctx.d;
    const gapX = rng.range(185, 355);
    const gapW = 172 - d * 42;
    const amp = 38 + d * 14;
    const shiftRight = rng.chance(0.5);
    const y = y0 + 460;
    for (let x = 96; x <= 452; x += 89) {
      if (x + 50 > gapX - gapW / 2 && x - 50 < gapX + gapW / 2) continue;
      list.push(obstacle('barricade', x, y, rng));
    }
    const edge = shiftRight ? gapX + gapW / 2 : gapX - gapW / 2;
    const baseX = shiftRight ? edge + 50 + amp : edge - 50 - amp;
    if (baseX - amp > 80 && baseX + amp < 460) {
      list.push(mover('shifter', baseX, y, amp, 0.85 + d * 0.4, rng, 0));
    }
    dancerLine(list, rng, gapX, y0 + 210, 2, 0, 115);
    dancerArc(list, rng, gapX, y0 + 790, 4, 90, 65);
    if (d > 0.6 && rng.chance(0.7)) {
      list.push(obstacle('puddle', gapX < CENTRE ? 420 : 120, y0 + 900, rng));
    }
  },
  gate(list, rng, y0, ctx) {
    const gp = rng.pick(GATE_PAIRS)!;
    dancerArc(list, rng, 160, y0 + 260, 3, 65, 55);
    dancerArc(list, rng, 380, y0 + 260, 3, 65, 55);
    gatePair(list, y0 + 540, gp[0], gp[1], rng);
    dancerArc(list, rng, CENTRE, y0 + 860, 4, 130, 65);
    if (rng.chance(0.5)) {
      list.push(pickup(pickupKind(rng, ctx.d), CENTRE, y0 + 1060, rng));
    }
  },
  gateObstacle(list, rng, y0, ctx) {
    const d = ctx.d;
    const gp = rng.pick(GATE_PAIRS)!;
    gatePair(list, y0 + 380, gp[0], gp[1], rng);
    const gapX = rng.chance(0.5) ? rng.range(155, 215) : rng.range(325, 385);
    if (rng.chance(0.5)) {
      barricadeWall(list, y0 + 840, gapX, 165 - d * 38, rng);
    } else {
      puddlePair(list, rng, y0 + 840, gapX, 90 - d * 26);
    }
    dancerLine(list, rng, gapX, y0 + 560, 2, 0, 120);
    list.push(dancer(gapX, y0 + 1020, rng));
  },
  riskTrail(list, rng, y0, ctx) {
    const d = ctx.d;
    const safeLeft = rng.chance(0.5);
    const safeX = safeLeft ? 140 : 400;
    const riskX = safeLeft ? 372 : 168;
    const p1 = safeLeft ? 288 : 252;
    const p2 = safeLeft ? 456 : 84;
    list.push(obstacle('puddle', p1, y0 + 500, rng));
    list.push(obstacle('puddle', p2, y0 + 500, rng));
    dancerArc(list, rng, safeX, y0 + 380, 3, 55, 55);
    const rich: DancerKind = rng.chance(0.55) ? 'vip' : 'uncle';
    list.push(dancer(riskX, y0 + 330, rng));
    list.push(dancer(riskX, y0 + 500, rng, null, rich));
    list.push(dancer(riskX, y0 + 670, rng));
    if (d > 0.6 && rng.chance(0.75)) {
      list.push(obstacle('puddle', safeLeft ? 400 : 140, y0 + 920, rng));
    }
    dancerArc(list, rng, CENTRE, y0 + 950, 3, 110, 55);
  },
  crossfire(list, rng, y0, ctx) {
    const d = ctx.d;
    const left = rng.chance(0.5);
    const baseX = left ? 178 : 362;
    const amp = 104 + d * 12;
    const freq = 1.6 + d * 0.5;
    list.push(
      mover('scooter', baseX, y0 + 360, amp, freq, rng, (left ? 1 : -1) * amp * freq),
    );
    const gapX = left ? rng.range(340, 395) : rng.range(145, 200);
    barricadeWall(list, y0 + 830, gapX, 168 - d * 40, rng);
    dancerLine(
      list,
      rng,
      left ? 405 : 135,
      y0 + 500,
      2,
      (gapX - (left ? 405 : 135)) / 3,
      125,
    );
    list.push(dancer(gapX, y0 + 1010, rng));
  },
};

function patternWeights(ctx: NormCtx): [string, number][] {
  const d = ctx.d;
  const u = ctx.unlock;
  return [
    ['rest', Math.max(2.5, 22 - d * 48)],
    ['arc', 15 - d * 11],
    ['line', 12 - d * 9],
    ['pickupTrail', 10 - d * 5],
    ['puddles', 7 + d * 18],
    ['barricade', 6 + d * 18],
    ['cow', 4 + d * 6],
    ['cowBarricade', d > 0.35 ? (d - 0.35) * 30 : 0],
    ['slalom', d > 0.3 ? (d - 0.3) * 38 : 0],
    ['funnel', d > 0.4 ? (d - 0.4) * 34 : 0],
    ['gauntlet', d > 0.5 ? (d - 0.5) * 46 : 0],
    ['scooter', u ? 3 + d * 14 : 0],
    ['barrel', u ? 3 + d * 12 : 0],
    ['shifter', u ? 2 + d * 13 : 0],
    ['gate', u ? Math.max(5, 11 - d * 6) : d > 0.5 && !ctx.ease ? 4 : 0],
    ['gateObstacle', u && d > 0.5 ? (d - 0.5) * 40 : 0],
    ['riskTrail', d > 0.4 ? (d - 0.4) * 26 : 0],
    ['crossfire', u && d > 0.65 ? (d - 0.65) * 50 : 0],
  ];
}

const EMPHASIS_PATTERNS: Record<string, readonly string[]> = {
  puddle: ['puddles', 'arc', 'line', 'pickupTrail', 'gauntlet', 'riskTrail'],
  barricade: ['barricade', 'slalom', 'funnel', 'gauntlet', 'cowBarricade'],
  cow: ['cow', 'cowBarricade'],
  scooter: ['scooter', 'crossfire'],
  barrel: ['barrel'],
  shifter: ['shifter'],
};

function pickPattern(rng: Rng, chunkIndex: number, ctx: NormCtx): string {
  if (chunkIndex > 0 && chunkIndex % 9 === 8) return 'rest';
  const table = patternWeights(ctx);
  let total = 0;
  const boost = ctx.emphasis ? EMPHASIS_PATTERNS[ctx.emphasis] : null;
  if (boost) {
    for (let i = 0; i < table.length; i++) {
      if (table[i][1] > 0 && boost.indexOf(table[i][0]) >= 0) {
        table[i][1] *= 2.2;
      }
    }
  }
  for (let i = 0; i < table.length; i++) total += Math.max(0, table[i][1]);
  let roll = rng.next() * total;
  for (let i = 0; i < table.length; i++) {
    roll -= Math.max(0, table[i][1]);
    if (roll <= 0) return table[i][0];
  }
  return 'arc';
}

function sweptInterval(e: Entity): [number, number] {
  if (e.amp) {
    const bx = e.baseX != null ? e.baseX : e.x;
    return [bx - e.amp, bx + e.amp];
  }
  if (e.kind === 'scooter' && e.vx) return [X_MIN, X_MAX];
  return [e.x, e.x];
}

function sweptDist(e: Entity, x: number, y: number): number {
  const iv = sweptInterval(e);
  const dx = x < iv[0] ? iv[0] - x : x > iv[1] ? x - iv[1] : 0;
  const dy = y - e.y;
  return Math.sqrt(dx * dx + dy * dy);
}

const HIT_FLOOR: Record<string, number> = {
  cow: 50,
  barricade: 38,
  shifter: 38,
  scooter: 30,
  barrel: 28,
  puddle: 27,
};

function hitRadius(e: Entity): number {
  let r = (e.kind && HIT_FLOOR[e.kind]) || (e.r || 40) * 0.82;
  try {
    const hb = entityHitbox(e);
    if (hb && hb.r) r = Math.max(r, hb.r);
  } catch {
    // floor stands
  }
  return r;
}

export function validateChunk(
  entities: Entity[],
  y0: number,
  height?: number,
): boolean {
  if (!Array.isArray(entities)) return false;
  const originY = finite(y0, NaN);
  if (!Number.isFinite(originY)) return false;
  const obs = entities.filter(
    (e) =>
      e &&
      typeof e === 'object' &&
      e.type === 'obstacle' &&
      e.kind !== 'djtruck' &&
      !e.taken,
  );
  for (let oi = 0; oi < obs.length; oi++) {
    const oe = obs[oi];
    if (
      !Number.isFinite(finite(oe.x, NaN)) ||
      !Number.isFinite(finite(oe.y, NaN)) ||
      (oe.amp != null && !Number.isFinite(finite(oe.amp, NaN))) ||
      (oe.baseX != null && !Number.isFinite(finite(oe.baseX, NaN)))
    ) {
      return false;
    }
  }
  if (!obs.length) return true;
  const h = finite(height, 0) > 0 ? (height as number) : CHUNK_H;
  const cols: number[] = [];
  for (let x = X_MIN; x <= X_MAX; x += 15) cols.push(x);
  let reach = cols.map(() => true);
  for (let y = originY; y <= originY + h; y += 30) {
    const next = cols.map((cx, ci) => {
      for (let i = 0; i < obs.length; i++) {
        if (sweptDist(obs[i], cx, y) < hitRadius(obs[i]) + HEAD_R) return false;
      }
      for (let dc = -2; dc <= 2; dc++) {
        const pi = ci + dc;
        if (pi >= 0 && pi < cols.length && reach[pi]) return true;
      }
      return false;
    });
    reach = next;
    if (!reach.some(Boolean)) return false;
  }
  return reach.some(Boolean);
}

export interface ChunkResult {
  entities: Entity[];
  height: number;
  pattern: string;
}

export function makeChunk(
  rngIn: Partial<Rng> | null | undefined,
  chunkIndex: number,
  y0: number,
  difficulty?: number | ChunkDifficultyCtx | null,
): ChunkResult {
  const rng = wrapRng(rngIn);
  const originY = finite(y0, 0);
  const idx = Math.max(0, Math.floor(finite(chunkIndex, 0)));
  const ctx = normCtx(difficulty, originY);
  curD = ctx.d;
  const name = pickPattern(rng, idx, ctx);
  let list: Entity[] = [];
  PATTERNS[name](list, rng, originY, ctx);

  if (ctx.street >= 3 && !ctx.ease && rng.chance(0.22)) {
    list.push(
      obstacle('djtruck', rng.chance(0.5) ? 112 : 428, originY + 600, rng),
    );
  }

  const keepNormal = idx < 2 ? 0.55 : 0.25;
  list = list.filter(
    (e) => e.type !== 'dancer' || e.kind !== 'normal' || rng.chance(keepNormal),
  );

  const obs = list.filter((e) => e.type === 'obstacle' && e.kind !== 'djtruck');
  list = list.filter((e) => {
    if (e.type !== 'dancer' && e.type !== 'pickup') return true;
    for (let i = 0; i < obs.length; i++) {
      if (sweptDist(obs[i], e.x, e.y) < hitRadius(obs[i]) + 40) return false;
    }
    return true;
  });

  if (!validateChunk(list, originY, CHUNK_H)) {
    list = list.filter((e) => !(e.type === 'obstacle' && (e.amp || e.vx)));
    if (!validateChunk(list, originY, CHUNK_H)) {
      list = list.filter((e) => e.type !== 'obstacle' || e.kind === 'djtruck');
    }
  }
  list.sort((a, b) => a.y - b.y);
  return { entities: list, height: CHUNK_H, pattern: name };
}

export function spawnDifficulty(y: number, state?: GameState | null): number {
  const safeY = Math.max(0, finite(y, 0));
  const base = Math.min(0.92, 0.2 + safeY / 52000);
  const phase = (((safeY % 9000) + 9000) % 9000) / 9000;
  let d: number;
  if (phase < 0.3) d = base * 0.6;
  else if (phase < 0.55) d = base * 0.85;
  else if (phase < 0.7) d = 0.06;
  else d = Math.min(1, base * 1.18 + 0.12);
  if (safeY < 6000) d = Math.min(d, 0.12 + (safeY / 6000) * 0.22);
  if (state && state.player) {
    const ctx = normCtx(stateCtx(state, safeY), safeY);
    d = clamp(
      d * profileDensity(state.difficulty || 'baraat') +
        Math.max(0, ctx.street - 1) * 0.04,
      0,
      1,
    );
    if ((state.easeT || 0) > 0) d *= 0.5;
  }
  return clamp(d, 0, 1);
}

export function spawnAhead(state: GameState | null | undefined): void {
  if (!state || !state.player) return;
  if (!Number.isFinite(finite(state.player.y, NaN))) return;
  const rng = wrapRng(state.rng);
  if (!Array.isArray(state.entities)) state.entities = [];
  if (!Number.isFinite(finite(state.nextId, NaN))) {
    state.nextId = 1;
    state.entities.forEach((e) => {
      if (e && Number.isFinite(finite(e.id, NaN)) && e.id >= state.nextId!) {
        state.nextId = Math.floor(e.id) + 1;
      }
    });
  }
  if (!Number.isFinite(finite(state.chunkIndex, NaN))) state.chunkIndex = 0;
  if (!Number.isFinite(finite(state.spawnY, NaN))) {
    state.spawnY = state.player.y;
  }
  if (
    state.nextVenueY != null &&
    !Number.isFinite(finite(state.nextVenueY, NaN))
  ) {
    state.nextVenueY = null;
  }
  const gap = venueGapRange();

  function rollGap(): number {
    const street =
      state!.street || 1 + ((state!.player && state!.player.venues) || 0);
    const stretch = 1 + Math.min(0.18, Math.max(0, street - 1) * 0.03);
    return Math.round(rng.range(gap[0], gap[1]) * stretch);
  }

  function addAll(list: Entity[]): void {
    for (let i = 0; i < list.length; i++) {
      list[i].id = state!.nextId!++;
      state!.entities.push(list[i]);
    }
  }

  if (state.tutorial && state.tutorial.active && !state._tutorialSeeded) {
    state._tutorialSeeded = true;
    state.tutorial.seeded = true;
    const tut = tutorialEntities();
    addAll(tut);
    const lastY = tut[tut.length - 1].y;
    state.spawnY = Math.max(state.spawnY, lastY + 500);
    if (state.nextVenueY == null || state.nextVenueY <= tutorialVenueY()) {
      state.nextVenueY = tutorialVenueY() + rollGap();
    }
  }
  if (state.nextVenueY == null) {
    state.nextVenueY = Math.round(state.player.y) + rollGap();
  }

  const target = state.player.y + 1500;
  let guard = 0;
  while (state.spawnY < target && guard++ < 24) {
    const y0 = state.spawnY;
    const ctx = stateCtx(state, y0);
    if (state._spawnRestNext) {
      ctx.difficulty = Math.min(ctx.difficulty || 0.3, 0.12);
      state._spawnRestNext = false;
    }
    const chunk = makeChunk(state.rng, state.chunkIndex, y0, ctx);
    state.chunkIndex++;
    let ents = chunk.entities;

    if (
      state.nextVenueY != null &&
      state.nextVenueY >= y0 &&
      state.nextVenueY < y0 + chunk.height
    ) {
      const vy: number = state.nextVenueY;
      ents = ents.filter((e) => {
        if (Math.abs(e.y - vy) < 130) return false;
        if (
          (e.type === 'obstacle' || e.type === 'gate') &&
          Math.abs(e.y - vy) < 340
        ) {
          return false;
        }
        return true;
      });
      ents.push(venueEnt(vy));
      ents.sort((a, b) => a.y - b.y);
      state.nextVenueY = vy + rollGap();
      state._spawnRestNext = true;
    }
    addAll(ents);
    state.spawnY = y0 + chunk.height;
  }

  const spacing =
    finite(CONFIG.DANCER_SPACING, 0) > 0 ? CONFIG.DANCER_SPACING : 34;
  const lineLen = Array.isArray(state.line) ? state.line.length : 0;
  const cutoff = state.player.y - Math.max(400, lineLen * spacing + 200);
  state.entities = state.entities.filter(
    (e) => e && typeof e === 'object' && !e.taken && e.y >= cutoff,
  );
}
