import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  achievementProgress,
  CONFIG,
  createGame,
  dailyInfo,
  drawShareCard,
  istDateKey,
  loadSave,
  revive,
  runStats,
  shareCardData,
  shareText,
  SHOP_ITEMS,
  startRun,
} from '../../engine';
import type { RunStats } from '../../engine';
import { useGameStore } from '../gameStore';

function resetStore(): void {
  const freshSave = loadSave(null);
  useGameStore.setState({
    screen: 'home',
    save: freshSave,
    loadout: useGameStore.getState().loadout,
    daily: dailyInfo(freshSave),
    runRequest: null,
    lastRunStats: null,
    runResults: null,
  });
  useGameStore.getState().refreshMeta();
}

describe('gameStore & integration flows', () => {
  beforeEach(() => {
    resetStore();
  });

  it('toggles accessibility and audio settings', () => {
    const store = useGameStore.getState();
    expect(store.save.muted).toBe(false);
    expect(store.save.reducedMotion).toBe(false);
    expect(store.save.largeHud).toBe(false);
    expect(store.save.haptics).toBe(true);

    store.toggleMuted();
    store.toggleReducedMotion();
    store.toggleLargeHud();
    store.toggleHaptics();

    const next = useGameStore.getState().save;
    expect(next.muted).toBe(true);
    expect(next.reducedMotion).toBe(true);
    expect(next.largeHud).toBe(true);
    expect(next.haptics).toBe(false);
  });

  it('updates difficulty, festival, and enforces city unlock rules', () => {
    const store = useGameStore.getState();
    store.setDifficulty('dhamaka');
    expect(useGameStore.getState().save.difficulty).toBe('dhamaka');

    store.setFestival('diwali');
    expect(useGameStore.getState().festival?.id).toBe('diwali');

    // Jaipur requires banked dancers; should fail on fresh save
    expect(store.setCity('jaipur')).toBe(false);
    expect(useGameStore.getState().save.city).toBe('mumbai');

    // Grant enough banked dancers to unlock Delhi (25)
    const boosted = structuredClone(useGameStore.getState().save);
    boosted.stats.totalBanked = 300;
    useGameStore.setState({ save: boosted });
    expect(useGameStore.getState().setCity('delhi')).toBe(true);
    expect(useGameStore.getState().save.city).toBe('delhi');
  });

  it('handles ShopModal buy, equip, and upgrade perks', () => {
    const item = SHOP_ITEMS.find((it) => it.cat === 'character' && it.price > 0)!;
    expect(item).toBeDefined();

    // Insufficient coins fails
    const failRes = useGameStore.getState().buyShopItem(item.id);
    expect(failRes.ok).toBe(false);

    // Grant coins, buy, and equip
    const rich = structuredClone(useGameStore.getState().save);
    rich.coins = 5000;
    useGameStore.setState({ save: rich });

    const okRes = useGameStore.getState().buyShopItem(item.id);
    expect(okRes.ok).toBe(true);
    expect(useGameStore.getState().save.shop.owned).toContain(item.id);

    const equipped = useGameStore.getState().equipShopItem(item.id);
    expect(equipped).toBe(true);
    expect(useGameStore.getState().save.shop.equipped.character).toBe(item.id);
    expect(useGameStore.getState().loadout.character).toBe(item.id);
  });

  it('manages run lifecycle, pause/resume, HUD sync, and revive state', () => {
    const store = useGameStore.getState();
    store.startNewRun({ daily: false, tutorial: true, seed: 42 });

    let s = useGameStore.getState();
    expect(s.screen).toBe('playing');
    expect(s.runRequest?.seed).toBe(42);
    expect(s.runRequest?.tutorial).toBe(true);
    expect(s.hud.mode).toBe('playing');

    // Pause and resume
    s.pauseRun();
    expect(useGameStore.getState().screen).toBe('paused');
    useGameStore.getState().resumeRun();
    expect(useGameStore.getState().screen).toBe('playing');

    // Sync HUD from engine GameState including revive transition
    const engineState = createGame({
      save: s.save,
      loadout: s.loadout,
      city: s.save.city,
      seed: 42,
    });
    startRun(engineState, s.save, {
      loadout: s.loadout,
      city: s.save.city,
      seed: 42,
    });
    engineState.player.banked = 18;
    engineState.player.coins = 25;
    engineState.mode = 'revive';
    engineState.reviveT = 4.2;

    useGameStore.getState().updateHudFromState(engineState);
    s = useGameStore.getState();
    expect(s.hud.banked).toBe(18);
    expect(s.hud.coins).toBe(25);
    expect(s.hud.mode).toBe('revive');
    expect(s.hud.reviveT).toBeCloseTo(4.2, 2);

    // Revive restores playing mode
    expect(revive(engineState)).toBe(true);
    useGameStore.getState().updateHudFromState(engineState);
    expect(useGameStore.getState().hud.mode).toBe('playing');
    expect(useGameStore.getState().hud.revivesLeft).toBe(0);
  });

  it('finishes daily run, awards daily bonus, updates trophies & share card', () => {
    const store = useGameStore.getState();
    store.startNewRun({ daily: true, seed: 12345 });

    const engineState = createGame({
      save: store.save,
      loadout: store.loadout,
      city: store.save.city,
      daily: true,
      seed: 12345,
    });
    startRun(engineState, store.save, {
      daily: true,
      dateKey: istDateKey(),
      loadout: store.loadout,
      city: store.save.city,
      seed: 12345,
    });
    engineState.player.banked = 60;
    engineState.player.coins = 120;
    engineState.player.y = 50 * 450; // 450m
    engineState.stats.maxLine = 14;
    engineState.player.venues = 3;
    engineState.stats.onBeats = 6;

    const stats: RunStats = runStats(engineState);
    const summary = useGameStore.getState().finishRun(stats);

    const after = useGameStore.getState();
    expect(after.screen).toBe('results');
    expect(after.runResults).toBeTruthy();
    expect(summary.dailyResult).toBeTruthy();
    expect(summary.dailyResult?.streak).toBe(1);
    expect(after.save.best.banked).toBe(60);
    expect(after.save.history.length).toBe(1);
    expect(after.daily.dateKey).toBe(istDateKey());

    // TrophiesModal data
    const trophies = achievementProgress(after.save);
    expect(trophies.length).toBe(12);
    expect(trophies.some((t) => t.unlocked)).toBe(true);

    // ShareCardModal data & canvas rendering
    const card = shareCardData(summary.stats as unknown as Record<string, unknown>, after.save);
    expect(card.banked).toBe(60);
    expect(card.daily).toBe(true);
    expect(shareText(card)).toContain('60');

    const ctxStub = {
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      quadraticCurveTo: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      roundRect: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      measureText: vi.fn(() => ({ width: 40 })),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left' as CanvasTextAlign,
      textBaseline: 'alphabetic' as CanvasTextBaseline,
      globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D;

    expect(() => drawShareCard(ctxStub, CONFIG.W * 2, 1350, card)).not.toThrow();
    expect(ctxStub.fillText).toHaveBeenCalled();

    // Exit to home
    after.exitRunToHome(stats);
    expect(useGameStore.getState().screen).toBe('home');
    expect(useGameStore.getState().runResults).toBeNull();
  });
});
