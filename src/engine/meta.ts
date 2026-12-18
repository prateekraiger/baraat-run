import { CITIES, CONFIG, SHOP_ITEMS } from './config';
import type {
  DailyBest,
  DailyInfo,
  DailyMission,
  DailyRecordResult,
  DailyState,
  FestivalId,
  FestivalInfo,
  FestivalSetting,
  SaveData,
  ShareCardData,
} from './types';

const DAY = 86400000;
const IST = 5.5 * 3600000; // Asia/Kolkata = UTC+5:30, no DST

function pad(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0
    ? Math.min(1e9, Math.floor(v))
    : 0;
}

function str(v: unknown, fallback: string): string;
function str(v: unknown, fallback: null): string | null;
function str(v: unknown, fallback: string | null): string | null {
  return typeof v === 'string' && v ? v : fallback;
}

function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return h >>> 0;
}

function keyDays(key: unknown): number | null {
  const m = typeof key === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(key) : null;
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCFullYear() === +m[1] &&
    d.getUTCMonth() === +m[2] - 1 &&
    d.getUTCDate() === +m[3]
    ? t / DAY
    : null;
}

function validKey(k: unknown): string | null {
  return keyDays(k) !== null ? (k as string) : null;
}

function isoWeek(key: string): string | null {
  const days = keyDays(key);
  if (days === null) return null;
  const thu = days - ((((days + 3) % 7) + 7) % 7) + 3;
  const year = new Date(thu * DAY).getUTCFullYear();
  return year + '-W' + pad(Math.floor((thu - Date.UTC(year, 0, 1) / DAY) / 7) + 1);
}

export function istDateKey(date?: Date | number): string {
  const t =
    date instanceof Date ? date.getTime() : typeof date === 'number' ? date : NaN;
  const d = new Date((Number.isFinite(t) ? t : Date.now()) + IST);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}

export function dailySeed(dateKey?: string | null): number {
  return hash('baraat-daily:' + (validKey(dateKey) || istDateKey())) || 0x9e3779b9;
}

const MISSIONS: readonly [string, string, number, number][] = [
  ['banked', 'Bank % dancers at venues', 35, 65],
  ['distance', 'Run %m in one baraat', 600, 950],
  ['maxLine', 'Grow a line of % dancers', 16, 24],
  ['onBeats', 'Land % on-beat dhol blasts', 4, 7],
  ['venues', 'Deliver your line to % venues', 2, 3],
  ['coins', 'Collect % coins', 130, 240],
];

export const DAILY_MISSION_BONUS = 100;

export function dailyMission(dateKey?: string | null): DailyMission {
  const key = validKey(dateKey) || istDateKey();
  const h = hash('baraat-mission:' + key);
  const m = MISSIONS[h % 6];
  const target = ((h >>> 8) % 2 === 0 ? m[2] : m[3]);
  return {
    id: m[0] + '-' + target,
    text: m[1].replace('%', String(target)),
    metric: m[0],
    target,
    bonus: DAILY_MISSION_BONUS,
  };
}

export function defaultDaily(): DailyState {
  return {
    lastDate: null,
    streak: 0,
    freezeWeek: null,
    best: null,
    missionDate: null,
    plays: 0,
  };
}

function ensureDaily(save: Partial<SaveData> | null | undefined): DailyState {
  const target: Partial<SaveData> =
    save && typeof save === 'object' ? save : {};
  if (!target.daily || typeof target.daily !== 'object') {
    target.daily = defaultDaily();
  }
  const d = target.daily;
  const b = d.best;
  d.lastDate = validKey(d.lastDate);
  d.missionDate = validKey(d.missionDate);
  d.streak = num(d.streak);
  d.plays = num(d.plays);
  d.freezeWeek =
    typeof d.freezeWeek === 'string' &&
    /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(d.freezeWeek)
      ? d.freezeWeek
      : null;
  d.best =
    b && typeof b === 'object'
      ? {
          dateKey: validKey(b.dateKey),
          banked: num(b.banked),
          coins: num(b.coins),
          distance: num(b.distance),
        }
      : null;
  return d;
}

