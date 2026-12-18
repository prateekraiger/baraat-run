import { describe, expect, it } from 'vitest';
import { circleHit, entityHitbox, sampleTrail, segmentCircleHit } from '../collide';
import type { Entity } from '../types';

describe('collide', () => {
  it('circleHit detects overlapping and separated circles', () => {
    expect(circleHit(0, 0, 10, 15, 0, 6)).toBe(true);
    expect(circleHit(0, 0, 10, 20, 0, 10)).toBe(true);
    expect(circleHit(0, 0, 10, 21, 0, 10)).toBe(false);
  });

  it('segmentCircleHit detects swept segment intersections', () => {
    expect(segmentCircleHit(0, 0, 100, 0, 50, 5, 10)).toBe(true);
    expect(segmentCircleHit(0, 0, 100, 0, 50, 15, 10)).toBe(false);
    expect(segmentCircleHit(0, 0, 0, 0, 3, 4, 5)).toBe(true);
  });

  it('entityHitbox applies forgiving shrink for puddles/scooters and honest cow', () => {
    const base: Entity = {
      id: 1,
      type: 'obstacle',
      kind: 'puddle',
      x: 200,
      y: 300,
      r: 44,
      w: 120,
      h: 56,
      taken: false,
      phase: 0,
      color: null,
    };
    expect(entityHitbox(base).r).toBeCloseTo(44 * 0.62);

    const cow: Entity = { ...base, kind: 'cow', r: 48, w: 112 };
    expect(entityHitbox(cow).r).toBeCloseTo(Math.max(48 * 1.15, 112 * 0.46));

    const kid: Entity = { ...base, type: 'dancer', kind: 'kid', r: 16, scale: 0.72 };
    expect(entityHitbox(kid).r).toBeCloseTo(16 * 0.85 * 0.72);
  });

  it('sampleTrail interpolates along recorded cumulative distance', () => {
    const trail = [
      { x: 100, y: 0, d: 0 },
      { x: 100, y: 100, d: 100 },
      { x: 200, y: 100, d: 200 },
    ];
    expect(sampleTrail(trail, 0)).toEqual({ x: 200, y: 100 });
    expect(sampleTrail(trail, 50)).toEqual({ x: 150, y: 100 });
    expect(sampleTrail(trail, 150)).toEqual({ x: 100, y: 50 });
    expect(sampleTrail(trail, 500)).toEqual({ x: 100, y: 0 });
  });
});
