import { create } from 'zustand';
import {
  applyRunToSave,
  buyItem,
  comboTier,
  CONFIG,
  dailyInfo,
  equipCity,
  equipItem,
  festivalFor,
  istDateKey,
  loadout,
  loadSave,
  persistSave,
  recordDailyResult,
} from '../engine';
import type {
  AchievementDef,
  BuyResult,
  CityId,
  ComboTier,
  DailyInfo,
  DailyRecordResult,
  DifficultyName,
  FestivalInfo,
  FestivalSetting,
  GameMode,
  GameState,
  Loadout,
  MissionDef,
  RunStats,
  SaveData,
} from '../engine';

export type ScreenRoute = 'home' | 'playing' | 'paused' | 'results';

export interface HudSnapshot {
  banked: number;
  lineCount: number;
  coins: number;
  distance: number;
  mood: number;
  street: number;
  speed: number;
  combo: number;
  comboT: number;
  tier: ComboTier;
  blastCd: number;
  blastCdMax: number;
  shieldT: number;
  magnetT: number;
  djT: number;
  bankCoinMult: number;
  revivesLeft: number;
  reviveT: number;
  mode: GameMode;
  coach: string | null;
  isGrace: boolean;
  daily: boolean;
  city: CityId;
  overReason: string | null;
}

export interface RunResultsSummary {
  stats: RunStats;
  completedMissions: MissionDef[];
  missionCoinsEarned: number;
  unlockedAchievements: AchievementDef[];
  dailyResult: DailyRecordResult | null;
}

export interface RunRequest {
  daily: boolean;
  tutorial?: boolean;
  seed?: number;
  nonce: number;
}

function defaultHud(save: SaveData): HudSnapshot {
  return {
    banked: 0,
    lineCount: 0,
    coins: 0,
    distance: 0,
    mood: 100,
    street: 1,
    speed: CONFIG.SPEED0,
    combo: 0,
    comboT: 0,
    tier: { level: 0, name: 'Warm-up', mult: 1, minScore: 0, score: 0 },
    blastCd: 0,
    blastCdMax: CONFIG.BLAST_CD,
    shieldT: 0,
    magnetT: 0,
    djT: 0,
    bankCoinMult: 1,
    revivesLeft: 1,
    reviveT: 0,
    mode: 'ready',
    coach: null,
    isGrace: false,
    daily: false,
    city: save.city,
    overReason: null,
  };
}

