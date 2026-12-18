import { circleHit, entityHitbox, sampleTrail, segmentCircleHit } from './collide';
import { CITIES, CONFIG, SHOP_STARTERS } from './config';
import { createRng } from './rng';
import { loadout as computeLoadout } from './save';
import { spawnAhead, tutorialCoach, tutorialEntities } from './spawn';
import type {
  CityId,
  CityInfo,
  ComboTier,
  DancerKind,
  DifficultyName,
  DifficultyProfile,
  DifficultySnapshot,
  Entity,
  FeelInfo,
  FestivalId,
  FestivalInfo,
  GameEvent,
  GameEventType,
  GameState,
  LineDancer,
  Loadout,
  LoadoutPerks,
  ObstacleKind,
  PlayerState,
  RunStats,
  RunStatsState,
  SaveData,
  StepInput,
  TrailPoint,
} from './types';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function feelFor(type: string, amount?: number): FeelInfo {
  const f = CONFIG.FEEL[type] || {
    tier: 'small' as const,
    trauma: 0,
    hitStopMs: 0,
    popMs: 0,
  };
  const out: FeelInfo = {
    tier: f.tier,
    trauma: f.trauma,
    hitStopMs: f.hitStopMs,
    popMs: f.popMs,
  };
  if (type === 'bank' && isNum(amount) && amount >= 15) {
    out.trauma = 0.62;
    out.hitStopMs = 75;
  }
  if (type === 'hit' && isNum(amount) && amount <= 0) {
    out.trauma = 0.45;
    out.hitStopMs = 50;
  }
  return out;
}

function pushEvent(
  state: GameState,
  type: GameEventType,
  x: number,
  y: number,
  text?: string,
  amount?: number,
): GameEvent {
  const ev: GameEvent = {
    type,
    x: isNum(x) ? x : state.player.x,
    y: isNum(y) ? y : state.player.y,
    text: text || '',
    amount: isNum(amount) ? amount : 0,
    feel: feelFor(type, amount),
  };
  state.events.push(ev);
  return ev;
}

function spawnGhost(
  state: GameState,
  d: LineDancer,
  vx: number,
  vy: number,
  mode: 'shed' | 'bank',
): void {
  if (!state.ghosts) state.ghosts = [];
  const life = CONFIG.GHOST_T || 0.9;
  state.ghosts.push({
    x: d.x,
    y: d.y,
    color: d.color,
    kind: d.kind || 'normal',
    scale: d.scale || 1,
    vx,
    vy,
    life,
    maxLife: life,
    mode,
  });
  const cap = CONFIG.GHOST_CAP || 30;
  while (state.ghosts.length > cap) state.ghosts.shift();
}

function updateGhosts(state: GameState, dt: number): void {
  const ghosts = state.ghosts;
  if (!ghosts || !ghosts.length) return;
  for (let i = ghosts.length - 1; i >= 0; i--) {
    const g = ghosts[i];
    g.life -= dt;
    if (g.life <= 0) {
      ghosts.splice(i, 1);
      continue;
    }
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (g.mode === 'shed') {
      const damp = Math.max(0, 1 - 2.2 * dt);
      g.vx *= damp;
      g.vy *= damp;
    }
  }
}

function isGrace(state: GameState): boolean {
  return !!(
    state.tutorial &&
    state.tutorial.active &&
    state.time < CONFIG.TUTORIAL_GRACE_T
  );
}

export function difficultyProfile(name?: string | null): DifficultyProfile {
  const table = CONFIG.DIFFICULTIES;
  const p =
    (name && table[name as DifficultyName]) ||
    table[CONFIG.DEFAULT_DIFFICULTY] || {
      name: 'baraat' as const,
      label: 'Baraat',
      speed: 1,
      mood: 1,
      density: 1,
      shed: 1,
    };
  return {
    name: p.name,
    label: p.label || p.name,
    speed: p.speed,
    mood: p.mood,
    density: p.density,
    shed: p.shed,
  };
}

function resolveDifficulty(
  state: GameState | null | undefined,
  save: SaveData | null | undefined,
  opts: CreateGameOpts | StartRunOpts | null | undefined,
): DifficultyName {
  const name =
    (opts && opts.difficulty) ||
    (save && save.difficulty) ||
    (state && state.difficulty) ||
    CONFIG.DEFAULT_DIFFICULTY;
  return difficultyProfile(name).name;
}

function curveTime(state: Partial<GameState>): number {
  return Math.max(0, (state.time || 0) - (state._curveOffset || 0));
}

function curveSpeed(ct: number): number {
  const span = CONFIG.SPEED_MAX - CONFIG.SPEED0;
  if (ct <= CONFIG.SPEED_GENTLE_T) {
    const g = ct / CONFIG.SPEED_GENTLE_T;
    return CONFIG.SPEED0 + span * CONFIG.SPEED_GENTLE_FRAC * g * g;
  }
  const t = clamp(
    (ct - CONFIG.SPEED_GENTLE_T) / (CONFIG.SPEED_RAMP_T - CONFIG.SPEED_GENTLE_T),
    0,
    1,
  );
  const frac =
    CONFIG.SPEED_GENTLE_FRAC + (1 - CONFIG.SPEED_GENTLE_FRAC) * Math.pow(t, 0.9);
  return CONFIG.SPEED0 + span * frac;
}

function moodTimeMult(ct: number): number {
  if (ct < 30) {
    return (
      CONFIG.MOOD_GENTLE_MULT +
      (CONFIG.MOOD_MID_MULT - CONFIG.MOOD_GENTLE_MULT) * (ct / 30)
    );
  }
  if (ct < 60) {
    return (
      CONFIG.MOOD_MID_MULT +
      (CONFIG.MOOD_LATE_MULT - CONFIG.MOOD_MID_MULT) * ((ct - 30) / 30)
    );
  }
  if (ct < 90) {
    return (
      CONFIG.MOOD_LATE_MULT +
      (CONFIG.MOOD_MAX_MULT - CONFIG.MOOD_LATE_MULT) * ((ct - 60) / 30)
    );
  }
  return CONFIG.MOOD_MAX_MULT;
}

