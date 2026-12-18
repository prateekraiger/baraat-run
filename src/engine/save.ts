import {
  ACHIEVEMENTS,
  CITIES,
  CONFIG,
  SHOP_ITEMS,
  SHOP_STARTERS,
} from './config';
import { istDateKey } from './meta';
import type {
  AchievementDef,
  AchievementProgress,
  BuyResult,
  CityId,
  CityInfo,
  DailyState,
  DifficultyName,
  FestivalSetting,
  HistoryEntry,
  LifetimeStats,
  Loadout,
  LoadoutPerks,
  MissionDef,
  PerkStats,
  RunStats,
  SaveData,
  ShopCategory,
  ShopItem,
  ShopState,
  StorageLike,
  UpgradeKey,
} from './types';

export const SAVE_KEY = 'baraat-run-save-v1';
const SAVE_VERSION = 1;

export const MISSIONS: readonly MissionDef[] = [
  { id: 'bank-25', text: 'Bank 25 dancers at venues', target: 25, metric: 'banked' },
  { id: 'join-30', text: 'Invite 30 dancers to join', target: 30, metric: 'joined' },
  { id: 'run-800', text: 'Run 800m in total', target: 800, metric: 'distance' },
  { id: 'venue-3', text: 'Deliver to 3 venues', target: 3, metric: 'venues' },
  { id: 'wah-5', text: 'Pull off 5 near misses', target: 5, metric: 'nearMisses' },
  { id: 'line-15', text: 'Grow a line of 15 dancers', target: 15, metric: 'maxLine' },
  { id: 'bank-100', text: 'Bank 100 dancers at venues', target: 100, metric: 'banked' },
  { id: 'run-2500', text: 'Run 2500m in total', target: 2500, metric: 'distance' },
  { id: 'coins-300', text: 'Collect 300 coins', target: 300, metric: 'coins' },
  { id: 'venue-10', text: 'Deliver to 10 venues', target: 10, metric: 'venues' },
  { id: 'line-30', text: 'Grow a line of 30 dancers', target: 30, metric: 'maxLine' },
  { id: 'bank-300', text: 'Bank 300 dancers at venues', target: 300, metric: 'banked' },
  { id: 'blast-10', text: 'Fire 10 dhol blasts', target: 10, metric: 'blasts' },
  { id: 'onbeat-15', text: 'Hit 15 on-beat blasts', target: 15, metric: 'onBeats' },
  { id: 'gate-12', text: 'Choose 12 choice gates', target: 12, metric: 'gates' },
];

function missionReward(mission: MissionDef): number {
  const idx = MISSIONS.indexOf(mission);
  const tier = idx < 0 ? 0 : Math.floor(idx / 3);
  return 30 + tier * 30;
}

const SHOP_CATS: readonly ShopCategory[] = ['character', 'dhol', 'outfit', 'theme'];
const UPGRADE_KEYS: readonly UpgradeKey[] = ['magnet', 'mood', 'blast', 'revive', 'coin'];

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
}

function clampInt(v: unknown, max: number): number {
  return Math.min(max, Math.floor(num(v, 0)));
}

function findItem(id: unknown): ShopItem | null {
  if (typeof id !== 'string') return null;
  for (let i = 0; i < SHOP_ITEMS.length; i++) {
    if (SHOP_ITEMS[i] && SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i];
  }
  return null;
}

export function shopItem(id: string): ShopItem | null {
  const item = findItem(id);
  if (!item) return null;
  const copy: ShopItem = {
    ...item,
    perkStats: { ...item.perkStats },
  };
  if (Array.isArray(item.prices)) copy.prices = item.prices.slice();
  return copy;
}

