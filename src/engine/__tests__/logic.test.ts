import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import {
  cameraLookahead,
  comboTier,
  declineRevive,
  dholBlast,
  difficultyAt,
  exitToMenu,
  lineMultiplier,
  pauseGame,
  resumeGame,
  revive,
  runStats,
  startRun,
  stepGame,
} from '../logic';
import { defaultSave } from '../save';
import type { Entity } from '../types';

function makeEntity(overrides: Partial<Entity>): Entity {
  return {
    id: 1,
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
    ...overrides,
  };
}

describe('logic', () => {
  it('tutorial grace floors mood at 50 and holds speed at SPEED0', () => {
    const state = startRun(null, defaultSave(), { tutorial: true, seed: 101 });
    state.player.mood = 20;
    stepGame(state, 0.5, {});
    expect(state.player.mood).toBe(50);
    expect(difficultyAt(state).grace).toBe(true);
    expect(difficultyAt(state).speed).toBe(CONFIG.SPEED0);
  });

  it('steering moves player within street bounds and records trail', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 7 });
    const startY = state.player.y;
    stepGame(state, 0.5, { steer: 1 });
    expect(state.player.x).toBeGreaterThan(CONFIG.PLAYER_START_X);
    expect(state.player.x).toBeLessThanOrEqual(CONFIG.PLAYER_X_MAX);
    expect(state.player.y).toBeGreaterThan(startY);
    expect(state.trail.length).toBeGreaterThan(10);
  });

  it('dholBlast pulls dancers, clears soft hazards, stuns hard hazards, and rewards on-beat', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 7 });
    state.entities = [
      makeEntity({ id: 1, type: 'dancer', kind: 'vip', x: 350, y: 50 }),
      makeEntity({ id: 2, type: 'obstacle', kind: 'puddle', x: 200, y: 40 }),
      makeEntity({ id: 3, type: 'obstacle', kind: 'barricade', x: 320, y: 80 }),
    ];
    const ok = dholBlast(state, 0.05); // on-beat
    expect(ok).toBe(true);
    expect(state.line.length).toBe(1);
    expect(state.line[0].kind).toBe('vip');
    expect(state.entities[1].taken).toBe(true); // puddle cleared
    expect(state.entities[2].stunT).toBe(CONFIG.STUN_T); // barricade stunned
    expect(state.player.blastCd).toBeCloseTo(CONFIG.BLAST_CD * CONFIG.BLAST_ONBEAT_CD_MULT);
    expect(state.player.coins).toBeGreaterThanOrEqual(CONFIG.ONBEAT_COINS);
    expect(state.stats.onBeats).toBe(1);
    expect(dholBlast(state, 0.05)).toBe(false); // cooldown active
  });

  it('banking at venue applies soft cap, mult cap, refills mood, and spawns bank ghosts', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 11 });
    for (let i = 0; i < 10; i++) {
      state.line.push({
        color: '#FFB627',
        phase: 0,
        x: 270,
        y: -i * 34,
        kind: 'normal',
        value: 1,
        scale: 1,
        joinedAt: 0,
        fromX: 270,
        fromY: 0,
      });
    }
    expect(lineMultiplier(state)).toBe(3);
    state.player.mood = 30;
    state.entities = [
      makeEntity({ id: 99, type: 'venue', kind: 'venue', x: 270, y: 50 }),
    ];
    stepGame(state, 0.25, {});
    expect(state.player.banked).toBe(10);
    expect(state.player.venues).toBe(1);
    expect(state.street).toBe(2);
    expect(state.player.mood).toBeGreaterThan(99);
    expect(state.line.length).toBe(0);
    expect(state.ghosts.length).toBe(10);
    expect(state.player.coins).toBe(Math.round(10 * 3 * comboTier({ line: Array(10).fill({}), player: { combo: 0 } } as never).mult));
  });

  it('choice gate applies only the chosen side and consumes the pair', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 5 });
    state.player.x = 160;
    state.entities = [
      makeEntity({ id: 10, type: 'gate', kind: 'dancers', x: 160, y: 20, pairId: 'g1', side: -1 }),
      makeEntity({ id: 11, type: 'gate', kind: 'coins', x: 380, y: 20, pairId: 'g1', side: 1 }),
    ];
    stepGame(state, 0.2, { targetX: 160 });
    expect(state.line.length).toBe(CONFIG.GATE_DANCERS);
    expect(state.entities[0].taken).toBe(true);
    expect(state.entities[1].taken).toBe(true);
    expect(state.stats.choiceGates).toBe(1);
  });

  it('shield absorbs hit without shedding; empty-line hit triggers revive then game over', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 9 });
    state.player.shieldT = 10;
    state.entities = [
      makeEntity({ id: 20, type: 'obstacle', kind: 'barricade', x: 270, y: 10 }),
    ];
    stepGame(state, 0.1, {});
    expect(state.player.shieldT).toBe(0);
    expect(state.stats.shieldSaves).toBe(1);
    expect(state.mode).toBe('playing');

    // Now hit with empty line & no invuln
    state.player.invuln = 0;
    state.entities = [
      makeEntity({ id: 21, type: 'obstacle', kind: 'barricade', x: state.player.x, y: state.player.y + 5 }),
    ];
    stepGame(state, 0.1, {});
    expect(state.mode).toBe('revive');
    expect(revive(state)).toBe(true);
    expect(state.mode).toBe('playing');
    expect(state.line.length).toBe(5);

    // Hit again after shedding all 5 -> no revives left -> revive? no, line=5 sheds first; empty line ends
    state.line = [];
    state.player.invuln = 0;
    state.entities = [
      makeEntity({ id: 22, type: 'obstacle', kind: 'barricade', x: state.player.x, y: state.player.y + 5 }),
    ];
    stepGame(state, 0.1, {});
    expect(state.mode).toBe('over');
    expect(declineRevive(state)).toBe(false);
  });

  it('pause, resume, exitToMenu, and cameraLookahead behave per contract', () => {
    const state = startRun(null, defaultSave(), { tutorial: false, seed: 3 });
    expect(pauseGame(state)).toBe(true);
    expect(state.mode).toBe('paused');
    const frozenY = state.player.y;
    stepGame(state, 1, {});
    expect(state.player.y).toBe(frozenY);
    expect(resumeGame(state)).toBe(true);
    expect(state.mode).toBe('playing');

    state.player.speed = CONFIG.SPEED_MAX;
    state._vx = 400;
    const cam = cameraLookahead(state);
    expect(cam.y).toBe(45);
    expect(cam.x).toBe(-18);

    const summary = exitToMenu(state);
    expect(summary).not.toBeNull();
    expect(state.mode).toBe('ready');
    expect(runStats(state).street).toBe(1);
  });
});