export function difficultyAt(state?: Partial<GameState> | null): DifficultySnapshot {
  const s = state || {};
  const profile = difficultyProfile(s.difficulty);
  const street = Math.max(1, s.street || 1);
  const ct = curveTime(s);
  const past = street - 1;
  const speedFull = CONFIG.STREET_SPEED_CAP / CONFIG.STREET_SPEED_STEP;
  const streetSpeed =
    Math.min(CONFIG.STREET_SPEED_CAP, past * CONFIG.STREET_SPEED_STEP) +
    Math.max(0, past - speedFull) * (CONFIG.STREET_SPEED_STEP_LATE || 0);
  const ease = (s.easeT || 0) > 0;
  const cSpeed =
    (curveSpeed(ct) + streetSpeed) *
    profile.speed *
    (ease ? CONFIG.EASE_SPEED_MULT : 1);
  const moodFull = CONFIG.STREET_MOOD_CAP / CONFIG.STREET_MOOD_STEP;
  const streetMood =
    1 +
    Math.min(CONFIG.STREET_MOOD_CAP, past * CONFIG.STREET_MOOD_STEP) +
    Math.max(0, past - moodFull) * (CONFIG.STREET_MOOD_STEP_LATE || 0);
  const cMood = CONFIG.MOOD_DRAIN * profile.mood * streetMood * moodTimeMult(ct);
  const density =
    profile.density *
    (1 +
      Math.min(
        CONFIG.STREET_DENSITY_CAP,
        (street - 1) * CONFIG.STREET_DENSITY_STEP,
      )) *
    (ct < CONFIG.SPEED_GENTLE_T
      ? CONFIG.DENSITY_GENTLE_MULT +
        (1 - CONFIG.DENSITY_GENTLE_MULT) * (ct / CONFIG.SPEED_GENTLE_T)
      : 1) *
    (ease ? CONFIG.EASE_DENSITY_MULT : 1);
  const grace = isGrace(s as GameState);
  const moodMult =
    s.loadout && s.loadout.perks && isNum(s.loadout.perks.moodMult)
      ? clamp(s.loadout.perks.moodMult, 0.5, 1.5)
      : 1;
  const shed = grace
    ? CONFIG.SHED_GRACE
    : clamp(
        Math.round(
          (CONFIG.SHED_BASE + (cSpeed >= CONFIG.SHED_HIGH_SPEED ? 1 : 0)) *
            profile.shed,
        ),
        2,
        CONFIG.SHED_MAX,
      );
  return {
    difficulty: profile.name,
    profile,
    street,
    time: s.time || 0,
    curveTime: ct,
    grace,
    speed: grace ? CONFIG.SPEED0 : cSpeed,
    curveSpeed: cSpeed,
    moodDrain: grace ? 0 : cMood * moodMult,
    curveMoodDrain: cMood,
    density,
    streetSpeed,
    streetMoodMult: streetMood,
    shed,
    easeT: s.easeT || 0,
  };
}

export function comboTier(state?: Partial<GameState> | null): ComboTier {
  const line = state && state.line ? state.line.length : 0;
  const combo = state && state.player ? state.player.combo || 0 : 0;
  const score = line + combo * CONFIG.COMBO_TIER_WEIGHT;
  const tiers = CONFIG.TIERS;
  let tier = tiers[0];
  for (let i = 0; i < tiers.length; i++) {
    if (score >= tiers[i].minScore) tier = tiers[i];
  }
  return {
    level: tier.level,
    name: tier.name,
    mult: tier.mult,
    minScore: tier.minScore,
    score,
  };
}

function checkTier(state: GameState): ComboTier {
  const tier = comboTier(state);
  if (tier.level > (state._tierLevel || 0)) {
    pushEvent(
      state,
      'tier',
      state.player.x,
      state.player.y,
      tier.name.toUpperCase() + '!',
      tier.level,
    );
  }
  state._tierLevel = tier.level;
  if (state.stats && tier.level > (state.stats.bestTierLevel || 0)) {
    state.stats.bestTierLevel = tier.level;
  }
  return tier;
}

function perksOf(state: GameState | null | undefined): LoadoutPerks {
  return (state && state.loadout && state.loadout.perks) || neutralPerks();
}

function addCombo(state: GameState, n: number, x: number, y: number): void {
  const p = state.player;
  p.combo = (p.combo || 0) + n;
  p.comboT = CONFIG.COMBO_WINDOW * perksOf(state).comboWindowMult;
  p.nearCombo = p.combo;
  if (p.combo > p.bestCombo) p.bestCombo = p.combo;
  state._comboT = p.comboT;
  pushEvent(state, 'combo', x, y, '', p.combo);
  checkTier(state);
}

function resetCombo(state: GameState): void {
  const p = state.player;
  p.combo = 0;
  p.comboT = 0;
  p.nearCombo = 0;
  p.onBeatStreak = 0;
  state._comboT = 0;
  state._tierLevel = comboTier(state).level;
}

function seedTrail(x: number): TrailPoint[] {
  const trail: TrailPoint[] = [];
  for (let y = -1440; y < 0; y += CONFIG.TRAIL_STEP) {
    trail.push({ x, y, d: y });
  }
  trail.push({ x, y: 0, d: 0 });
  return trail;
}

function neutralPerks(): LoadoutPerks {
  return {
    joinR: CONFIG.JOIN_R,
    magnetR: CONFIG.MAGNET_R,
    moodMult: 1,
    blastCdMult: 1,
    blastR: CONFIG.BLAST_R,
    revives: 1,
    extraRevives: 0,
    coinMult: 1,
    comboWindowMult: 1,
  };
}

function neutralLoadout(): Loadout {
  return {
    character: SHOP_STARTERS.character,
    dhol: SHOP_STARTERS.dhol,
    outfit: SHOP_STARTERS.outfit,
    theme: SHOP_STARTERS.theme,
    upgrades: { magnet: 0, mood: 0, blast: 0, revive: 0, coin: 0 },
    perks: neutralPerks(),
  };
}

function sanitizeLoadout(raw: unknown): Loadout {
  const out = neutralLoadout();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  (['character', 'dhol', 'outfit', 'theme'] as const).forEach((k) => {
    const val = r[k];
    if (typeof val === 'string' && val) out[k] = val;
  });
  if (r.upgrades && typeof r.upgrades === 'object') {
    const up = r.upgrades as Record<string, unknown>;
    (['magnet', 'mood', 'blast', 'revive', 'coin'] as const).forEach((k) => {
      if (isNum(up[k])) {
        out.upgrades[k] = clamp(Math.floor(up[k] as number), 0, 5);
      }
    });
  }
  const p = (r.perks || {}) as Record<string, unknown>;
  if (isNum(p.joinR)) {
    out.perks.joinR = clamp(p.joinR, CONFIG.JOIN_R, CONFIG.JOIN_R + 60);
  }
  if (isNum(p.magnetR)) {
    out.perks.magnetR = clamp(p.magnetR, CONFIG.MAGNET_R, CONFIG.MAGNET_R + 160);
  }
  if (isNum(p.moodMult)) out.perks.moodMult = clamp(p.moodMult, 0.6, 1);
  if (isNum(p.blastCdMult)) {
    out.perks.blastCdMult = clamp(p.blastCdMult, 0.5, 1);
  }
  if (isNum(p.blastR)) {
    out.perks.blastR = clamp(p.blastR, CONFIG.BLAST_R, CONFIG.BLAST_R + 80);
  }
  if (isNum(p.revives)) {
    out.perks.revives = clamp(Math.floor(p.revives), 1, 3);
  }
  out.perks.extraRevives = out.perks.revives - 1;
  if (isNum(p.coinMult)) out.perks.coinMult = clamp(p.coinMult, 1, 1.5);
  if (isNum(p.comboWindowMult)) {
    out.perks.comboWindowMult = clamp(p.comboWindowMult, 1, 1.5);
  }
  return out;
}

function resolveLoadout(
  save: SaveData | null | undefined,
  opts: CreateGameOpts | StartRunOpts | null | undefined,
  state: GameState | null,
): Loadout {
  if (opts && opts.loadout) return sanitizeLoadout(opts.loadout);
  if (save) {
    try {
      return sanitizeLoadout(computeLoadout(save));
    } catch {
      // fall through
    }
  }
  if (!save && state && state.loadout) return sanitizeLoadout(state.loadout);
  return neutralLoadout();
}

function applyLoadout(state: GameState, loadout: Loadout): void {
  state.loadout = loadout;
  state.character = loadout.character;
  state.dholSkin = loadout.dhol;
  state.outfit = loadout.outfit;
  state.shopTheme = loadout.theme;
  state.revivesMax = loadout.perks.revives;
  state.revivesLeft = loadout.perks.revives;
  state.revivesUsed = 0;
  state.reviveUsed = false;
  state.reviveAvailable = state.revivesLeft > 0;
  if (state.player) {
    state.player.blastCdMax = CONFIG.BLAST_CD * loadout.perks.blastCdMult;
  }
}

