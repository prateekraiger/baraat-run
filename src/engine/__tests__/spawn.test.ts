import { describe, expect, it } from 'vitest';
import { CITIES } from '../config';
import { createGame } from '../logic';
import { createRng } from '../rng';
import {
  makeChunk,
  spawnAhead,
  spawnDifficulty,
  tutorialCoach,
  tutorialEntities,
  validateChunk,
} from '../spawn';
import type { Entity } from '../types';

describe('spawn', () => {
  it('tutorialEntities are sorted by y and include a venue gate', () => {
    const ents = tutorialEntities();
    expect(ents.length).toBeGreaterThan(15);
    for (let i = 1; i < ents.length; i++) {
      expect(ents[i].y).toBeGreaterThanOrEqual(ents[i - 1].y);
    }
    expect(ents.some((e) => e.type === 'venue')).toBe(true);
    expect(ents.some((e) => e.type === 'gate')).toBe(true);
  });

  it('tutorialCoach progresses with player.y and clears past tutorial zone', () => {
    const state = createGame({ tutorial: true });
    state.player.y = 100;
    expect(tutorialCoach(state)).toBe('Drag to steer!');
    state.player.y = 8750 + 2000;
    expect(tutorialCoach(state)).toContain('dhol blast');
    state.player.y = 8750 + 7000;
    expect(tutorialCoach(state)).toBeNull();
  });

  it('validateChunk rejects blocked walls and non-finite inputs', () => {
    expect(validateChunk(null as unknown as Entity[], 0, 1200)).toBe(false);
    expect(validateChunk([], NaN, 1200)).toBe(false);

    const wall: Entity[] = [70, 130, 190, 250, 310, 370, 430, 470].map((x, idx) => ({
      id: idx + 1,
      type: 'obstacle',
      kind: 'barricade',
      x,
      y: 500,
      r: 38,
      w: 100,
      h: 32,
      taken: false,
      phase: 0,
      color: '#E4572E',
    }));
    expect(validateChunk(wall, 0, 1200)).toBe(false);
  });

  it('fuzzes makeChunk across difficulties, cities, and 300 chunks — 100% solver-valid', () => {
    const profiles = ['chill', 'baraat', 'dhamaka'] as const;
    for (const profile of profiles) {
      for (const city of CITIES) {
        const rng = createRng(`fuzz-${profile}-${city.id}`);
        for (let i = 0; i < 20; i++) {
          const y0 = i * 1200;
          const chunk = makeChunk(rng, i, y0, {
            difficulty: spawnDifficulty(y0),
            street: 1 + Math.floor(i / 4),
            profile,
            city: city.id,
          });
          expect(validateChunk(chunk.entities, y0, chunk.height)).toBe(true);
        }
      }
    }
  });

  it('spawnAhead fills ahead of player and prunes behind tail', () => {
    const state = createGame({ seed: 42, tutorial: false });
    state.player.y = 5000;
    state.spawnY = 4800;
    state.entities.push({
      id: 999,
      type: 'dancer',
      kind: 'normal',
      x: 270,
      y: 100,
      r: 22,
      w: 44,
      h: 44,
      taken: false,
      phase: 0,
      color: '#FFB627',
    });
    spawnAhead(state);
    expect(state.spawnY).toBeGreaterThanOrEqual(state.player.y + 1500);
    expect(state.entities.some((e) => e.id === 999)).toBe(false);
  });
});
