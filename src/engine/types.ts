export type DifficultyName = 'chill' | 'baraat' | 'dhamaka';

export interface DifficultyProfile {
  name: DifficultyName;
  label: string;
  speed: number;
  mood: number;
  density: number;
  shed: number;
}

export type DancerKind = 'normal' | 'kid' | 'aunty' | 'vip' | 'uncle';

export type ObstacleKind =
  | 'puddle'
  | 'barricade'
  | 'cow'
  | 'scooter'
  | 'barrel'
  | 'shifter'
  | 'djtruck';

export type PickupKind = 'garland' | 'chai' | 'dj' | 'shield';

export type GateKind = 'dancers' | 'coins' | 'magnet' | 'shield';

export type EntityType = 'dancer' | 'obstacle' | 'pickup' | 'venue' | 'gate';

export type EntityKind = DancerKind | ObstacleKind | PickupKind | GateKind | 'venue';

export interface Entity {
  id: number;
  type: EntityType;
  kind: EntityKind | null;
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
  taken: boolean;
  phase: number;
  color: string | null;
  scale?: number;
  value?: number;
  baseX?: number;
  amp?: number;
  freq?: number;
  vx?: number;
  side?: number;
  pairId?: string;
  stunT?: number;
  wrap?: boolean;
  _prevX?: number;
  _nearDone?: boolean;
}

export interface Hitbox {
  x: number;
  y: number;
  r: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  d: number;
}

export interface LineDancer {
  color: string;
  phase: number;
  x: number;
  y: number;
  kind: DancerKind;
  value: number;
  scale: number;
  joinedAt: number;
  fromX: number;
  fromY: number;
}

export interface GhostDancer {
  x: number;
  y: number;
  color: string;
  kind: DancerKind;
  scale: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  mode: 'shed' | 'bank';
}

export type FeelTier = 'small' | 'medium' | 'large';

export interface FeelInfo {
  tier: FeelTier;
  trauma: number;
  hitStopMs: number;
  popMs: number;
}

export type GameEventType =
  | 'join'
  | 'nearmiss'
  | 'wah'
  | 'pickup'
  | 'coin'
  | 'combo'
  | 'gate'
  | 'blast'
  | 'onbeat'
  | 'shield'
  | 'shed'
  | 'tier'
  | 'revive'
  | 'bank'
  | 'venue'
  | 'street'
  | 'hit'
  | 'over'
  | 'coach';

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
  text: string;
  amount: number;
  feel: FeelInfo;
  clearance?: number;
  kind?: string | null;
}

export interface ComboTierDef {
  level: number;
  name: string;
  mult: number;
  minScore: number;
}

export interface ComboTier extends ComboTierDef {
  score: number;
}

export interface Rng {
  next: () => number;
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T | undefined;
  chance: (p: number) => boolean;
}

export type ShopCategory = 'character' | 'dhol' | 'outfit' | 'theme';
export type UpgradeKey = 'magnet' | 'mood' | 'blast' | 'revive' | 'coin';

export interface PerkStats {
  joinRBonus?: number;
  magnetRBonus?: number;
  blastRBonus?: number;
  revives?: number;
  moodMult?: number;
  blastCdMult?: number;
  coinMult?: number;
  comboWindowMult?: number;
}

export interface ShopItem {
  id: string;
  cat: ShopCategory | 'upgrade';
  upgradeKey?: UpgradeKey;
  name: string;
  price: number;
  maxLevel?: number;
  prices?: readonly number[];
  growth?: number;
  desc: string;
  perk: string;
  perkStats: PerkStats;
}

export interface ShopState {
  owned: string[];
  equipped: {
    character: string;
    dhol: string;
    outfit: string;
    theme: string;
  };
  upgrades: Record<UpgradeKey, number>;
}

export interface LoadoutPerks {
  joinR: number;
  magnetR: number;
  moodMult: number;
  blastCdMult: number;
  blastR: number;
  revives: number;
  extraRevives: number;
  coinMult: number;
  comboWindowMult: number;
}