function copyBest(b: DailyBest | null): DailyBest | null {
  return b
    ? { dateKey: b.dateKey, banked: b.banked, coins: b.coins, distance: b.distance }
    : null;
}

export function dailyInfo(
  save: Partial<SaveData> | null | undefined,
  nowDate?: Date,
): DailyInfo {
  const now =
    nowDate instanceof Date && Number.isFinite(nowDate.getTime())
      ? nowDate
      : new Date();
  const key = istDateKey(now);
  const d = ensureDaily(save);
  const todayDays = keyDays(key)!;
  const lastDays = d.lastDate ? keyDays(d.lastDate) : null;
  const gap = lastDays !== null ? todayDays - lastDays : null;
  const freezeAvailable = d.freezeWeek !== isoWeek(key);
  return {
    dateKey: key,
    seed: dailySeed(key),
    freezeAvailable,
    streak:
      gap !== null && (gap <= 1 || (gap === 2 && freezeAvailable)) ? d.streak : 0,
    best: copyBest(d.best),
    playedToday: d.lastDate === key,
    mission: dailyMission(key),
    missionDone: d.missionDate === key,
    lastDate: d.lastDate,
    plays: d.plays,
    nextInMs: DAY - ((((now.getTime() + IST) % DAY) + DAY) % DAY),
  };
}

export function recordDailyResult(
  save: Partial<SaveData> | null | undefined,
  result: Record<string, unknown> | null | undefined,
  dateKey?: string | null,
): DailyRecordResult {
  const key = validKey(dateKey) || istDateKey();
  const r = result || {};
  if (!save || typeof save !== 'object') {
    const m0 = dailyMission(key);
    return {
      streak: 0,
      freezeUsed: false,
      isBest: false,
      bonus: 0,
      missionDone: false,
      mission: m0,
      dateKey: key,
      best: null,
    };
  }
  const d = ensureDaily(save);
  const run = {
    banked: num(r.banked),
    coins: num(r.coins),
    distance: num(r.distance),
  };
  const b = d.best;
  d.plays += 1;
  const isBest =
    !b ||
    run.banked > b.banked ||
    (run.banked === b.banked &&
      (run.coins > b.coins || (run.coins === b.coins && run.distance > b.distance)));
  if (isBest) {
    d.best = {
      dateKey: key,
      banked: run.banked,
      coins: run.coins,
      distance: run.distance,
    };
  }
  const todayDays = keyDays(key)!;
  const lastDays = d.lastDate ? keyDays(d.lastDate) : null;
  const gap = lastDays !== null ? todayDays - lastDays : null;
  let freezeUsed = false;
  if (gap === null || gap > 2) d.streak = 1;
  else if (gap === 1) d.streak += 1;
  else if (gap === 2) {
    const week = isoWeek(key);
    if (d.freezeWeek !== week) {
      d.freezeWeek = week;
      freezeUsed = true;
      d.streak += 1;
    } else {
      d.streak = 1;
    }
  }
  if (gap === null || gap > 0) d.lastDate = key;
  const mission = dailyMission(key);
  let bonus = 0;
  if (d.missionDate !== key && num(r[mission.metric]) >= mission.target) {
    bonus = mission.bonus;
    d.missionDate = key;
  }
  return {
    streak: d.streak,
    freezeUsed,
    isBest,
    bonus,
    missionDone: d.missionDate === key,
    mission,
    dateKey: key,
    best: copyBest(d.best),
  };
}

const FESTIVALS: Record<FestivalId, [string, string]> = {
  diwali: ['Diwali Season', 'Diyas lit, mithaas ready — the street glows.'],
  holi: ['Holi Season', 'Gulal in the air — every dancer, every colour.'],
  monsoon: ['Monsoon Season', 'First rain on hot streets — mind puddles.'],
};

const FESTIVAL_DATES: Record<'diwali' | 'holi', readonly string[]> = {
  diwali: ['2026-11-08', '2027-10-29', '2028-10-17'],
  holi: ['2026-03-04', '2027-03-22', '2028-03-11'],
};