function freshPlayer(loadout?: Loadout): PlayerState {
  const perks = loadout && loadout.perks ? loadout.perks : neutralPerks();
  return {
    x: CONFIG.PLAYER_START_X,
    y: 0,
    speed: CONFIG.SPEED0,
    mood: 100,
    invuln: 0,
    magnetT: 0,
    djT: 0,
    coins: 0,
    banked: 0,
    venues: 0,
    nearCombo: 0,
    bestCombo: 0,
    shieldT: 0,
    blastCd: 0,
    blastCdMax: CONFIG.BLAST_CD * perks.blastCdMult,
    combo: 0,
    comboT: 0,
    onBeatStreak: 0,
    wobbleT: 0,
    bankCoinMult: 1,
  };
}

function freshStats(): RunStatsState {
  return {
    joined: 0,
    shed: 0,
    maxLine: 0,
    nearMisses: 0,
    bankedBest: 0,
    blasts: 0,
    onBeats: 0,
    gates: 0,
    choiceGates: 0,
    hits: 0,
    shieldSaves: 0,
    bankedValueBest: 0,
    overflow: 0,
    cowNearMisses: 0,
    bestTierLevel: 0,
  };
}

function resolveCity(
  id: CityId | string | null | undefined,
  save: SaveData | null | undefined,
  state: GameState | null | undefined,
): CityInfo | { id: CityId; emphasis: ObstacleKind | null } {
  const want = id || (save && save.city) || (state && state.city) || 'mumbai';
  for (let i = 0; i < CITIES.length; i++) {
    if (CITIES[i] && CITIES[i].id === want) return CITIES[i];
  }
  return CITIES[0] || { id: 'mumbai', emphasis: null };
}

function applyRunContext(
  state: GameState,
  save: SaveData | null | undefined,
  opts: CreateGameOpts | StartRunOpts,
): void {
  const city = resolveCity(opts.city, save, state);
  state.city = city.id;
  state.cityEmphasis = opts.cityEmphasis || city.emphasis || null;
  state.daily =
    opts.daily != null
      ? opts.daily
      : state.daily != null && opts.keepDaily
        ? state.daily
        : false;
  state.dailyDate =
    typeof state.daily === 'string' ? state.daily : opts.dateKey || null;
  state.festival = opts.festival !== undefined ? opts.festival : null;
  state.festivalSetting = (save && save.festival) || 'auto';
}

export interface CreateGameOpts {
  seed?: number | string;
  tutorial?: boolean;
  difficulty?: DifficultyName | string;
  save?: SaveData | null;
  loadout?: Partial<Loadout> | null;
  city?: CityId | string | null;
  cityEmphasis?: ObstacleKind | null;
  daily?: boolean | string;
  keepDaily?: boolean;
  dateKey?: string | null;
  festival?: FestivalInfo | FestivalId | null;
}

export type StartRunOpts = CreateGameOpts;

export function createGame(opts: CreateGameOpts = {}): GameState {
  const seed = opts.seed != null ? opts.seed : 20261217;
  const initLoadout = resolveLoadout(opts.save, opts, null);
  const state: GameState = {
    mode: 'ready',
    time: 0,
    seed,
    rng: createRng(seed),
    player: freshPlayer(initLoadout),
    line: [],
    ghosts: [],
    trail: seedTrail(CONFIG.PLAYER_START_X),
    entities: [],
    events: [],
    tutorial: { active: !!opts.tutorial, done: false },
    coach: null,
    spawnY: 420,
    nextVenueY: CONFIG.VENUE_GAP[0],
    chunkIndex: 0,
    reviveUsed: false,
    reviveT: 0,
    overReason: null,
    stats: freshStats(),
    showHowTo: false,
    difficulty: difficultyProfile(opts.difficulty).name,
    street: 1,
    theme: 0,
    lastRun: null,
    loadout: initLoadout,
    character: 'classic',
    dholSkin: 'dholClassic',
    outfit: 'outfitClassic',
    shopTheme: 'themeClassic',
    revivesMax: 1,
    revivesLeft: 1,
    revivesUsed: 0,
    reviveAvailable: true,
    easeT: 0,
    daily: false,
    dailyDate: null,
    city: 'mumbai',
    cityEmphasis: null,
    festival: null,
    festivalSetting: 'auto',
    _vx: 0,
    _comboT: 0,
    _venueEaseT: 0,
    _hitSlowT: 0,
    _pruneT: 0,
    _tierLevel: 0,
    _curveOffset: 0,
    _blastCoachUntil: 0,
    _fails: 0,
  };
  if (opts.difficulty == null && opts.save && opts.save.difficulty) {
    state.difficulty = difficultyProfile(opts.save.difficulty).name;
  }
  applyLoadout(state, initLoadout);
  applyRunContext(state, opts.save, opts);
  return state;
}

export function worldToScreen(
  state: GameState | null | undefined,
  x: number,
  y: number,
): { x: number; y: number } {
  const py = state && state.player ? state.player.y : 0;
  return { x, y: CONFIG.PLAYER_SCREEN_Y - (y - py) };
}

export function cameraLookahead(state?: Partial<GameState> | null): {
  x: number;
  y: number;
} {
  const p = (state && state.player) || ({} as Partial<PlayerState>);
  const speed = isNum(p.speed) ? p.speed : CONFIG.SPEED0;
  const span = Math.max(1, CONFIG.SPEED_MAX - CONFIG.SPEED0);
  const frac = clamp((speed - CONFIG.SPEED0) / span, 0, 1);
  const vx = state && isNum(state._vx) ? state._vx : 0;
  return {
    y: Math.round(45 * frac * frac),
    x: Math.round(clamp(-vx * 0.045, -24, 24)) || 0,
  };
}

export function lineMultiplier(state?: Partial<GameState> | null): number {
  const n = state && state.line ? state.line.length : 0;
  return Math.min(CONFIG.MULT_CAP, 1 + Math.floor(n / 5));
}

export function runStats(state: GameState): RunStats {
  const p = state.player;
  const s = state.stats || freshStats();
  return {
    distance: Math.floor(Math.max(0, p.y) / 50),
    banked: p.banked,
    coins: p.coins,
    maxLine: s.maxLine || 0,
    nearMisses: s.nearMisses || 0,
    venues: p.venues,
    joined: s.joined || 0,
    shed: s.shed || 0,
    blasts: s.blasts || 0,
    onBeats: s.onBeats || 0,
    gates: s.gates || 0,
    choiceGates: s.choiceGates || 0,
    hits: s.hits || 0,
    shieldSaves: s.shieldSaves || 0,
    overflow: s.overflow || 0,
    bestCombo: p.bestCombo || 0,
    character: state.character || 'classic',
    revivesUsed: state.revivesUsed || 0,
    revivesLeft: isNum(state.revivesLeft) ? state.revivesLeft : 0,
    street: state.street || p.venues + 1,
    difficulty: state.difficulty || CONFIG.DEFAULT_DIFFICULTY,
    tier: comboTier(state).name,
    tierLevel: Math.max(s.bestTierLevel || 0, comboTier(state).level),
    time: state.time || 0,
    playtime: state.time || 0,
    city: state.city || 'mumbai',
    daily: !!state.daily,
    dateKey: state.dailyDate || null,
    festival:
      state.festival && typeof state.festival === 'object'
        ? state.festival.id
        : state.festival || null,
    cowNearMisses: s.cowNearMisses || 0,
    tutorialDone: !!(p.venues >= 1 && (state.time > 40 || (s.blasts || 0) > 0)),
  };
}