export function defaultShop(): ShopState {
  return {
    owned: [
      SHOP_STARTERS.character,
      SHOP_STARTERS.dhol,
      SHOP_STARTERS.outfit,
      SHOP_STARTERS.theme,
    ],
    equipped: {
      character: SHOP_STARTERS.character,
      dhol: SHOP_STARTERS.dhol,
      outfit: SHOP_STARTERS.outfit,
      theme: SHOP_STARTERS.theme,
    },
    upgrades: { magnet: 0, mood: 0, blast: 0, revive: 0, coin: 0 },
  };
}

function maxLevelOf(item: ShopItem | null): number {
  return item && typeof item.maxLevel === 'number' && item.maxLevel > 0
    ? Math.floor(item.maxLevel)
    : 0;
}

function sanitizeShop(raw: unknown): ShopState {
  const shop = defaultShop();
  if (!raw || typeof raw !== 'object') return shop;
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.owned)) {
    r.owned.forEach((id) => {
      const item = findItem(id);
      if (item && item.cat !== 'upgrade' && shop.owned.indexOf(item.id) < 0) {
        shop.owned.push(item.id);
      }
    });
  }
  if (r.equipped && typeof r.equipped === 'object') {
    const eq = r.equipped as Record<string, unknown>;
    SHOP_CATS.forEach((cat) => {
      const item = findItem(eq[cat]);
      if (item && item.cat === cat && shop.owned.indexOf(item.id) >= 0) {
        shop.equipped[cat] = item.id;
      }
    });
  }
  if (r.upgrades && typeof r.upgrades === 'object') {
    const up = r.upgrades as Record<string, unknown>;
    UPGRADE_KEYS.forEach((key) => {
      const item = findItem('up' + key.charAt(0).toUpperCase() + key.slice(1));
      const max = item ? maxLevelOf(item) : 5;
      const lvl = Math.floor(num(up[key], 0));
      shop.upgrades[key] = Math.max(0, Math.min(max, lvl));
    });
  }
  return shop;
}

function defaultStats(): LifetimeStats {
  return {
    totalBanked: 0,
    totalCoinsEarned: 0,
    totalCoinsSpent: 0,
    playtimeSec: 0,
    bestLine: 0,
    cowNearMisses: 0,
    onBeats: 0,
    blasts: 0,
    bestVenues: 0,
    bestTier: 0,
  };
}

function defaultDaily(): DailyState {
  return {
    lastDate: null,
    streak: 0,
    freezeWeek: null,
    best: null,
    missionDate: null,
    plays: 0,
  };
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function dateKeyOrNull(v: unknown): string | null {
  if (typeof v !== 'string' || !DATE_KEY_RE.test(v)) return null;
  const y = +v.slice(0, 4);
  const m = +v.slice(5, 7);
  const d = +v.slice(8, 10);
  const t = Date.UTC(y, m - 1, d);
  const dt = new Date(t);
  return dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
    ? v
    : null;
}

function todayKey(): string {
  try {
    return istDateKey(new Date());
  } catch {
    const d = new Date(Date.now() + 19800000);
    const pad = (n: number) => (n < 10 ? '0' : '') + n;
    return (
      d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())
    );
  }
}

function sanitizeStats(raw: unknown, best?: unknown): LifetimeStats {
  const st = defaultStats();
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    st.totalBanked = clampInt(r.totalBanked, 1e9);
    st.totalCoinsEarned = clampInt(r.totalCoinsEarned, 1e9);
    st.totalCoinsSpent = clampInt(r.totalCoinsSpent, 1e9);
    st.playtimeSec = Math.min(
      1e8,
      Math.round(num(r.playtimeSec, 0) * 10) / 10,
    );
    st.bestLine = clampInt(r.bestLine, 10000);
    st.cowNearMisses = clampInt(r.cowNearMisses, 1e9);
    st.onBeats = clampInt(r.onBeats, 1e9);
    st.blasts = clampInt(r.blasts, 1e9);
    st.bestVenues = clampInt(r.bestVenues, 10000);
    st.bestTier = clampInt(r.bestTier, 3);
  }
  if (best && typeof best === 'object') {
    const b = best as Record<string, unknown>;
    st.totalBanked = Math.max(st.totalBanked, clampInt(b.banked, 1e9));
    st.bestLine = Math.max(st.bestLine, clampInt(b.line, 10000));
  }
  return st;
}