function festival(id: FestivalId): FestivalInfo {
  return { id, name: FESTIVALS[id][0], tagline: FESTIVALS[id][1] };
}

export function festivalFor(
  dateKey: string,
  override?: FestivalSetting | string | null,
): FestivalInfo | null {
  if (override === 'off') return null;
  if (override && override in FESTIVALS) {
    return festival(override as FestivalId);
  }
  const days = keyDays(dateKey);
  if (days === null) return null;
  for (const id of ['diwali', 'holi'] as const) {
    for (let j = 0; j < 3; j++) {
      const targetDays = keyDays(FESTIVAL_DATES[id][j]);
      if (targetDays !== null && Math.abs(days - targetDays) <= 4) {
        return festival(id);
      }
    }
  }
  const md = dateKey.slice(5);
  return md >= '06-15' && md <= '09-15' ? festival('monsoon') : null;
}

function nameOf(
  list: readonly { id: string; name: string }[],
  id: string,
  fallback: string,
): string {
  for (let i = 0; i < list.length; i++) {
    if (list[i] && list[i].id === id && list[i].name) return list[i].name;
  }
  return typeof id === 'string' && id
    ? id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
    : fallback;
}

export interface ShareCardOpts {
  dateKey?: string | null;
  daily?: boolean;
  character?: string | null;
  city?: string | null;
  tier?: string | null;
  headline?: string | null;
}

export function shareCardData(
  stats?: Record<string, unknown> | null,
  save?: Partial<SaveData> | null,
  opts?: ShareCardOpts | null,
): ShareCardData {
  const st = stats && typeof stats === 'object' ? stats : {};
  const sv = save && typeof save === 'object' ? save : {};
  const op = opts && typeof opts === 'object' ? opts : {};
  const charId =
    str(op.character, null) ||
    str(st.character, null) ||
    str(sv.shop?.equipped?.character, null) ||
    'classic';
  const cityId =
    str(op.city, null) || str(st.city, null) || str(sv.city, null) || 'mumbai';
  const banked = num(st.banked);
  const maxLine = num(st.maxLine);
  let tier = str(op.tier, null) || str(st.tier, null);
  if (!tier) {
    const tiers = CONFIG.TIERS;
    tier = 'Warm-up';
    for (let i = 0; i < tiers.length; i++) {
      if (maxLine >= tiers[i].minScore) tier = tiers[i].name;
    }
  }
  return {
    banked,
    coins: num(st.coins),
    distance: num(st.distance),
    maxLine,
    tier,
    characterId: charId,
    cityId,
    character: nameOf(SHOP_ITEMS, charId, 'Classic Dhol Player'),
    city: nameOf(CITIES, cityId, 'Mumbai'),
    dateKey: validKey(op.dateKey) || istDateKey(),
    daily: op.daily === true || st.daily === true,
    headline:
      str(op.headline, null) ||
      (banked >= 80
        ? 'The whole mohalla showed up!'
        : banked >= 50
          ? 'Full baraat energy!'
          : banked >= 30
            ? 'The street was dancing!'
            : banked >= 15
              ? 'A proper little procession.'
              : 'Every baraat starts somewhere.'),
  };
}