export function pauseGame(state: GameState | null | undefined): boolean {
  if (!state || state.mode !== 'playing') return false;
  state.mode = 'paused';
  return true;
}

export function resumeGame(state: GameState | null | undefined): boolean {
  if (!state || state.mode !== 'paused') return false;
  state.mode = 'playing';
  return true;
}

export function exitToMenu(state: GameState | null | undefined): RunStats | null {
  if (!state || !state.player) return null;
  const stats = runStats(state);
  state.lastRun = stats;
  state.mode = 'ready';
  state.coach = null;
  state.ghosts = [];
  state.showHowTo = false;
  state.reviveT = 0;
  state._vx = 0;
  return stats;
}

function updateCoach(state: GameState, emit: boolean): void {
  let text: string | null = null;
  if (isGrace(state)) {
    if (
      state.time >= (state._blastCoachFrom || 0) &&
      state._blastCoachUntil > state.time &&
      state.stats.blasts === 0
    ) {
      text = 'Tap anywhere on the beat — DHOL BLAST!';
    } else {
      text = tutorialCoach(state) || null;
    }
  }
  if (text !== state.coach) {
    state.coach = text;
    if (emit && text) {
      pushEvent(state, 'coach', state.player.x, state.player.y, text, 0);
    }
  }
}

export function startRun(
  state?: GameState | null,
  save?: SaveData | null,
  opts: StartRunOpts = {},
): GameState {
  const s = state || createGame(opts);
  if (opts.seed != null) {
    s.seed = opts.seed;
    s.rng = createRng(opts.seed);
  }
  const effectiveSave = save || opts.save || null;
  const tutorial =
    typeof opts.tutorial === 'boolean'
      ? opts.tutorial
      : !(effectiveSave && effectiveSave.tutorialDone);
  const loadout = resolveLoadout(effectiveSave, opts, s);

  s.mode = 'playing';
  s.time = 0;
  s.player = freshPlayer(loadout);
  s.line = [];
  s.ghosts = [];
  s.trail = seedTrail(s.player.x);
  s.entities = [];
  s.events = [];
  s.tutorial = { active: tutorial, done: false };
  s.coach = null;
  s.chunkIndex = 0;
  applyLoadout(s, loadout);
  s.reviveT = 0;
  s.overReason = null;
  s.stats = freshStats();
  s.showHowTo = false;
  s.difficulty = resolveDifficulty(s, effectiveSave, opts);
  applyRunContext(s, effectiveSave, opts);
  s.street = 1;
  s.theme = 0;
  s.easeT = 0;
  s._vx = 0;
  s._comboT = 0;
  s._venueEaseT = 0;
  s._hitSlowT = 0;
  s._pruneT = 0;
  s._tierLevel = 0;
  s._fails = 0;
  s._blastCoachUntil = 0;
  s._curveOffset = tutorial ? CONFIG.TUTORIAL_CURVE_OFFSET : 0;
  s._tutorialSeeded = false;

  if (tutorial) {
    s.nextVenueY = CONFIG.SPEED0 * 35;
    s.spawnY = 1400;
    const scripted = tutorialEntities();
    s.entities = scripted.slice();
    s._tutorialSeeded = true;
    s.tutorial.seeded = true;
    let maxY = 0;
    scripted.forEach((e) => {
      if (e && e.y > maxY) maxY = e.y;
    });
    if (maxY > 0) s.spawnY = maxY + 600;
  } else {
    s.spawnY = 420;
    s.nextVenueY =
      s.rng.range(CONFIG.VENUE_GAP[0], CONFIG.VENUE_GAP[1]) *
      (CONFIG.FIRST_VENUE_FRAC || 1);
  }

  spawnAhead(s);
  updateCoach(s, false);
  return s;
}

function updateFollowers(state: GameState): void {
  const spacing = CONFIG.DANCER_SPACING;
  for (let i = 0; i < state.line.length; i++) {
    const pos = sampleTrail(state.trail, (i + 1) * spacing);
    state.line[i].x = pos.x;
    state.line[i].y = pos.y;
  }
}

function targetSpeed(state: GameState): number {
  const p = state.player;
  let base = difficultyAt(state).speed;
  if (state._venueEaseT > 0) base *= 1 - 0.18 * (state._venueEaseT / 1.1);
  if (state._hitSlowT > 0) base *= 1 - 0.25 * (state._hitSlowT / 0.35);
  if (p.djT > 0) base *= CONFIG.DJ_SPEED_MULT;
  const profile = difficultyProfile(state.difficulty);
  const cap =
    (CONFIG.SPEED_MAX + difficultyAt(state).streetSpeed) *
    profile.speed *
    (p.djT > 0 ? CONFIG.DJ_SPEED_MULT : 1);
  return Math.min(base, cap);
}

function endRun(state: GameState, reason: string): void {
  state.overReason = reason;
  resetCombo(state);
  if (!isNum(state.revivesLeft)) {
    state.revivesLeft = state.reviveUsed ? 0 : perksOf(state).revives;
  }
  if (state.revivesLeft > 0) {
    state.mode = 'revive';
    state.reviveT = CONFIG.REVIVE_T;
    state.reviveAvailable = true;
  } else {
    state.mode = 'over';
    state.reviveT = 0;
    state.reviveAvailable = false;
    pushEvent(state, 'over', state.player.x, state.player.y, reason, state.player.banked);
  }
}

function dancerKind(e: Entity | null | undefined): DancerKind {
  const k = e && e.kind;
  return k && k in CONFIG.DANCER_VALUES ? (k as DancerKind) : 'normal';
}

function joinMoodGain(state: GameState, kind: DancerKind): number {
  const base = CONFIG.DANCER_JOIN_MOOD[kind] ?? CONFIG.JOIN_MOOD;
  const over = Math.max(0, state.line.length - 15);
  return base * clamp(1 - over / 20, 0.25, 1);
}

function addLineDancer(
  state: GameState,
  kind: DancerKind,
  color: string | null,
  phase: number | null,
  opts?: { noOverflow?: boolean; x?: number; y?: number; fromX?: number; fromY?: number },
): LineDancer | null {
  const p = state.player;
  if (state.line.length >= (CONFIG.LINE_CAP || 30)) {
    if (!(opts && opts.noOverflow)) {
      p.coins += CONFIG.OVERFLOW_COINS;
      state.stats.overflow = (state.stats.overflow || 0) + 1;
      pushEvent(
        state,
        'coin',
        opts && isNum(opts.x) ? opts.x : p.x,
        opts && isNum(opts.y) ? opts.y : p.y,
        'LINE FULL +' + CONFIG.OVERFLOW_COINS,
        CONFIG.OVERFLOW_COINS,
      );
    }
    return null;
  }
  const entry: LineDancer = {
    color: color || state.rng.pick(CONFIG.PALETTE) || '#FFB627',
    phase: isNum(phase) ? phase : state.rng.range(0, Math.PI * 2),
    x: p.x,
    y: p.y - state.line.length * CONFIG.DANCER_SPACING,
    kind,
    value: CONFIG.DANCER_VALUES[kind] || 1,
    scale: CONFIG.DANCER_SCALES[kind] || 1,
    joinedAt: state.time,
    fromX: opts && isNum(opts.fromX) ? opts.fromX : p.x,
    fromY: opts && isNum(opts.fromY) ? opts.fromY : p.y,
  };
  state.line.push(entry);
  state.stats.joined += 1;
  if (state.line.length > state.stats.maxLine) {
    state.stats.maxLine = state.line.length;
  }
  return entry;
}