function safePersist(save: SaveData): void {
  try {
    persistSave(undefined, save);
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export interface GameStoreState {
  screen: ScreenRoute;
  save: SaveData;
  loadout: Loadout;
  daily: DailyInfo;
  festival: FestivalInfo | null;
  hud: HudSnapshot;
  runRequest: RunRequest | null;
  lastRunStats: RunStats | null;
  runResults: RunResultsSummary | null;

  setScreen: (screen: ScreenRoute) => void;
  refreshMeta: () => void;

  toggleMuted: () => void;
  toggleReducedMotion: () => void;
  toggleHaptics: () => void;
  toggleLargeHud: () => void;
  setDifficulty: (difficulty: DifficultyName) => void;
  setCity: (city: CityId) => boolean;
  setFestival: (festival: FestivalSetting) => void;

  buyShopItem: (id: string) => BuyResult;
  equipShopItem: (id: string) => boolean;

  startNewRun: (opts?: { daily?: boolean; tutorial?: boolean; seed?: number }) => void;
  pauseRun: () => void;
  resumeRun: () => void;
  updateHudFromState: (state: GameState) => void;
  finishRun: (stats: RunStats) => RunResultsSummary;
  exitRunToHome: (stats?: RunStats | null) => void;
  resetRunResults: () => void;
}

const initialSave = loadSave();

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'home',
  save: initialSave,
  loadout: loadout(initialSave),
  daily: dailyInfo(initialSave),
  festival: festivalFor(istDateKey(), initialSave.festival),
  hud: defaultHud(initialSave),
  runRequest: null,
  lastRunStats: null,
  runResults: null,

  setScreen: (screen) => set({ screen }),

  refreshMeta: () => {
    const { save } = get();
    set({
      loadout: loadout(save),
      daily: dailyInfo(save),
      festival: festivalFor(istDateKey(), save.festival),
    });
  },

  toggleMuted: () => {
    const nextSave = { ...get().save, muted: !get().save.muted };
    safePersist(nextSave);
    set({ save: nextSave });
  },

  toggleReducedMotion: () => {
    const nextSave = { ...get().save, reducedMotion: !get().save.reducedMotion };
    safePersist(nextSave);
    set({ save: nextSave });
  },

  toggleHaptics: () => {
    const nextSave = { ...get().save, haptics: !get().save.haptics };
    safePersist(nextSave);
    set({ save: nextSave });
  },

  toggleLargeHud: () => {
    const nextSave = { ...get().save, largeHud: !get().save.largeHud };
    safePersist(nextSave);
    set({ save: nextSave });
  },

  setDifficulty: (difficulty) => {
    const nextSave = { ...get().save, difficulty };
    safePersist(nextSave);
    set({ save: nextSave });
  },

  setCity: (city) => {
    const nextSave = { ...get().save };
    const ok = equipCity(nextSave, city);
    if (!ok) return false;
    safePersist(nextSave);
    set({ save: nextSave });
    return true;
  },

  setFestival: (festivalSetting) => {
    const nextSave = { ...get().save, festival: festivalSetting };
    safePersist(nextSave);
    set({
      save: nextSave,
      festival: festivalFor(istDateKey(), nextSave.festival),
    });
  },

  buyShopItem: (id) => {
    const nextSave = structuredClone(get().save);
    const res = buyItem(nextSave, id);
    if (res.ok) {
      safePersist(nextSave);
      set({
        save: nextSave,
        loadout: loadout(nextSave),
      });
    }
    return res;
  },

  equipShopItem: (id) => {
    const nextSave = structuredClone(get().save);
    const ok = equipItem(nextSave, id);
    if (ok) {
      safePersist(nextSave);
      set({
        save: nextSave,
        loadout: loadout(nextSave),
      });
    }
    return ok;
  },

  startNewRun: (opts = {}) => {
    const { save } = get();
    const dailyMode = !!opts.daily;
    const dInfo = dailyInfo(save);
    const seed = opts.seed ?? (dailyMode ? dInfo.seed : Date.now());
    set({
      screen: 'playing',
      runResults: null,
      hud: {
        ...defaultHud(save),
        daily: dailyMode,
        city: save.city,
        revivesLeft: get().loadout.perks.revives,
        blastCdMax: CONFIG.BLAST_CD * get().loadout.perks.blastCdMult,
        mode: 'playing',
      },
      runRequest: {
        daily: dailyMode,
        tutorial: opts.tutorial,
        seed,
        nonce: Date.now() + Math.random(),
      },
    });
  },

  pauseRun: () => {
    const { screen } = get();
    if (screen === 'playing') {
      set({ screen: 'paused' });
    }
  },

  resumeRun: () => {
    const { screen } = get();
    if (screen === 'paused') {
      set({ screen: 'playing' });
    }
  },

  updateHudFromState: (state) => {
    const p = state.player;
    set({
      hud: {
        banked: p.banked,
        lineCount: state.line.length,
        coins: p.coins,
        distance: Math.floor(Math.max(0, p.y) / 50),
        mood: p.mood,
        street: state.street,
        speed: p.speed,
        combo: p.combo,
        comboT: p.comboT,
        tier: comboTier(state),
        blastCd: p.blastCd,
        blastCdMax: p.blastCdMax,
        shieldT: p.shieldT,
        magnetT: p.magnetT,
        djT: p.djT,
        bankCoinMult: p.bankCoinMult,
        revivesLeft: state.revivesLeft,
        reviveT: state.reviveT,
        mode: state.mode,
        coach: state.coach,
        isGrace: !!(state.tutorial.active && state.time < CONFIG.TUTORIAL_GRACE_T),
        daily: !!state.daily,
        city: state.city,
        overReason: state.overReason,
      },
    });
  },

  finishRun: (stats) => {
    const nextSave = structuredClone(get().save);
    let dailyResult: DailyRecordResult | null = null;
    if (stats.daily) {
      dailyResult = recordDailyResult(
        nextSave,
        {
          banked: stats.banked,
          coins: stats.coins,
          distance: stats.distance,
          maxLine: stats.maxLine,
          onBeats: stats.onBeats,
          venues: stats.venues,
        },
        stats.dateKey || istDateKey(),
      );
      if (dailyResult.bonus > 0) {
        nextSave.coins = Math.min(1e9, nextSave.coins + dailyResult.bonus);
        nextSave.stats.totalCoinsEarned += dailyResult.bonus;
      }
    }
    const applied = applyRunToSave(nextSave, stats);
    nextSave.lastRun = {
      distance: stats.distance,
      banked: stats.banked,
      coins: stats.coins,
      maxLine: stats.maxLine,
      venues: stats.venues,
      daily: stats.daily,
      dateKey: stats.dateKey,
      city: stats.city,
      tier: stats.tier,
      character: stats.character,
    };
    safePersist(nextSave);

    const summary: RunResultsSummary = {
      stats,
      completedMissions: applied.completed,
      missionCoinsEarned: applied.coinsEarned,
      unlockedAchievements: applied.achievements,
      dailyResult,
    };

    set({
      screen: 'results',
      save: nextSave,
      loadout: loadout(nextSave),
      daily: dailyInfo(nextSave),
      festival: festivalFor(istDateKey(), nextSave.festival),
      lastRunStats: stats,
      runResults: summary,
    });
    return summary;
  },

  exitRunToHome: (stats) => {
    const nextSave = structuredClone(get().save);
    if (stats) {
      nextSave.lastRun = {
        distance: stats.distance,
        banked: stats.banked,
        coins: stats.coins,
        maxLine: stats.maxLine,
        venues: stats.venues,
        daily: stats.daily,
        dateKey: stats.dateKey,
        city: stats.city,
        tier: stats.tier,
        character: stats.character,
      };
      if (stats.tutorialDone) nextSave.tutorialDone = true;
      safePersist(nextSave);
    }
    set({
      screen: 'home',
      save: nextSave,
      loadout: loadout(nextSave),
      daily: dailyInfo(nextSave),
      lastRunStats: stats || get().lastRunStats,
      runResults: null,
    });
  },

  resetRunResults: () => set({ runResults: null }),
}));