function commas(n: number): string {
  return String(num(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function shareText(data?: Partial<ShareCardData> | null): string {
  const d = data && typeof data === 'object' ? data : shareCardData(null, null, null);
  const dateKey = validKey(d.dateKey);
  return (
    'I banked ' +
    commas(d.banked ?? 0) +
    ' dancers in Baraat Run' +
    (d.daily ? ' (Daily Baraat' + (dateKey ? ', ' + dateKey : '') + ')' : '') +
    '!\n' +
    commas(d.distance ?? 0) +
    'm run · best line ' +
    commas(d.maxLine ?? 0) +
    ' · ' +
    commas(d.coins ?? 0) +
    ' coins · ' +
    str(d.tier, 'Warm-up') +
    ' tier\nLeading the baraat as ' +
    str(d.character, 'Classic Dhol Player') +
    ' in ' +
    str(d.city, 'Mumbai') +
    '.\nCan you beat my baraat?'
  );
}

const MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');

function prettyDate(key: string): string {
  return validKey(key)
    ? +key.slice(8) + ' ' + MONTHS[+key.slice(5, 7) - 1] + ' ' + key.slice(0, 4)
    : '';
}

export function drawShareCard(
  ctx: CanvasRenderingContext2D | Record<string, unknown> | null | undefined,
  W: number,
  H: number,
  data?: Partial<ShareCardData> | null,
): boolean {
  const methods = [
    'save',
    'restore',
    'beginPath',
    'closePath',
    'moveTo',
    'lineTo',
    'quadraticCurveTo',
    'arc',
    'fill',
    'stroke',
    'fillRect',
    'fillText',
  ] as const;
  if (
    !ctx ||
    methods.some(
      (m) => typeof (ctx as Record<string, unknown>)[m] !== 'function',
    )
  ) {
    return false;
  }
  const c = ctx as CanvasRenderingContext2D;
  const raw = data && typeof data === 'object' ? data : {};
  const d = {
    banked: num(raw.banked),
    coins: num(raw.coins),
    distance: num(raw.distance),
    maxLine: num(raw.maxLine),
    tier: str(raw.tier, 'Warm-up'),
    character: str(raw.character, 'Classic Dhol Player'),
    city: str(raw.city, 'Mumbai'),
    dateKey: validKey(raw.dateKey) || istDateKey(),
    daily: raw.daily === true,
    headline: str(raw.headline, 'Every baraat starts somewhere.'),
  };
  const width = num(W) || 1080;
  const height = num(H) || 1350;
  const C = CONFIG.COLORS;
  const pal = CONFIG.PALETTE;
  const indigo = C.indigo;
  const cream = C.cream;
  const marigold = C.marigold;
  const teal = C.teal;
  const pink = C.pink;
  const green = C.green;
  const ink = C.ink;
  const s = Math.min(width / 1080, height / 1350);
  const ox = (width - 1080 * s) / 2;
  const oy = (height - 1350 * s) / 2;

  function X(x: number): number {
    return ox + x * s;
  }
  function Y(y: number): number {
    return oy + y * s;
  }
  function font(w: string, px: number): void {
    c.font = w + ' ' + Math.round(px * s) + 'px system-ui, Arial, sans-serif';
  }
  function circle(x: number, y: number, r: number, fill: string): void {
    c.beginPath();
    c.arc(X(x), Y(y), r * s, 0, 6.2832);
    c.fillStyle = fill;
    c.fill();
  }
  function rr(x: number, y: number, w: number, h: number, r: number): void {
    c.beginPath();
    c.moveTo(X(x + r), Y(y));
    c.lineTo(X(x + w - r), Y(y));
    c.quadraticCurveTo(X(x + w), Y(y), X(x + w), Y(y + r));
    c.lineTo(X(x + w), Y(y + h - r));
    c.quadraticCurveTo(X(x + w), Y(y + h), X(x + w - r), Y(y + h));
    c.lineTo(X(x + r), Y(y + h));
    c.quadraticCurveTo(X(x), Y(y + h), X(x), Y(y + h - r));
    c.lineTo(X(x), Y(y + r));
    c.quadraticCurveTo(X(x), Y(y), X(x + r), Y(y));
    c.closePath();
  }
  function text(txt: string, x: number, y: number, fill: string, maxW?: number): void {
    c.fillStyle = fill;
    if (maxW) c.fillText(txt, X(x), Y(y), maxW * s);
    else c.fillText(txt, X(x), Y(y));
  }
  function garland(x0: number, x1: number, y: number, sag: number, flip: number): void {
    const cols = [marigold, pink, cream, teal];
    for (let i = 0; i <= 15; i++) {
      const t = i / 15;
      const u = 1 - t;
      const px = u * u * x0 + 2 * u * t * ((x0 + x1) / 2) + t * t * x1;
      const py = y + flip * 2 * u * t * sag;
      circle(px, py, i % 2 ? 13 : 16, cols[i % 4]);
      circle(px, py, 5, i % 2 ? cream : pink);
      if (i < 15) circle(px + (x1 - x0) / 30, py + flip * 12, 7, green);
    }
  }

  c.save();
  c.fillStyle = indigo;
  c.fillRect(0, 0, width, height);
  let seed = hash('card:' + d.dateKey + ':' + d.banked);
  c.globalAlpha = 0.16;
  for (let i = 0; i < 90; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const cx = seed % 1080;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    circle(cx, seed % 1350, 4 + ((seed >>> 8) % 6), pal[i % pal.length]);
  }
  c.globalAlpha = 1;
  rr(36, 36, 1008, 1278, 44);
  c.strokeStyle = cream;
  c.lineWidth = 4 * s;
  c.stroke();
  rr(54, 54, 972, 1242, 34);
  c.strokeStyle = marigold;
  c.lineWidth = 2 * s;
  c.stroke();
  garland(70, 540, 78, 120, 1);
  garland(540, 1010, 78, 120, 1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  font('800', 96);
  text('BARAAT RUN', 540, 232, cream);
  c.fillStyle = marigold;
  c.fillRect(X(390), Y(292), 300 * s, 8 * s);
  const badge = (d.daily ? 'DAILY BARAAT · ' : '') + prettyDate(d.dateKey);
  font('700', 34);
  const bw =
    typeof c.measureText === 'function'
      ? Math.min(820, c.measureText(badge).width / s + 72)
      : 460;
  rr(540 - bw / 2, 326, bw, 62, 31);
  c.fillStyle = d.daily ? marigold : teal;
  c.fill();
  text(badge, 540, 358, d.daily ? ink : cream);
  font('600', 42);
  text(d.headline || '', 540, 448, cream, 900);
  font('700', 36);
  text('D A N C E R S   B A N K E D', 540, 522, marigold);
  font('800', 290);
  text(commas(d.banked), 540, 668, marigold, 920);
  for (let k = 0; k < 9; k++) {
    const dx = 190 + k * 87.5;
    const dy = 848 + (k % 2 ? -14 : 10);
    const col = pal[k % pal.length];
    c.strokeStyle = col;
    c.lineWidth = 11 * s;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(X(dx - 30), Y(dy - 34));
    c.lineTo(X(dx), Y(dy - 8));
    c.lineTo(X(dx + 30), Y(dy - 40));
    c.stroke();
    rr(dx - 24, dy - 12, 48, 62, 18);
    c.fillStyle = col;
    c.fill();
    circle(dx, dy - 38, 19, cream);
    circle(dx, dy - 52, 10, marigold);
  }
  rr(120, 932, 840, 236, 28);
  c.fillStyle = cream;
  c.fill();
  const rows: readonly [string, string][] = [
    ['Distance', commas(d.distance) + 'm'],
    ['Best line', commas(d.maxLine) + ' dancers'],
    ['Coins', commas(d.coins)],
    ['Tier', String(d.tier || 'Warm-up')],
  ];
  for (let r = 0; r < 4; r++) {
    const ry = 968 + r * 54;
    font('600', 36);
    c.textAlign = 'left';
    text(rows[r][0], 176, ry, indigo);
    font('800', 38);
    c.textAlign = 'right';
    text(rows[r][1], 904, ry, ink, 460);
    if (r < 3) {
      c.globalAlpha = 0.55;
      c.fillStyle = marigold;
      c.fillRect(X(176), Y(ry + 27), 728 * s, 2 * s);
      c.globalAlpha = 1;
    }
  }
  c.textAlign = 'center';
  font('600', 38);
  text((d.character || '') + '  ·  ' + (d.city || ''), 540, 1204, cream, 900);
  font('800', 54);
  text('Can you beat my baraat?', 540, 1262, marigold, 920);
  garland(70, 540, 1324, 56, -1);
  garland(540, 1010, 1324, 56, -1);
  c.restore();
  return true;
}