function joinDancer(state: GameState, e: Entity): boolean {
  const p = state.player;
  const kind = dancerKind(e);
  e.taken = true;
  const entry = addLineDancer(state, kind, e.color, e.phase, {
    x: e.x,
    y: e.y,
    fromX: e.x,
    fromY: e.y,
  });
  p.mood = Math.min(100, p.mood + joinMoodGain(state, kind) * (entry ? 1 : 0.5));
  if (!entry) return false;
  updateFollowers(state);
  let text = '';
  if (state.stats.joined === 1) text = 'SHABASH!';
  else if (kind === 'vip') text = 'VIP JOINED!';
  else if (kind === 'aunty') text = 'AUNTY POWER!';
  else if (kind === 'uncle') text = 'UNCLE WOBBLE!';
  else if (kind === 'kid') text = 'KID ENERGY!';
  pushEvent(state, 'join', e.x, e.y, text, state.line.length);
  if (kind === 'kid') addCombo(state, 1, e.x, e.y);
  if (kind === 'uncle') p.wobbleT = CONFIG.WOBBLE_T;
  checkTier(state);
  return true;
}

function hasVip(state: GameState): boolean {
  for (let i = 0; i < state.line.length; i++) {
    if (state.line[i].kind === 'vip') return true;
  }
  return false;
}

function shedFromLine(state: GameState, count: number): number {
  const n = Math.min(count, state.line.length);
  if (n <= 0) return 0;
  const windowSize = Math.min(state.line.length, n + 3);
  const start = state.line.length - windowSize;
  const idx: number[] = [];
  for (let i = start; i < state.line.length; i++) idx.push(i);
  idx.sort((a, b) => {
    const va = state.line[a].value || 1;
    const vb = state.line[b].value || 1;
    if (va !== vb) return va - vb;
    return b - a;
  });
  const remove = idx.slice(0, n).sort((a, b) => b - a);
  remove.forEach((i) => {
    const d = state.line[i];
    const dir = d.x < state.player.x ? -1 : 1;
    spawnGhost(
      state,
      d,
      dir * (70 + state.rng.range(0, 90)),
      -(50 + state.rng.range(0, 80)),
      'shed',
    );
    state.line.splice(i, 1);
  });
  state.stats.shed += n;
  updateFollowers(state);
  state._tierLevel = comboTier(state).level;
  return n;
}

export function revive(state: GameState | null | undefined): boolean {
  if (!state || state.mode !== 'revive') return false;
  const p = state.player;
  state.revivesLeft = Math.max(0, (isNum(state.revivesLeft) ? state.revivesLeft : 1) - 1);
  state.revivesUsed = (state.revivesUsed || 0) + 1;
  state.reviveUsed = true;
  state.reviveAvailable = state.revivesLeft > 0;
  state.reviveT = 0;
  state.mode = 'playing';
  p.mood = 60;
  p.invuln = 2.5;
  p.blastCd = 0;
  state.easeT = Math.max(state.easeT || 0, CONFIG.EASE_T);
  state._vx = 0;
  for (let i = 0; i < 5; i++) {
    addLineDancer(state, 'normal', null, null, { noOverflow: true });
  }
  updateFollowers(state);
  pushEvent(state, 'revive', p.x, p.y, 'BARAAT IS BACK!', 5);
  checkTier(state);
  return true;
}

export function declineRevive(state: GameState | null | undefined): boolean {
  if (!state || state.mode !== 'revive') return false;
  state.mode = 'over';
  state.reviveT = 0;
  state.reviveAvailable = false;
  pushEvent(
    state,
    'over',
    state.player.x,
    state.player.y,
    state.overReason || '',
    state.player.banked,
  );
  return true;
}

export function dholBlast(
  state: GameState | null | undefined,
  beatPhase?: number,
): boolean {
  if (!state || state.mode !== 'playing') return false;
  const p = state.player;
  if (p.blastCd > 0) return false;

  let onBeat = false;
  const hasPhase = isNum(beatPhase);
  if (hasPhase) {
    const phase = ((beatPhase % 1) + 1) % 1;
    onBeat = phase < CONFIG.ONBEAT_WINDOW || phase > 1 - CONFIG.ONBEAT_WINDOW;
  }

  const perks = perksOf(state);
  p.blastCdMax = CONFIG.BLAST_CD * perks.blastCdMult;
  p.blastCd = p.blastCdMax * (onBeat ? CONFIG.BLAST_ONBEAT_CD_MULT : 1);
  state.stats.blasts += 1;

  const R = perks.blastR;
  const dancers: { e: Entity; d2: number }[] = [];
  let cleared = 0;
  for (let i = 0; i < state.entities.length; i++) {
    const e = state.entities[i];
    if (!e || e.taken) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    if (dx * dx + dy * dy > R * R) continue;
    if (e.type === 'dancer') {
      dancers.push({ e, d2: dx * dx + dy * dy });
    } else if (e.type === 'obstacle') {
      if (e.kind === 'puddle' || e.kind === 'barrel') {
        e.taken = true;
        cleared += 1;
      } else if (e.kind === 'djtruck') {
        // zone: unaffected
      } else {
        const dir = e.x < p.x ? -1 : 1;
        const push = dir * CONFIG.STUN_PUSH;
        e.x = clamp(e.x + push, CONFIG.STREET_L + 20, CONFIG.STREET_R - 20);
        if (isNum(e.baseX)) {
          e.baseX = clamp(e.baseX + push, CONFIG.STREET_L + 20, CONFIG.STREET_R - 20);
        }
        e.stunT = CONFIG.STUN_T;
      }
    }
  }
  dancers.sort((a, b) => a.d2 - b.d2);
  let joined = 0;
  for (let j = 0; j < dancers.length && joined < CONFIG.BLAST_MAX_JOINS; j++) {
    joinDancer(state, dancers[j].e);
    joined += 1;
  }

  pushEvent(state, 'blast', p.x, p.y, 'DHOL BLAST!', joined + cleared);
  if (onBeat) {
    p.onBeatStreak = (p.onBeatStreak || 0) + 1;
    state.stats.onBeats += 1;
    const bonus =
      CONFIG.ONBEAT_COINS +
      Math.min(CONFIG.ONBEAT_STREAK_COIN_CAP, p.onBeatStreak - 1);
    p.coins += bonus;
    pushEvent(state, 'onbeat', p.x, p.y, 'ON BEAT! +' + bonus, bonus);
    addCombo(state, 1, p.x, p.y);
  } else if (hasPhase) {
    p.onBeatStreak = 0;
  }
  checkTier(state);
  return true;
}