function ensureShop(save: SaveData): ShopState {
  save.shop = sanitizeShop(save.shop);
  save.coins = Math.min(1e9, Math.floor(num(save.coins, 0)));
  save.stats = sanitizeStats(save.stats, save.best);
  return save.shop;
}

function spendCoins(save: SaveData, price: number): void {
  save.coins -= price;
  save.stats.totalCoinsSpent += price;
}

function validPrice(p: unknown): number | null {
  return typeof p === 'number' && Number.isFinite(p) && p >= 0
    ? Math.floor(p)
    : null;
}

function priceForLevel(item: ShopItem, level: number): number | null {
  if (Array.isArray(item.prices) && level < item.prices.length) {
    return validPrice(item.prices[level]);
  }
  const base = validPrice(item.price);
  if (base === null) return null;
  const growth =
    typeof item.growth === 'number' && Number.isFinite(item.growth) && item.growth > 1
      ? item.growth
      : 1.8;
  return Math.round((base * Math.pow(growth, level)) / 5) * 5;
}

export function upgradePrice(save: SaveData, id: string): number | null {
  const item = findItem(id);
  if (!item || item.cat !== 'upgrade' || !item.upgradeKey || !save || typeof save !== 'object') {
    return null;
  }
  const shop = ensureShop(save);
  const level = shop.upgrades[item.upgradeKey] || 0;
  if (level >= maxLevelOf(item)) return null;
  return priceForLevel(item, level);
}

export function buyItem(save: SaveData, id: string): BuyResult {
  if (!save || typeof save !== 'object') {
    return { ok: false, reason: 'invalid-save', price: null, level: null };
  }
  const item = findItem(id);
  if (!item) {
    return { ok: false, reason: 'unknown-item', price: null, level: null };
  }
  const shop = ensureShop(save);
  if (item.cat === 'upgrade' && item.upgradeKey) {
    const level = shop.upgrades[item.upgradeKey] || 0;
    if (level >= maxLevelOf(item)) {
      return { ok: false, reason: 'max-level', price: null, level };
    }
    const upPrice = priceForLevel(item, level);
    if (upPrice === null) {
      return { ok: false, reason: 'invalid-price', price: null, level };
    }
    if (save.coins < upPrice) {
      return { ok: false, reason: 'insufficient-coins', price: upPrice, level };
    }
    spendCoins(save, upPrice);
    shop.upgrades[item.upgradeKey] = level + 1;
    return { ok: true, reason: 'ok', price: upPrice, level: level + 1 };
  }
  const price = validPrice(item.price);
  if (price === null) {
    return { ok: false, reason: 'invalid-price', price: null, level: null };
  }
  if (shop.owned.indexOf(item.id) >= 0) {
    return { ok: false, reason: 'already-owned', price, level: null };
  }
  if (save.coins < price) {
    return { ok: false, reason: 'insufficient-coins', price, level: null };
  }
  spendCoins(save, price);
  shop.owned.push(item.id);
  return { ok: true, reason: 'ok', price, level: null };
}