export interface Loadout {
  character: string;
  dhol: string;
  outfit: string;
  theme: string;
  upgrades: Record<UpgradeKey, number>;
  perks: LoadoutPerks;
}

export interface BuyResult {
  ok: boolean;
  reason:
    | 'ok'
    | 'invalid-save'
    | 'unknown-item'
    | 'max-level'
    | 'invalid-price'
    | 'insufficient-coins'
    | 'already-owned';
  price: number | null;
  level: number | null;
}

export type CityId = 'mumbai' | 'delhi' | 'jaipur' | 'kolkata' | 'bengaluru';

export interface CityPalette {
  sky: string;
  accent: string;
  building: string;
  building2: string;
  street: string;
}

export interface CityInfo {
  id: CityId;
  name: string;
  unlockBanked: number;
  emphasis: ObstacleKind;
  signs: string[];
  sky: string;
  accent: string;
  building: string;
  palette: CityPalette;
}

export interface MissionDef {
  id: string;
  text: string;
  target: number;
  metric: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  metric: string;
  target: number;
  reward: number;
}

export interface AchievementProgress extends AchievementDef {
  progress: number;
  unlocked: boolean;
}

export interface DailyBest {
  dateKey: string | null;
  banked: number;
  coins: number;
  distance: number;
}

export interface DailyState {
  lastDate: string | null;
  streak: number;
  freezeWeek: string | null;
  best: DailyBest | null;
  missionDate: string | null;
  plays: number;
}

export interface DailyMission {
  id: string;
  text: string;
  metric: string;
  target: number;
  bonus: number;
}

export interface DailyInfo {
  dateKey: string;
  seed: number;
  freezeAvailable: boolean;
  streak: number;
  best: DailyBest | null;
  playedToday: boolean;
  mission: DailyMission;
  missionDone: boolean;
  lastDate: string | null;
  plays: number;
  nextInMs: number;
}

export interface DailyRecordResult {
  streak: number;
  freezeUsed: boolean;
  isBest: boolean;
  bonus: number;
  missionDone: boolean;
  mission: DailyMission;
  dateKey: string;
  best: DailyBest | null;
}

export type FestivalId = 'diwali' | 'holi' | 'monsoon';
export type FestivalSetting = 'auto' | 'off' | FestivalId;

export interface FestivalInfo {
  id: FestivalId;
  name: string;
  tagline: string;
}

export interface ShareCardData {
  banked: number;
  coins: number;
  distance: number;
  maxLine: number;
  tier: string;
  characterId: string;
  cityId: string;
  character: string;
  city: string;
  dateKey: string;
  daily: boolean;
  headline: string;
}

export interface LifetimeStats {
  totalBanked: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  playtimeSec: number;
  bestLine: number;
  cowNearMisses: number;
  onBeats: number;
  blasts: number;
  bestVenues: number;
  bestTier: number;
}

export interface HistoryEntry {
  dateKey: string | null;
  distance: number;
  banked: number;
  coins: number;
  maxLine: number;
  tier: string;
  city: CityId;
  daily: boolean;
}

export interface LastRunSummary {
  distance: number;
  banked: number;
  coins: number;
  maxLine: number;
  venues: number;
  daily: boolean;
  dateKey: string | null;
  city: CityId;
  tier: string | null;
  character: string | null;
}

export interface SaveData {
  v: number;
  best: {
    distance: number;
    banked: number;
    line: number;
  };
  coins: number;
  runs: number;
  missions: Record<string, number>;
  doneMissions: string[];
  muted: boolean;
  reducedMotion: boolean;
  haptics: boolean;
  largeHud: boolean;
  tutorialDone: boolean;
  difficulty: DifficultyName;
  lastRun: LastRunSummary | null;
  shop: ShopState;
  stats: LifetimeStats;
  history: HistoryEntry[];
  city: CityId;
  achievements: {
    unlocked: Record<string, string | null>;
  };
  daily: DailyState;
  festival: FestivalSetting;
}