function collectPickup(state: GameState, e: Entity): void {
  const p = state.player;
  e.taken = true;
  let text = '';
  let amount = 0;
  if (e.kind === 'chai') {
    p.mood = Math.min(100, p.mood + CONFIG.CHAI_MOOD);
    text = 'CHAI +' + CONFIG.CHAI_MOOD;
    amount = CONFIG.CHAI_MOOD;
  } else if (e.kind === 'garland') {
    p.magnetT = CONFIG.MAGNET_T;
    text = 'GARLAND MAGNET!';
    amount = CONFIG.MAGNET_T;
  } else if (e.kind === 'dj' || e.kind === 'djtruck') {
    p.djT = CONFIG.DJ_T;
    text = 'DJ ZONE!';
    amount = CONFIG.DJ_T;
  } else if (e.kind === 'shield') {
    p.shieldT = CONFIG.SHIELD_T;
    text = 'SHIELD UP!';
    amount = CONFIG.SHIELD_T;
    pushEvent(state, 'shield', e.x, e.y, text, amount);
    pushEvent(state, 'pickup', e.x, e.y, text, amount);
    return;
  }
  pushEvent(state, 'pickup', e.x, e.y, text, amount);
}

function applyGate(state: GameState, chosen: Entity, pair: Entity[]): void {
  const p = state.player;
  pair.forEach((g) => {
    g.taken = true;
  });
  state.stats.gates += 1;
  state.stats.choiceGates += 1;
  let text = '';
  let amount = 0;
  if (chosen.kind === 'dancers') {
    let added = 0;
    for (let i = 0; i < CONFIG.GATE_DANCERS; i++) {
      if (
        addLineDancer(state, 'normal', null, null, {
          x: chosen.x,
          y: chosen.y,
          fromX: chosen.x,
          fromY: chosen.y,
        })
      ) {
        added++;
      }
    }
    updateFollowers(state);
    text = added > 0 ? '+' + added + ' DANCERS!' : 'LINE FULL!';
    amount = added;
  } else if (chosen.kind === 'coins') {
    p.bankCoinMult = CONFIG.GATE_COIN_MULT;
    text = 'x' + CONFIG.GATE_COIN_MULT + ' COINS AT VENUE!';
    amount = CONFIG.GATE_COIN_MULT;
  } else if (chosen.kind === 'magnet') {
    p.magnetT = CONFIG.MAGNET_T;
    text = 'GARLAND MAGNET!';
    amount = CONFIG.MAGNET_T;
  } else if (chosen.kind === 'shield') {
    p.shieldT = CONFIG.SHIELD_T;
    text = 'SHIELD UP!';
    amount = CONFIG.SHIELD_T;
    pushEvent(state, 'shield', chosen.x, chosen.y, text, amount);
  } else {
    text = 'GATE!';
  }
  pushEvent(state, 'gate', chosen.x, chosen.y, text, amount);
  addCombo(state, 1, chosen.x, chosen.y);
  checkTier(state);
}

function checkGates(state: GameState, prevY: number): void {
  const p = state.player;
  const handled: Record<string, boolean> = {};
  for (let i = 0; i < state.entities.length; i++) {
    const e = state.entities[i];
    if (!e || e.taken || e.type !== 'gate') continue;
    if (!(prevY < e.y && p.y >= e.y)) continue;
    const key = e.pairId != null ? 'pair:' + e.pairId : 'solo:' + i;
    if (handled[key]) continue;
    handled[key] = true;
    let pair = [e];
    if (e.pairId != null) {
      pair = state.entities.filter(
        (g) => g && !g.taken && g.type === 'gate' && g.pairId === e.pairId,
      );
      if (!pair.length) pair = [e];
    }
    let chosen = pair[0];
    for (let j = 1; j < pair.length; j++) {
      if (Math.abs(pair[j].x - p.x) < Math.abs(chosen.x - p.x)) {
        chosen = pair[j];
      }
    }
    applyGate(state, chosen, pair);
  }
}

function bankAtVenue(state: GameState, e: Entity): void {
  const p = state.player;
  e.taken = true;
  const count = state.line.length;
  let valueSum = 0;
  state.line.forEach((d) => {
    valueSum += d.value || 1;
  });
  const mult = lineMultiplier(state);
  const tier = comboTier(state);
  const coinMult = p.bankCoinMult || 1;
  const shopCoinMult = perksOf(state).coinMult;
  const soft = CONFIG.BANK_VALUE_SOFT || 15;
  const effValue =
    valueSum <= soft
      ? valueSum
      : soft + (valueSum - soft) * (CONFIG.BANK_VALUE_EXCESS || 0.35);
  const bankMult = Math.min(
    mult * tier.mult * coinMult,
    CONFIG.BANK_MULT_CAP || 7.5,
  );
  const gain =
    count > 0
      ? Math.round(effValue * bankMult * shopCoinMult)
      : Math.round(10 * coinMult * shopCoinMult);
  p.bankCoinMult = 1;
  p.coins += gain;
  p.banked += count;
  p.venues += 1;
  p.mood = 100;
  state.line.forEach((d) => {
    spawnGhost(
      state,
      d,
      (p.x - d.x) * 0.9,
      300 + state.rng.range(0, 90),
      'bank',
    );
  });
  state.line = [];
  state.street = p.venues + 1;
  state.theme = (state.street - 1) % 4;
  if (count > state.stats.bankedBest) state.stats.bankedBest = count;
  if (valueSum > state.stats.bankedValueBest) {
    state.stats.bankedValueBest = valueSum;
  }
  state._venueEaseT = 1.1;
  state._tierLevel = comboTier(state).level;
  if (state.tutorial.active && p.venues === 1 && state.stats.blasts === 0) {
    state._blastCoachFrom = state.time + 2;
    state._blastCoachUntil = state.time + 10;
  }
  if (!(state.nextVenueY != null && state.nextVenueY > e.y + 1)) {
    state.nextVenueY = e.y + state.rng.range(CONFIG.VENUE_GAP[0], CONFIG.VENUE_GAP[1]);
  }
  pushEvent(state, 'venue', p.x, e.y, '', count);
  pushEvent(
    state,
    'bank',
    p.x,
    e.y,
    count > 0 ? '+' + gain + ' COINS' : 'MOOD REFILLED',
    count,
  );
  if (gain > 0) pushEvent(state, 'coin', p.x, e.y, '', gain);
  pushEvent(state, 'street', p.x, e.y, 'STREET ' + state.street, state.street);
}

function hitObstacle(state: GameState, e: Entity): void {
  const p = state.player;
  const grace = isGrace(state);
  e.taken = true;

  if (p.shieldT > 0) {
    p.shieldT = 0;
    p.invuln = CONFIG.INVULN_T;
    state.stats.shieldSaves += 1;
    state._hitSlowT = 0.35;
    pushEvent(state, 'shield', e.x, e.y, 'SHIELD SAVED YOU!', 1);
    pushEvent(state, 'hit', e.x, e.y, '', 0);
    return;
  }

  p.invuln = CONFIG.INVULN_T;
  resetCombo(state);
  state._hitSlowT = 0.35;
  state.stats.hits += 1;
  state._fails = (state._fails || 0) + 1;
  state.easeT = Math.max(
    state.easeT || 0,
    state._fails >= 3 ? CONFIG.EASE_T_HARD : CONFIG.EASE_T,
  );
  p.mood = Math.max(grace ? 50 : 0, p.mood - CONFIG.HIT_MOOD);

  if (e.kind === 'cow') {
    const dir = p.x < e.x ? -1 : 1;
    p.x = clamp(p.x + dir * 48, CONFIG.PLAYER_X_MIN, CONFIG.PLAYER_X_MAX);
    state._vx = dir * 260;
  }

  if (state.line.length === 0) {
    pushEvent(state, 'hit', e.x, e.y, grace ? 'OOF!' : '', 0);
    if (!grace) endRun(state, 'hit');
    return;
  }

  const profile = difficultyProfile(state.difficulty);
  const shedN = grace
    ? difficultyAt(state).shed
    : Math.min(
        CONFIG.SHED_MAX,
        Math.max(
          difficultyAt(state).shed,
          Math.ceil(state.line.length * (CONFIG.SHED_FRAC || 0.2) * profile.shed),
        ),
      );
  const shed = shedFromLine(state, shedN);
  pushEvent(state, 'hit', e.x, e.y, '', shed);
  pushEvent(state, 'shed', e.x, e.y, '-' + shed, shed);
}