export function equipItem(save: SaveData, id: string): boolean {
  if (!save || typeof save !== 'object') return false;
  const item = findItem(id);
  if (!item || item.cat === 'upgrade' || SHOP_CATS.indexOf(item.cat) < 0) {
    return false;
  }
  const shop = ensureShop(save);
  if (shop.owned.indexOf(item.id) < 0) return false;
  shop.equipped[item.cat] = item.id;
  return true;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function loadout(save?: SaveData | null): Loadout {
  const shop = save && typeof save === 'object' ? ensureShop(save) : defaultShop();
  const perks: LoadoutPerks = {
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

  function applyStats(stats: PerkStats | undefined, times: number): void {
    if (!stats || typeof stats !== 'object') return;
    const s = stats;
    function add(
      key: 'joinR' | 'magnetR' | 'blastR' | 'extraRevives',
      field: keyof PerkStats,
    ): void {
      const v = s[field];
      if (typeof v === 'number' && Number.isFinite(v)) perks[key] += v * times;
    }
    function mult(
      key: 'moodMult' | 'blastCdMult' | 'coinMult' | 'comboWindowMult',
      field: keyof PerkStats,
    ): void {
      const v = s[field];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        perks[key] *= Math.pow(v, times);
      }
    }
    add('joinR', 'joinRBonus');
    add('magnetR', 'magnetRBonus');
    add('blastR', 'blastRBonus');
    add('extraRevives', 'revives');
    mult('moodMult', 'moodMult');
    mult('blastCdMult', 'blastCdMult');
    mult('coinMult', 'coinMult');
    mult('comboWindowMult', 'comboWindowMult');
  }

  const character = findItem(shop.equipped.character);
  if (character) applyStats(character.perkStats, 1);
  UPGRADE_KEYS.forEach((key) => {
    const lvl = shop.upgrades[key] || 0;
    if (!lvl) return;
    const item = findItem('up' + key.charAt(0).toUpperCase() + key.slice(1));
    if (item) applyStats(item.perkStats, lvl);
  });

  function clampPerk(v: number, lo: number, hi: number, fallback: number): number {
    return typeof v === 'number' && Number.isFinite(v)
      ? Math.max(lo, Math.min(hi, v))
      : fallback;
  }

  perks.joinR = clampPerk(perks.joinR, 0, 1000, 46);
  perks.magnetR = clampPerk(perks.magnetR, 0, 1000, 138);
  perks.blastR = clampPerk(perks.blastR, 0, 1000, 205);
  perks.extraRevives = Math.floor(clampPerk(perks.extraRevives, 0, 9, 0));
  perks.revives = 1 + perks.extraRevives;
  perks.moodMult = round4(clampPerk(perks.moodMult, 0.1, 10, 1));
  perks.blastCdMult = round4(clampPerk(perks.blastCdMult, 0.1, 10, 1));
  perks.coinMult = round4(clampPerk(perks.coinMult, 0.1, 10, 1));
  perks.comboWindowMult = round4(clampPerk(perks.comboWindowMult, 0.1, 10, 1));

  return {
    character: shop.equipped.character,
    dhol: shop.equipped.dhol,
    outfit: shop.equipped.outfit,
    theme: shop.equipped.theme,
    upgrades: { ...shop.upgrades },
    perks,
  };
}

const TIER_NAMES = ['Warm-up', 'Baraat', 'Full Baraat', 'DHAMAKA'] as const;

export function cityById(id: unknown): CityInfo | null {
  if (typeof id !== 'string') return null;
  for (let i = 0; i < CITIES.length; i++) {
    if (CITIES[i] && CITIES[i].id === id) {
      return {
        ...CITIES[i],
        signs: CITIES[i].signs.slice(),
        palette: { ...CITIES[i].palette },
      };
    }
  }
  return null;
}

export function cityUnlocked(
  save: Partial<SaveData> | null | undefined,
  id: unknown,
): boolean {
  const city = cityById(id);
  if (!city) return false;
  let total = save && save.stats ? num(save.stats.totalBanked, 0) : 0;
  if (save && save.best) total = Math.max(total, num(save.best.banked, 0));
  return total >= (city.unlockBanked || 0);
}

export function equipCity(save: SaveData, id: CityId): boolean {
  if (!save || typeof save !== 'object') return false;
  if (!cityUnlocked(save, id)) return false;
  save.city = id;
  return true;
}

function sanitizeHistory(raw: unknown): HistoryEntry[] {
  const out: HistoryEntry[] = [];
  if (!Array.isArray(raw)) return out;
  raw.slice(0, 10000).forEach((h) => {
    if (!h || typeof h !== 'object') return;
    const entry = h as Record<string, unknown>;
    const tier =
      typeof entry.tier === 'string' &&
      (TIER_NAMES as readonly string[]).indexOf(entry.tier) >= 0
        ? entry.tier
        : 'Warm-up';
    const city = cityById(entry.city) ? (entry.city as CityId) : 'mumbai';
    out.push({
      dateKey: dateKeyOrNull(entry.dateKey),
      distance: clampInt(entry.distance, 1e9),
      banked: clampInt(entry.banked, 1e9),
      coins: clampInt(entry.coins, 1e9),
      maxLine: clampInt(entry.maxLine, 10000),
      tier,
      city,
      daily: entry.daily === true,
    });
  });
  out.sort(
    (a, b) => b.banked - a.banked || b.distance - a.distance || b.coins - a.coins,
  );
  return out.slice(0, 5);
}

function sanitizeDaily(raw: unknown): DailyState {
  const d = defaultDaily();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  d.lastDate = dateKeyOrNull(r.lastDate);
  d.streak = clampInt(r.streak, 10000);
  d.freezeWeek =
    typeof r.freezeWeek === 'string' &&
    /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(r.freezeWeek)
      ? r.freezeWeek
      : null;
  d.missionDate = dateKeyOrNull(r.missionDate);
  d.plays = clampInt(r.plays, 1e9);
  if (r.best && typeof r.best === 'object') {
    const b = r.best as Record<string, unknown>;
    d.best = {
      dateKey: dateKeyOrNull(b.dateKey),
      banked: clampInt(b.banked, 1e9),
      coins: clampInt(b.coins, 1e9),
      distance: clampInt(b.distance, 1e9),
    };
  }
  return d;
}

function sanitizeAchievements(raw: unknown): { unlocked: Record<string, string | null> } {
  const out: { unlocked: Record<string, string | null> } = { unlocked: {} };
  const src =
    raw && typeof raw === 'object'
      ? (raw as Record<string, unknown>).unlocked
      : null;
  if (!src || typeof src !== 'object') return out;
  const map = src as Record<string, unknown>;
  ACHIEVEMENTS.forEach((a) => {
    if (a.id in map) out.unlocked[a.id] = dateKeyOrNull(map[a.id]);
  });
  return out;
}

function achievementMetric(save: SaveData, metric: string): number {
  const st = save.stats;
  switch (metric) {
    case 'totalBanked':
      return num(st.totalBanked, 0);
    case 'bestBanked':
      return save.best ? num(save.best.banked, 0) : 0;
    case 'bestLine':
      return Math.max(num(st.bestLine, 0), save.best ? num(save.best.line, 0) : 0);
    case 'bestTier':
      return num(st.bestTier, 0);
    case 'bestVenues':
      return num(st.bestVenues, 0);
    case 'onBeats':
      return num(st.onBeats, 0);
    case 'cowNearMisses':
      return num(st.cowNearMisses, 0);
    case 'blasts':
      return num(st.blasts, 0);
    case 'totalCoinsEarned':
      return num(st.totalCoinsEarned, 0);
    case 'shopOwned':
      return save.shop && Array.isArray(save.shop.owned) ? save.shop.owned.length : 0;
    case 'dailyStreak':
      return save.daily ? num(save.daily.streak, 0) : 0;
    case 'dailyPlays':
      return save.daily ? num(save.daily.plays, 0) : 0;
    default:
      return num((st as unknown as Record<string, unknown>)[metric], 0);
  }
}

export function defaultSave(): SaveData {
  return {
    v: SAVE_VERSION,
    best: { distance: 0, banked: 0, line: 0 },
    coins: 0,
    runs: 0,
    missions: {},
    doneMissions: [],
    muted: false,
    reducedMotion: false,
    haptics: true,
    largeHud: false,
    tutorialDone: false,
    difficulty: 'baraat',
    lastRun: null,
    shop: defaultShop(),
    stats: defaultStats(),
    history: [],
    city: 'mumbai',
    achievements: { unlocked: {} },
    daily: defaultDaily(),
    festival: 'auto',
  };
}

function sanitize(raw: unknown): SaveData {
  const save = defaultSave();
  if (!raw || typeof raw !== 'object') return save;
  const r = raw as Record<string, unknown>;
  if (r.best && typeof r.best === 'object') {
    const b = r.best as Record<string, unknown>;
    save.best.distance = clampInt(b.distance, 1e9);
    save.best.banked = clampInt(b.banked, 1e9);
    save.best.line = clampInt(b.line, 10000);
  }
  save.coins = clampInt(r.coins, 1e9);
  save.runs = clampInt(r.runs, 1e9);
  if (r.missions && typeof r.missions === 'object') {
    const ms = r.missions as Record<string, unknown>;
    for (let i = 0; i < MISSIONS.length; i++) {
      const m = MISSIONS[i];
      const p = Math.floor(num(ms[m.id], 0));
      if (p > 0) save.missions[m.id] = Math.min(p, m.target);
    }
  }
  if (Array.isArray(r.doneMissions)) {
    const known: Record<string, boolean> = {};
    MISSIONS.forEach((m) => {
      known[m.id] = true;
    });
    r.doneMissions.forEach((id) => {
      if (typeof id === 'string' && known[id] && save.doneMissions.indexOf(id) < 0) {
        save.doneMissions.push(id);
      }
    });
  }
  save.muted = r.muted === true;
  save.reducedMotion = r.reducedMotion === true;
  save.haptics = r.haptics !== false;
  save.largeHud = r.largeHud === true;
  save.tutorialDone = r.tutorialDone === true;
  save.difficulty =
    r.difficulty === 'chill' || r.difficulty === 'dhamaka'
      ? (r.difficulty as DifficultyName)
      : 'baraat';
  if (r.lastRun && typeof r.lastRun === 'object') {
    const lr = r.lastRun as Record<string, unknown>;
    save.lastRun = {
      distance: clampInt(lr.distance, 1e9),
      banked: clampInt(lr.banked, 1e9),
      coins: clampInt(lr.coins, 1e9),
      maxLine: clampInt(lr.maxLine, 10000),
      venues: clampInt(lr.venues, 10000),
      daily: lr.daily === true,
      dateKey: dateKeyOrNull(lr.dateKey),
      city: cityById(lr.city) ? (lr.city as CityId) : 'mumbai',
      tier:
        typeof lr.tier === 'string' &&
        (TIER_NAMES as readonly string[]).indexOf(lr.tier) >= 0
          ? lr.tier
          : null,
      character:
        typeof lr.character === 'string' && lr.character.length <= 24
          ? lr.character
          : null,
    };
  }
  save.shop = sanitizeShop(r.shop);
  save.stats = sanitizeStats(r.stats, save.best);
  save.history = sanitizeHistory(r.history);
  save.city =
    cityById(r.city) && cityUnlocked(save, r.city) ? (r.city as CityId) : 'mumbai';
  save.achievements = sanitizeAchievements(r.achievements);
  save.daily = sanitizeDaily(r.daily);
  save.festival =
    typeof r.festival === 'string' &&
    ['auto', 'off', 'diwali', 'holi', 'monsoon'].indexOf(r.festival) >= 0
      ? (r.festival as FestivalSetting)
      : 'auto';
  return save;
}

function assignCanonical(save: SaveData, clean: SaveData): void {
  save.v = clean.v;
  save.best = clean.best;
  save.coins = clean.coins;
  save.runs = clean.runs;
  save.missions = clean.missions;
  save.doneMissions = clean.doneMissions;
  save.muted = clean.muted;
  save.reducedMotion = clean.reducedMotion;
  save.haptics = clean.haptics;
  save.largeHud = clean.largeHud;
  save.tutorialDone = clean.tutorialDone;
  save.difficulty = clean.difficulty;
  save.lastRun = clean.lastRun;
  save.shop = clean.shop;
  save.stats = clean.stats;
  save.history = clean.history;
  save.city = clean.city;
  save.achievements = clean.achievements;
  save.daily = clean.daily;
  save.festival = clean.festival;
}

export function achievementProgress(save?: SaveData | null): AchievementProgress[] {
  const s = save && typeof save === 'object' ? save : defaultSave();
  if (
    !s.stats ||
    typeof s.stats !== 'object' ||
    !s.best ||
    typeof s.best !== 'object' ||
    !s.daily ||
    typeof s.daily !== 'object' ||
    !s.shop ||
    typeof s.shop !== 'object' ||
    !s.achievements ||
    typeof s.achievements !== 'object' ||
    !s.achievements.unlocked ||
    typeof s.achievements.unlocked !== 'object'
  ) {
    assignCanonical(s, sanitize(s));
  }
  return ACHIEVEMENTS.map((a) => ({
    id: a.id,
    name: a.name,
    desc: a.desc,
    metric: a.metric,
    reward: a.reward,
    progress: Math.min(achievementMetric(s, a.metric), a.target),
    target: a.target,
    unlocked: a.id in s.achievements.unlocked,
  }));
}

export function checkAchievements(
  save: SaveData,
  dateKey?: string | null,
): AchievementDef[] {
  if (!save || typeof save !== 'object') return [];
  assignCanonical(save, sanitize(save));
  const stamp = dateKeyOrNull(dateKey) || todayKey();
  const newly: AchievementDef[] = [];
  ACHIEVEMENTS.forEach((a) => {
    if (a.id in save.achievements.unlocked) return;
    if (achievementMetric(save, a.metric) >= a.target) {
      save.achievements.unlocked[a.id] = stamp;
      const reward = Math.min(1e9, Math.floor(num(a.reward, 0)));
      save.coins = Math.min(1e9, save.coins + reward);
      save.stats.totalCoinsEarned += reward;
      newly.push({ ...a });
    }
  });
  return newly;
}

function resolveStorage(storage?: StorageLike | string | null): StorageLike | string | null {
  if (storage !== undefined && storage !== null) return storage;
  try {
    if (typeof localStorage !== 'undefined') return localStorage as unknown as StorageLike;
  } catch {
    // storage blocked
  }
  return null;
}

export function loadSave(storage?: StorageLike | string | null): SaveData {
  const store = resolveStorage(storage);
  if (!store) return defaultSave();
  let raw: unknown = null;
  try {
    if (typeof store === 'string') raw = store;
    else if (typeof store.getItem === 'function') raw = store.getItem(SAVE_KEY);
    else raw = store[SAVE_KEY];
  } catch {
    return defaultSave();
  }
  if (raw == null || raw === '') return defaultSave();
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return defaultSave();
    }
  }
  if (!parsed || typeof parsed !== 'object') return defaultSave();
  const obj = parsed as Record<string, unknown>;
  if ('v' in obj && obj.v !== SAVE_VERSION) {
    return defaultSave();
  }
  return sanitize(obj);
}

