import { describe, expect, it } from 'vitest';
import {
  dailyInfo,
  dailyMission,
  dailySeed,
  festivalFor,
  istDateKey,
  recordDailyResult,
  shareCardData,
  shareText,
} from '../meta';
import { defaultSave } from '../save';

describe('meta', () => {
  it('istDateKey converts UTC timestamps to IST calendar dates', () => {
    // 2026-12-17T19:00:00Z is 2026-12-18 00:30 IST
    const d = new Date('2026-12-17T19:00:00Z');
    expect(istDateKey(d)).toBe('2026-12-18');
  });

  it('dailySeed and dailyMission are deterministic per dateKey', () => {
    expect(dailySeed('2026-12-18')).toBe(dailySeed('2026-12-18'));
    expect(dailySeed('2026-12-18')).not.toBe(dailySeed('2026-12-19'));
    const m = dailyMission('2026-12-18');
    expect(m.bonus).toBe(100);
    expect(m.target).toBeGreaterThan(0);
  });

  it('recordDailyResult tracks streaks, ISO-week freeze, and once-per-day mission bonus', () => {
    const save = defaultSave();
    const m = dailyMission('2026-12-01');
    const r1 = recordDailyResult(
      save,
      { banked: 100, coins: 300, distance: 1200, maxLine: 30, onBeats: 10, venues: 5 },
      '2026-12-01',
    );
    expect(r1.streak).toBe(1);
    expect(r1.isBest).toBe(true);
    expect(r1.bonus).toBe(m.bonus);

    // Same-day replay: no extra streak or mission bonus
    const rReplay = recordDailyResult(
      save,
      { banked: 100, coins: 300, distance: 1200, maxLine: 30, onBeats: 10, venues: 5 },
      '2026-12-01',
    );
    expect(rReplay.streak).toBe(1);
    expect(rReplay.bonus).toBe(0);

    // Miss 2026-12-02, return 2026-12-03 -> freeze covers 1 missed day
    const rFreeze = recordDailyResult(
      save,
      { banked: 20, coins: 50, distance: 200 },
      '2026-12-03',
    );
    expect(rFreeze.freezeUsed).toBe(true);
    expect(rFreeze.streak).toBe(2);

    const info = dailyInfo(save, new Date('2026-12-03T10:00:00Z'));
    expect(info.playedToday).toBe(true);
    expect(info.freezeAvailable).toBe(false);
  });

  it('festivalFor resolves Diwali, Holi, Monsoon, and overrides', () => {
    expect(festivalFor('2026-11-08')?.id).toBe('diwali');
    expect(festivalFor('2026-03-04')?.id).toBe('holi');
    expect(festivalFor('2026-07-15')?.id).toBe('monsoon');
    expect(festivalFor('2026-11-08', 'off')).toBeNull();
    expect(festivalFor('2026-01-10', 'diwali')?.id).toBe('diwali');
  });

  it('shareCardData and shareText format run summaries', () => {
    const save = defaultSave();
    const data = shareCardData(
      { banked: 55, coins: 220, distance: 1250, maxLine: 24, daily: true },
      save,
      { dateKey: '2026-12-18' },
    );
    expect(data.headline).toBe('Full baraat energy!');
    expect(data.tier).toBe('Full Baraat');
    const txt = shareText(data);
    expect(txt).toContain('55 dancers');
    expect(txt).toContain('Daily Baraat, 2026-12-18');
  });
});