function isSolidObstacle(e: Entity | null | undefined): boolean {
  return !!(
    e &&
    e.type === 'obstacle' &&
    e.kind !== 'djtruck' &&
    !((e.stunT || 0) > 0)
  );
}

function updateMoving(state: GameState, dt: number): void {
  for (let i = 0; i < state.entities.length; i++) {
    const e = state.entities[i];
    if (!e || e.taken || e.type !== 'obstacle') continue;
    e._prevX = e.x;
    if ((e.stunT || 0) > 0) {
      e.stunT = Math.max(0, (e.stunT || 0) - dt);
      continue;
    }
    if (e.kind === 'scooter' && !(isNum(e.amp) && e.amp > 0)) {
      const vx =
        isNum(e.vx) && e.vx !== 0
          ? e.vx
          : e.side === 1 || e.x > 270
            ? -CONFIG.SCOOTER_VX
            : CONFIG.SCOOTER_VX;
      e.vx = vx;
      e.x += vx * dt;
      if (e.x < CONFIG.STREET_L - 70 || e.x > CONFIG.STREET_R + 70) {
        if (e.wrap) {
          e.x = vx > 0 ? CONFIG.STREET_L - 60 : CONFIG.STREET_R + 60;
        } else {
          e.taken = true;
        }
      }
      e.baseX = e.x;
    } else if (
      e.kind === 'barrel' ||
      e.kind === 'shifter' ||
      e.kind === 'scooter' ||
      isNum(e.amp)
    ) {
      const amp = isNum(e.amp)
        ? e.amp
        : e.kind === 'shifter'
          ? CONFIG.SHIFTER_AMP
          : CONFIG.BARREL_AMP;
      const freq = isNum(e.freq)
        ? e.freq
        : e.kind === 'shifter'
          ? CONFIG.SHIFTER_FREQ
          : CONFIG.BARREL_FREQ;
      const phase = isNum(e.phase) ? e.phase : 0;
      if (!isNum(e.baseX)) {
        e.baseX = e.x - Math.sin(state.time * freq + phase) * amp;
      }
      e.amp = amp;
      e.freq = freq;
      e.x = clamp(
        e.baseX + Math.sin(state.time * freq + phase) * amp,
        CONFIG.STREET_L + 24,
        CONFIG.STREET_R - 24,
      );
    }
  }
}

function interactions(state: GameState, prevY: number, prevX: number): void {
  const p = state.player;
  const perks = perksOf(state);
  let joinR =
    p.magnetT > 0
      ? perks.magnetR + (p.djT > 0 ? 18 : 0)
      : p.djT > 0
        ? Math.max(CONFIG.DJ_JOIN_R, perks.joinR + (CONFIG.DJ_JOIN_R - CONFIG.JOIN_R))
        : perks.joinR;
  if (hasVip(state)) joinR += CONFIG.VIP_JOIN_BONUS_R;

  checkGates(state, prevY);

  for (let i = 0; i < state.entities.length; i++) {
    const e = state.entities[i];
    if (!e || e.taken) continue;
    const dy = e.y - p.y;
    if (e.type === 'dancer') {
      if (dy > joinR || dy < -joinR) continue;
      const dx = e.x - p.x;
      if (dx * dx + dy * dy <= joinR * joinR) joinDancer(state, e);
    } else if (e.type === 'pickup') {
      if (dy > CONFIG.PICKUP_R || dy < -CONFIG.PICKUP_R) continue;
      const dx = e.x - p.x;
      if (dx * dx + dy * dy <= CONFIG.PICKUP_R * CONFIG.PICKUP_R) {
        collectPickup(state, e);
      }
    } else if (e.type === 'venue') {
      if (e.y <= p.y && e.y > p.y - 300) bankAtVenue(state, e);
    }
  }

  if (p.invuln <= 0) {
    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e || e.taken || !isSolidObstacle(e)) continue;
      if (Math.abs(e.y - p.y) > 160) continue;
      const hb = entityHitbox(e);
      let hit = circleHit(p.x, p.y, CONFIG.HEAD_R, hb.x, hb.y, hb.r);
      if (!hit) {
        hit =
          segmentCircleHit(prevX, prevY, p.x, p.y, hb.x, hb.y, hb.r + CONFIG.HEAD_R) ||
          (isNum(e._prevX) &&
            e._prevX !== e.x &&
            segmentCircleHit(
              e._prevX,
              e.y,
              e.x,
              e.y,
              p.x,
              p.y,
              hb.r + CONFIG.HEAD_R,
            ));
      }
      if (hit) {
        hitObstacle(state, e);
        break;
      }
    }
    if (state.mode !== 'playing') return;
  }

  if (state.line.length > 1) {
    const tailY = p.y - (state.line.length + 2) * CONFIG.DANCER_SPACING - 80;
    const shedIdx: number[] = [];
    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e || e.taken || !isSolidObstacle(e)) continue;
      if (e.y >= p.y - 24 || e.y < tailY) continue;
      const ohb = entityHitbox(e);
      for (let f = 1; f < state.line.length; f++) {
        if (shedIdx.indexOf(f) >= 0) continue;
        const fol = state.line[f];
        if (circleHit(fol.x, fol.y, CONFIG.FOLLOWER_R, ohb.x, ohb.y, ohb.r * 0.85)) {
          shedIdx.push(f);
          e.taken = true;
          state.stats.shed += 1;
          pushEvent(state, 'shed', fol.x, fol.y, '-1', 1);
          break;
        }
      }
    }
    if (shedIdx.length > 0) {
      shedIdx.sort((a, b) => b - a);
      shedIdx.forEach((idx) => {
        const d = state.line[idx];
        const dir = d.x < state.player.x ? -1 : 1;
        spawnGhost(
          state,
          d,
          dir * (70 + state.rng.range(0, 90)),
          -(50 + state.rng.range(0, 80)),
          'shed',
        );
        state.line.splice(idx, 1);
      });
      updateFollowers(state);
      state._tierLevel = comboTier(state).level;
    }
  }

  for (let i = 0; i < state.entities.length; i++) {
    const e = state.entities[i];
    if (!e || e.type !== 'obstacle' || e._nearDone) continue;
    if (prevY < e.y && p.y >= e.y) {
      e._nearDone = true;
      if (e.taken || !isSolidObstacle(e)) continue;
      const nhb = entityHitbox(e);
      const lateral = Math.abs(e.x - p.x);
      const hitDist = nhb.r + CONFIG.HEAD_R;
      if (lateral > hitDist && lateral <= hitDist + CONFIG.NEAR_BAND) {
        state.stats.nearMisses += 1;
        if (e.kind === 'cow') {
          state.stats.cowNearMisses = (state.stats.cowNearMisses || 0) + 1;
        }
        addCombo(state, 1, e.x, e.y);
        p.coins += Math.min(p.combo, CONFIG.NEAR_COIN_CAP || 4);
        const nmEv = pushEvent(state, 'nearmiss', e.x, e.y, '', p.combo);
        nmEv.clearance = Math.round(lateral - hitDist);
        nmEv.kind = e.kind;
        if (p.combo >= 2) {
          pushEvent(state, 'wah', p.x, p.y, 'WAH! x' + p.combo, p.combo);
        }
      }
    }
  }
}