export function persistSave(
  storage: StorageLike | null | undefined,
  save: SaveData,
): boolean {
  const store = resolveStorage(storage);
  if (!store || typeof store === 'string' || !save || typeof save !== 'object' || Array.isArray(save)) {
    return false;
  }
  const clean = sanitize(save);
  assignCanonical(save, clean);
  try {
    const text = JSON.stringify(clean);
    if (typeof store.setItem === 'function') store.setItem(SAVE_KEY, text);
    else if (typeof store === 'object') store[SAVE_KEY] = text;
    else return false;
    return true;
  } catch {
    return false;
  }
}

export function activeMissions(save?: Partial<SaveData> | null): MissionDef[] {
  const done = save && Array.isArray(save.doneMissions) ? save.doneMissions : [];
  const active: MissionDef[] = [];
  for (let i = 0; i < MISSIONS.length && active.length < 3; i++) {
    if (done.indexOf(MISSIONS[i].id) < 0) active.push(MISSIONS[i]);
  }
  return active;
}

export interface ApplyRunResult {
  completed: MissionDef[];
  coinsEarned: number;
  achievements: AchievementDef[];
}

export function applyRunToSave(
  save: SaveData,
  stats?: Partial<RunStats> & { line?: number } | null,
): ApplyRunResult {
  if (!save || typeof save !== 'object') save = defaultSave();
  assignCanonical(save, sanitize(save));

  const s = stats || {};
  const distance = clampInt(s.distance, 1e9);
  const banked = clampInt(s.banked, 1e9);
  const coins = clampInt(s.coins, 1e9);
  const maxLine = clampInt(s.maxLine != null ? s.maxLine : s.line, 10000);

  save.runs += 1;
  save.coins += coins;
  if (distance > save.best.distance) save.best.distance = distance;
  if (banked > save.best.banked) save.best.banked = banked;
  if (maxLine > save.best.line) save.best.line = maxLine;
  if (s.tutorialDone === true) save.tutorialDone = true;

  const values: Record<string, number> = {
    distance,
    banked,
    coins,
    maxLine,
    nearMisses: clampInt(s.nearMisses, 1e9),
    venues: clampInt(s.venues, 10000),
    joined: clampInt(s.joined, 1e9),
    blasts: clampInt(s.blasts, 1e9),
    onBeats: clampInt(s.onBeats, 1e9),
    gates: clampInt(s.gates, 1e9),
  };

  const completed: MissionDef[] = [];
  let coinsEarned = 0;
  activeMissions(save).forEach((mission) => {
    if (save.doneMissions.indexOf(mission.id) >= 0) return;
    const gain = values[mission.metric] || 0;
    const prev = save.missions[mission.id] || 0;
    let progress = mission.metric === 'maxLine' ? Math.max(prev, gain) : prev + gain;
    progress = Math.min(progress, mission.target);
    if (progress > 0) save.missions[mission.id] = progress;
    if (progress >= mission.target) {
      save.doneMissions.push(mission.id);
      completed.push(mission);
      coinsEarned += missionReward(mission);
    }
  });
  save.coins += coinsEarned;

  const st = save.stats;
  st.totalBanked += Math.floor(banked);
  st.totalCoinsEarned += Math.floor(coins) + coinsEarned;
  const rawPlaytime = s.playtime != null ? s.playtime : s.time;
  st.playtimeSec =
    Math.round((st.playtimeSec + Math.min(1e8, num(rawPlaytime, 0))) * 10) / 10;
  st.bestLine = Math.max(st.bestLine, Math.floor(maxLine));
  st.cowNearMisses += clampInt(s.cowNearMisses, 1e9);
  st.onBeats += Math.floor(values.onBeats);
  st.blasts += Math.floor(values.blasts);
  st.bestVenues = Math.max(st.bestVenues, Math.floor(values.venues));
  const tierLevel =
    typeof s.tierLevel === 'number'
      ? clampInt(s.tierLevel, 3)
      : Math.max(0, (TIER_NAMES as readonly string[]).indexOf(s.tier || ''));
  st.bestTier = Math.max(st.bestTier, tierLevel);
  const dateKey =
    dateKeyOrNull(s.dateKey) ||
    dateKeyOrNull(s.daily as unknown) ||
    todayKey();
  save.history = sanitizeHistory(
    save.history.concat([
      {
        dateKey,
        distance,
        banked,
        coins,
        maxLine,
        tier: TIER_NAMES[tierLevel],
        city: cityById(s.city) ? (s.city as CityId) : save.city,
        daily: s.daily === true || !!dateKeyOrNull(s.daily as unknown),
      },
    ]),
  );
  const achievements = checkAchievements(save, dateKey);
  return { completed, coinsEarned, achievements };
}
