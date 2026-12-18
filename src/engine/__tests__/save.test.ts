import { describe, expect, it } from 'vitest';
import {
  activeMissions,
  applyRunToSave,
  buyItem,
  checkAchievements,
  cityById,
  cityUnlocked,
  defaultSave,
  equipCity,
  equipItem,
  loadout,
  loadSave,
  persistSave,
  SAVE_KEY,
  upgradePrice,
} from '../save';
import type { StorageLike } from '../types';

function makeMemoryStorage(): StorageLike {
  const map: Record<string, string> = {};
  return {
    getItem: (k: string) => (k in map ? map[k] : null),
    setItem: (k: string, v: string) => {
      map[k] = v;
    },
  };
}

describe('save', () => {
  it('migrates legacy v1/v2 saves without losing coins/best and heals corrupt fields', () => {
    const store = makeMemoryStorage();
    store.setItem!(
      SAVE_KEY,
      JSON.stringify({
        coins: 420.7,
        best: { distance: 1200, banked: 120, line: 22 },
        city: 'bengaluru', // locked since totalBanked 120 < 900 -> mumbai
      }),
    );
    const save = loadSave(store);
    expect(save.coins).toBe(420);
    expect(save.best.banked).toBe(120);
    expect(save.stats.totalBanked).toBe(120); // migration credit
    expect(save.city).toBe('mumbai');
    expect(cityUnlocked(save, 'delhi')).toBe(true); // 120 >= 100
    expect(equipCity(save, 'delhi')).toBe(true);
    expect(save.city).toBe('delhi');

    expect(loadSave('{not-json').coins).toBe(0);
    expect(loadSave(JSON.stringify({ v: 999, coins: 500 })).coins).toBe(0);
  });

  it('persists and reloads round-trip cleanly', () => {
    const store = makeMemoryStorage();
    const save = defaultSave();
    save.coins = 800;
    expect(persistSave(store, save)).toBe(true);
    const loaded = loadSave(store);
    expect(loaded.coins).toBe(800);
    expect(loaded.shop.equipped.character).toBe('classic');
  });

  it('shop buyItem, equipItem, upgradePrice, and loadout work with exact bounds', () => {
    const save = defaultSave();
    save.coins = 1000;

    // Cannot buy with insufficient coins
    expect(buyItem(save, 'bhangra').reason).toBe('insufficient-coins');

    // Buy DJ Bhai (350)
    const buyDj = buyItem(save, 'dj');
    expect(buyDj.ok).toBe(true);
    expect(save.coins).toBe(650);
    expect(equipItem(save, 'dj')).toBe(true);

    // Upgrade Garland Magnet+ (150)
    expect(upgradePrice(save, 'upMagnet')).toBe(150);
    const up = buyItem(save, 'upMagnet');
    expect(up.ok).toBe(true);
    expect(up.level).toBe(1);
    expect(upgradePrice(save, 'upMagnet')).toBe(270);

    const lo = loadout(save);
    expect(lo.character).toBe('dj');
    expect(lo.perks.joinR).toBe(46 + 12 + 4);
    expect(lo.perks.magnetR).toBe(138 + 18 + 16);
  });

  it('applyRunToSave progresses only active 3 missions, updates top-5 history, and unlocks achievements once', () => {
    const save = defaultSave();
    expect(activeMissions(save).length).toBe(3);

    const res = applyRunToSave(save, {
      distance: 900,
      banked: 30,
      coins: 120,
      maxLine: 18,
      venues: 2,
      joined: 35,
      blasts: 4,
      onBeats: 2,
      gates: 1,
      tier: 'Full Baraat',
      tierLevel: 2,
      city: 'mumbai',
      playtime: 95.4,
      tutorialDone: true,
    });

    expect(res.completed.length).toBe(3);
    expect(res.coinsEarned).toBe(90); // 3 * 30
    expect(res.achievements.some((a) => a.id === 'first-bank')).toBe(true);
    expect(res.achievements.some((a) => a.id === 'bank-25-run')).toBe(true);
    expect(save.history.length).toBe(1);
    expect(cityById('mumbai')?.name).toBe('Mumbai');

    // Second checkAchievements does not double-credit
    expect(checkAchievements(save).length).toBe(0);
  });
});