function prune(state: GameState): void {
  const p = state.player;
  const keepBehind = Math.max(1000, state.line.length * CONFIG.DANCER_SPACING + 400);
  state.entities = state.entities.filter((e) => {
    if (!e) return false;
    if (e.taken && e.y < p.y - 350) return false;
    return e.y > p.y - keepBehind;
  });
  const head = state.trail[state.trail.length - 1];
  if (head && state.trail.length > 760) {
    const minD = head.d - 3400;
    let cut = 0;
    while (cut < state.trail.length - 2 && state.trail[cut].d < minD) cut++;
    if (cut > 0) state.trail.splice(0, cut);
  }
}

function substep(state: GameState, dt: number, input: StepInput): void {
  const p = state.player;
  state.time += dt;

  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (p.magnetT > 0) p.magnetT = Math.max(0, p.magnetT - dt);
  if (p.djT > 0) p.djT = Math.max(0, p.djT - dt);
  if (p.shieldT > 0) p.shieldT = Math.max(0, p.shieldT - dt);
  if (p.blastCd > 0) p.blastCd = Math.max(0, p.blastCd - dt);
  if (p.wobbleT > 0) p.wobbleT = Math.max(0, p.wobbleT - dt);
  if (state.easeT > 0) state.easeT = Math.max(0, state.easeT - dt);
  if (state._venueEaseT > 0) state._venueEaseT = Math.max(0, state._venueEaseT - dt);
  if (state._hitSlowT > 0) state._hitSlowT = Math.max(0, state._hitSlowT - dt);
  if (p.comboT > 0) {
    p.comboT -= dt;
    state._comboT = p.comboT;
    if (p.comboT <= 0) {
      p.combo = 0;
      p.nearCombo = 0;
      p.onBeatStreak = 0;
      state._tierLevel = comboTier(state).level;
    }
  }

  updateMoving(state, dt);

  const target = targetSpeed(state);
  const rate = target > p.speed ? 55 : 260;
  p.speed += clamp(target - p.speed, -rate * dt, rate * dt);

  const steer = isNum(input.steer) ? clamp(input.steer, -1, 1) : 0;
  let desiredVx = 0;
  if (Math.abs(steer) > (CONFIG.STEER_DEADZONE || 0.08)) {
    const shaped =
      Math.sign(steer) * Math.pow(Math.abs(steer), CONFIG.STEER_CURVE || 1.25);
    desiredVx = shaped * CONFIG.STEER_SPEED;
  } else if (isNum(input.targetX)) {
    const dxT =
      clamp(input.targetX, CONFIG.PLAYER_X_MIN, CONFIG.PLAYER_X_MAX) - p.x;
    desiredVx =
      Math.abs(dxT) < (CONFIG.DRAG_DEADZONE || 3)
        ? 0
        : clamp(dxT * CONFIG.DRAG_GAIN, -CONFIG.DRAG_MAX_SPEED, CONFIG.DRAG_MAX_SPEED);
  }
  if (p.wobbleT > 0) {
    desiredVx +=
      Math.sin(state.time * 11) * CONFIG.WOBBLE_PUSH * Math.min(1, p.wobbleT);
  }
  for (let i = 0; i < state.entities.length; i++) {
    const te = state.entities[i];
    if (!te || te.taken || te.type !== 'obstacle' || te.kind !== 'djtruck') continue;
    const tdy = te.y - p.y;
    const tdx = p.x - te.x;
    if (
      Math.abs(tdy) < CONFIG.DJTRUCK_ZONE_H &&
      Math.abs(tdx) < CONFIG.DJTRUCK_ZONE_R
    ) {
      const fall = 1 - Math.abs(tdx) / CONFIG.DJTRUCK_ZONE_R;
      desiredVx += (tdx < 0 ? -1 : 1) * CONFIG.DJTRUCK_PUSH * (0.35 + fall);
    }
  }
  state._vx += (desiredVx - state._vx) * Math.min(1, CONFIG.STEER_EASE * dt);
  const prevX = p.x;
  p.x += state._vx * dt;
  if (p.x < CONFIG.PLAYER_X_MIN) {
    p.x = CONFIG.PLAYER_X_MIN;
    if (state._vx < 0) state._vx = 0;
  }
  if (p.x > CONFIG.PLAYER_X_MAX) {
    p.x = CONFIG.PLAYER_X_MAX;
    if (state._vx > 0) state._vx = 0;
  }

  const prevY = p.y;
  p.y += p.speed * dt;

  const last = state.trail[state.trail.length - 1];
  const tdx2 = p.x - last.x;
  const tdy2 = p.y - last.y;
  const seg = Math.sqrt(tdx2 * tdx2 + tdy2 * tdy2);
  if (seg >= CONFIG.TRAIL_STEP) {
    state.trail.push({ x: p.x, y: p.y, d: last.d + seg });
  }
  updateFollowers(state);

  interactions(state, prevY, prevX);
  if (state.mode !== 'playing') return;

  if (isGrace(state)) {
    if (p.mood < 50) p.mood = 50;
  } else {
    p.mood -= difficultyAt(state).moodDrain * dt;
    if (p.mood <= 0) {
      p.mood = 0;
      endRun(state, 'mood');
      return;
    }
  }

  if (state.tutorial.active && state.time >= CONFIG.TUTORIAL_GRACE_T) {
    state.tutorial.active = false;
    state.tutorial.done = true;
  }

  state._pruneT += dt;
  if (state._pruneT >= 1) {
    state._pruneT = 0;
    prune(state);
  }
}

export function stepGame(
  state: GameState | null | undefined,
  dt: number,
  input: StepInput = {},
): GameState | null | undefined {
  if (!state || !isNum(dt) || dt <= 0) return state;

  if (state.mode === 'revive') {
    updateGhosts(state, Math.min(dt, 5));
    state.reviveT -= dt;
    if (state.reviveT <= 0) {
      state.reviveT = 0;
      state.mode = 'over';
      state.reviveAvailable = false;
      pushEvent(
        state,
        'over',
        state.player.x,
        state.player.y,
        state.overReason || '',
        state.player.banked,
      );
    }
    return state;
  }
  if (state.mode === 'over') {
    updateGhosts(state, Math.min(dt, 5));
    return state;
  }
  if (state.mode !== 'playing') return state;

  if (input.blast) dholBlast(state, input.beatPhase);

  const clampedDt = Math.min(dt, 5);
  const startY = state.player.y;
  spawnAhead(state);

  const steps = Math.max(1, Math.ceil(clampedDt / (1 / 60)));
  const h = clampedDt / steps;
  for (let i = 0; i < steps && state.mode === 'playing'; i++) {
    substep(state, h, input);
  }
  updateGhosts(state, clampedDt);

  if (state.mode === 'playing' && state.player.y - startY > 500) {
    spawnAhead(state);
  }
  updateCoach(state, true);
  return state;
}