export interface PlayerState {
  x: number;
  y: number;
  speed: number;
  mood: number;
  invuln: number;
  magnetT: number;
  djT: number;
  coins: number;
  banked: number;
  venues: number;
  nearCombo: number;
  bestCombo: number;
  shieldT: number;
  blastCd: number;
  blastCdMax: number;
  combo: number;
  comboT: number;
  onBeatStreak: number;
  wobbleT: number;
  bankCoinMult: number;
}

export interface RunStatsState {
  joined: number;
  shed: number;
  maxLine: number;
  nearMisses: number;
  bankedBest: number;
  blasts: number;
  onBeats: number;
  gates: number;
  choiceGates: number;
  hits: number;
  shieldSaves: number;
  bankedValueBest: number;
  overflow: number;
  cowNearMisses: number;
  bestTierLevel: number;
}

export interface RunStats {
  distance: number;
  banked: number;
  coins: number;
  maxLine: number;
  nearMisses: number;
  venues: number;
  joined: number;
  shed: number;
  blasts: number;
  onBeats: number;
  gates: number;
  choiceGates: number;
  hits: number;
  shieldSaves: number;
  overflow: number;
  bestCombo: number;
  character: string;
  revivesUsed: number;
  revivesLeft: number;
  street: number;
  difficulty: DifficultyName;
  tier: string;
  tierLevel: number;
  time: number;
  playtime: number;
  city: CityId;
  daily: boolean;
  dateKey: string | null;
  festival: string | null;
  cowNearMisses: number;
  tutorialDone: boolean;
}

export type GameMode = 'ready' | 'playing' | 'paused' | 'revive' | 'over';

export interface GameState {
  mode: GameMode;
  time: number;
  seed: number | string;
  rng: Rng;
  player: PlayerState;
  line: LineDancer[];
  ghosts: GhostDancer[];
  trail: TrailPoint[];
  entities: Entity[];
  events: GameEvent[];
  tutorial: {
    active: boolean;
    done: boolean;
    seeded?: boolean;
  };
  coach: string | null;
  spawnY: number;
  nextVenueY: number | null;
  nextId?: number;
  chunkIndex: number;
  reviveUsed: boolean;
  reviveT: number;
  overReason: string | null;
  stats: RunStatsState;
  showHowTo: boolean;
  difficulty: DifficultyName;
  street: number;
  theme: number;
  lastRun: RunStats | null;
  loadout: Loadout;
  character: string;
  dholSkin: string;
  outfit: string;
  shopTheme: string;
  revivesMax: number;
  revivesLeft: number;
  revivesUsed: number;
  reviveAvailable: boolean;
  easeT: number;
  daily: boolean | string;
  dailyDate: string | null;
  city: CityId;
  cityEmphasis: ObstacleKind | null;
  festival: FestivalInfo | FestivalId | null;
  festivalSetting: FestivalSetting;
  _vx: number;
  _comboT: number;
  _venueEaseT: number;
  _hitSlowT: number;
  _pruneT: number;
  _tierLevel: number;
  _curveOffset: number;
  _blastCoachUntil: number;
  _blastCoachFrom?: number;
  _fails: number;
  _tutorialSeeded?: boolean;
  _spawnRestNext?: boolean;
}

export interface StepInput {
  steer?: number;
  targetX?: number;
  blast?: boolean;
  beatPhase?: number;
}

export interface DifficultySnapshot {
  difficulty: DifficultyName;
  profile: DifficultyProfile;
  street: number;
  time: number;
  curveTime: number;
  grace: boolean;
  speed: number;
  curveSpeed: number;
  moodDrain: number;
  curveMoodDrain: number;
  density: number;
  streetSpeed: number;
  streetMoodMult: number;
  shed: number;
  easeT: number;
}

export interface ChunkDifficultyCtx {
  difficulty?: number;
  d?: number;
  street?: number;
  profile?: DifficultyName | string;
  name?: DifficultyName | string;
  ease?: boolean;
  emphasis?: ObstacleKind | null;
  cityEmphasis?: ObstacleKind | null;
  city?: CityId | null;
}

export interface StorageLike {
  getItem?: (key: string) => string | null;
  setItem?: (key: string, value: string) => void;
  [key: string]: unknown;
}
