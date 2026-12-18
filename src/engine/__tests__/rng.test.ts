import { describe, expect, it } from 'vitest';
import { createRng } from '../rng';

describe('rng', () => {
  it('produces identical sequences for identical numeric seeds', () => {
    const a = createRng(12345);
    const b = createRng(12345);
    for (let i = 0; i < 50; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('produces identical sequences for identical string seeds (daily dates)', () => {
    const a = createRng('2026-12-17');
    const b = createRng('2026-12-17');
    const c = createRng('2026-12-18');
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    const seqC = Array.from({ length: 20 }, () => c.next());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });

  it('keeps next/range/int/pick/chance within contract bounds', () => {
    const rng = createRng(99);
    for (let i = 0; i < 200; i++) {
      const n = rng.next();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);

      const r = rng.range(10, 20);
      expect(r).toBeGreaterThanOrEqual(10);
      expect(r).toBeLessThan(20);

      const k = rng.int(3, 7);
      expect(Number.isInteger(k)).toBe(true);
      expect(k).toBeGreaterThanOrEqual(3);
      expect(k).toBeLessThanOrEqual(7);
    }
    expect(rng.pick([])).toBeUndefined();
    expect(['a', 'b', 'c']).toContain(rng.pick(['a', 'b', 'c']));
    expect(typeof rng.chance(0.5)).toBe('boolean');
  });
});
