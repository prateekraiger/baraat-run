import { Application, Container, Graphics } from 'pixi.js';
import { audio } from '../audio/audio';
import { CONFIG } from '../engine/config';
import {
  cameraLookahead,
  createGame,
  declineRevive,
  dholBlast,
  pauseGame,
  resumeGame,
  revive,
  runStats,
  startRun,
  stepGame,
  worldToScreen,
} from '../engine/logic';
import type { FestivalId, GameMode, GameState, StepInput } from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { ParticleSystem } from './ParticleSystem';
import {
  createGateView,
  createVenueView,
  drawDancer,
  drawHero,
  drawObstacle,
  drawPickup,
  drawStreetBackdrop,
  PAL,
  resolveDancerColor,
  resolveStreetTheme,
  updateGateView,
  updateVenueView,
  type GateView,
  type VenueView,
} from './SpriteFactory';

const LOGICAL_W = CONFIG.W; // 540
const LOGICAL_H = CONFIG.H; // 960
const HUD_SYNC_INTERVAL_MS = 50; // ~20Hz

function festivalIdOf(state: GameState): FestivalId | null {
  if (!state.festival) return null;
  if (typeof state.festival === 'string') return state.festival;
  return state.festival.id ?? null;
}

export class BaraatRenderer {
  private readonly host: HTMLElement;
  private readonly app = new Application();
  private readonly worldLayer = new Container();
  private readonly streetGfx = new Graphics();
  private readonly entityLayer = new Container();
  private readonly trailGfx = new Graphics();
  private readonly lineGfx = new Graphics();
  private readonly heroGfx = new Graphics();
  private readonly particles: ParticleSystem;

  private readonly entityGfxMap = new Map<number, Graphics>();
  private readonly gateViewMap = new Map<number, GateView>();
  private readonly venueViewMap = new Map<number, VenueView>();

  private state: GameState;
  private destroyed = false;
  private initialized = false;
  private lastRunNonce = 0;
  private reportedOverForRun = false;
  private lastHudSyncMs = 0;
  private lastMode: GameMode = 'ready';

  // Timing & feel
  private animTime = 0;
  private idleScrollY = 0;
  private hitStopT = 0;
  private trauma = 0;
  private beatClock = 0;
  private lastBeatPhase = 0.5;
  private festivalFxT = 0;

  // Input state
  private keys = new Set<string>();
  private pointerDown = false;
  private pointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerMoved = false;
  private dragTargetX: number | null = null;
  private pendingBlast = false;

  // Unsubscribe & listeners
  private unsubStore: (() => void) | null = null;

  constructor(host: HTMLElement) {
    this.host = host;
    const store = useGameStore.getState();
    this.particles = new ParticleSystem(store.save.reducedMotion);
    this.state = createGame({
      save: store.save,
      loadout: store.loadout,
      city: store.save.city,
    });
    audio.setMuted(store.save.muted);
  }

  async init(): Promise<void> {
    if (this.destroyed || this.initialized) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    await this.app.init({
      width: LOGICAL_W,
      height: LOGICAL_H,
      resolution: dpr,
      autoDensity: true,
      backgroundColor: PAL.indigo,
      antialias: true,
      powerPreference: 'high-performance',
    });

    if (this.destroyed) {
      this.app.destroy(true, { children: true });
      return;
    }

    const canvas = this.app.canvas;
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    this.host.appendChild(canvas);
    this.resize();

    this.worldLayer.addChild(
      this.streetGfx,
      this.trailGfx,
      this.entityLayer,
      this.lineGfx,
      this.heroGfx,
      this.particles.container,
    );
    this.app.stage.addChild(this.worldLayer);

    this.bindEvents();
    this.initialized = true;

    this.app.ticker.add((ticker) => {
      const dt = Math.min(ticker.deltaMS / 1000, 0.05);
      this.tick(dt);
    });
  }

  resize(): void {
    if (!this.initialized && !this.app.canvas) return;
    const w = this.host.clientWidth || LOGICAL_W;
    const h = this.host.clientHeight || LOGICAL_H;
    const scale = Math.min(w / LOGICAL_W, h / LOGICAL_H);
    const cssW = Math.max(1, Math.floor(LOGICAL_W * scale));
    const cssH = Math.max(1, Math.floor(LOGICAL_H * scale));
    const canvas = this.app.canvas;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
  }

  triggerBlast(): boolean {
    audio.ensure();
    const ok = dholBlast(this.state, audio.beatPhase());
    if (ok) {
      this.processEvents();
      this.syncHudImmediate();
    }
    return ok;
  }

  useRevive(): boolean {
    audio.ensure();
    const ok = revive(this.state);
    if (ok) {
      this.reportedOverForRun = false;
      this.processEvents();
      this.syncHudImmediate();
    }
    return ok;
  }

  skipRevive(): boolean {
    const ok = declineRevive(this.state);
    if (ok) {
      this.processEvents();
      this.syncHudImmediate();
      this.checkRunOver();
    }
    return ok;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.unbindEvents();
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    if (this.initialized) {
      this.app.destroy(true, { children: true });
      this.initialized = false;
    }
  }

  // ---- Event Binding ----
  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.add(code);

    if (code === 'Space') {
      const store = useGameStore.getState();
      if (store.screen === 'playing' && this.state.mode === 'playing') {
        e.preventDefault();
        this.pendingBlast = true;
      }
    } else if (code === 'KeyP' || code === 'Escape') {
      const store = useGameStore.getState();
      if (store.screen === 'playing') {
        store.pauseRun();
      } else if (store.screen === 'paused') {
        store.resumeRun();
      }
    } else if (code === 'KeyM') {
      useGameStore.getState().toggleMuted();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    audio.ensure();
    if (this.pointerDown) return;
    this.pointerDown = true;
    this.pointerId = e.pointerId;
    this.pointerMoved = false;
    const pt = this.clientToLogical(e.clientX, e.clientY);
    this.pointerStartX = pt.x;
    this.pointerStartY = pt.y;
    if (this.state.mode === 'playing') {
      this.dragTargetX = pt.x;
    }
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerDown || e.pointerId !== this.pointerId) return;
    const pt = this.clientToLogical(e.clientX, e.clientY);
    if (Math.hypot(pt.x - this.pointerStartX, pt.y - this.pointerStartY) > 12) {
      this.pointerMoved = true;
    }
    if (this.state.mode === 'playing') {
      this.dragTargetX = pt.x;
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDown || e.pointerId !== this.pointerId) return;
    this.pointerDown = false;
    this.pointerId = null;
    this.dragTargetX = null;
    if (!this.pointerMoved && this.state.mode === 'playing') {
      this.pendingBlast = true;
    }
  };

  private readonly onCustomBlast = (): void => {
    this.triggerBlast();
  };

  private readonly onCustomRevive = (): void => {
    this.useRevive();
  };

  private readonly onCustomDeclineRevive = (): void => {
    this.skipRevive();
  };

  private bindEvents(): void {
    const canvas = this.app.canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('baraat:blast', this.onCustomBlast);
    window.addEventListener('baraat:revive', this.onCustomRevive);
    window.addEventListener('baraat:decline-revive', this.onCustomDeclineRevive);

    this.unsubStore = useGameStore.subscribe((next) => {
      audio.setMuted(next.save.muted);
      this.particles.reducedMotion = next.save.reducedMotion;

      if (next.runRequest && next.runRequest.nonce !== this.lastRunNonce) {
        this.lastRunNonce = next.runRequest.nonce;
        this.startNewGameRun(next.runRequest.daily, next.runRequest.tutorial, next.runRequest.seed);
      }

      if (next.screen === 'paused' && this.state.mode === 'playing') {
        pauseGame(this.state);
        this.syncHudImmediate();
      } else if (next.screen === 'playing' && this.state.mode === 'paused') {
        resumeGame(this.state);
        this.syncHudImmediate();
      } else if (next.screen === 'home' && this.state.mode !== 'ready') {
        this.clearEntityViews();
        this.particles.clear();
        this.state = createGame({
          save: next.save,
          loadout: next.loadout,
          city: next.save.city,
        });
        this.lastMode = 'ready';
      }
    });
  }

  private unbindEvents(): void {
    const canvas = this.app.canvas;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.onPointerDown);
    }
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('baraat:blast', this.onCustomBlast);
    window.removeEventListener('baraat:revive', this.onCustomRevive);
    window.removeEventListener('baraat:decline-revive', this.onCustomDeclineRevive);
  }

  private clientToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: LOGICAL_W / 2, y: LOGICAL_H / 2 };
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  }

  private startNewGameRun(daily: boolean, tutorial?: boolean, seed?: number): void {
    const store = useGameStore.getState();
    this.clearEntityViews();
    this.particles.clear();
    this.hitStopT = 0;
    this.trauma = 0;
    this.reportedOverForRun = false;
    this.dragTargetX = null;
    this.pendingBlast = false;

    this.state = createGame({
      save: store.save,
      loadout: store.loadout,
      city: store.save.city,
      daily,
      tutorial,
      seed,
    });
    startRun(this.state, store.save, {
      daily,
      tutorial,
      seed,
      loadout: store.loadout,
      city: store.save.city,
      difficulty: store.save.difficulty,
    });
    this.lastMode = this.state.mode;
    this.syncHudImmediate();
  }

  // ---- Main 60fps Tick ----
  private tick(dt: number): void {
    if (this.destroyed) return;
    const store = useGameStore.getState();
    const reduced = store.save.reducedMotion;
    this.animTime += dt;

    // Beat clock tracking from audio
    const bp = audio.beatPhase();
    if (bp < this.lastBeatPhase - 0.5) {
      this.beatClock += 1;
    }
    this.lastBeatPhase = bp;

    // Sync audio every frame
    const audioMode = store.screen === 'home' ? 'home' : this.state.mode;
    audio.update(
      {
        mode: audioMode,
        line: this.state.line,
        player: this.state.player,
      },
      dt,
    );

    if (store.screen === 'home') {
      // Lively idle street + dancing hero preview behind menu
      this.idleScrollY += dt * 130;
      this.updateFestivalParticles(dt, store.festival?.id ?? null);
      this.particles.update(dt);
      this.renderHomePreview(store.save.city, store.loadout.character, store.loadout.dhol, store.loadout.theme, store.festival?.id ?? null, reduced);
      return;
    }

    // Hit-stop micro-freeze
    if (this.hitStopT > 0) {
      this.hitStopT = Math.max(0, this.hitStopT - dt);
      this.particles.update(dt * 0.25);
      this.renderWorld(reduced);
      return;
    }

    if (this.state.mode === 'playing' || this.state.mode === 'revive') {
      const input = this.buildStepInput();
      stepGame(this.state, dt, input);
      this.processEvents();
      this.updateFestivalParticles(dt, festivalIdOf(this.state));
    }

    this.particles.update(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    this.renderWorld(reduced);

    // Throttled HUD sync + immediate on mode change
    const nowMs = performance.now();
    if (this.state.mode !== this.lastMode || nowMs - this.lastHudSyncMs >= HUD_SYNC_INTERVAL_MS) {
      this.lastMode = this.state.mode;
      this.lastHudSyncMs = nowMs;
      store.updateHudFromState(this.state);
    }

    this.checkRunOver();
  }

  private buildStepInput(): StepInput {
    let steer = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) steer -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) steer += 1;

    const input: StepInput = {
      beatPhase: audio.beatPhase(),
    };
    if (steer !== 0) {
      input.steer = steer;
    } else if (this.dragTargetX !== null) {
      input.targetX = this.dragTargetX;
    }
    if (this.pendingBlast) {
      input.blast = true;
      this.pendingBlast = false;
    }
    return input;
  }

  private processEvents(): void {
    const events = this.state.events;
    if (!events || events.length === 0) return;
    const reduced = useGameStore.getState().save.reducedMotion;

    for (const ev of events) {
      const pt = worldToScreen(this.state, ev.x, ev.y);

      // Audio SFX
      audio.play(ev.type, {
        amount: ev.amount,
        combo: this.state.player.combo,
        line: this.state.line.length,
        kind: ev.kind ?? undefined,
        onBeat: ev.type === 'onbeat',
      });

      // Feel: trauma + hit-stop
      if (ev.feel) {
        if (!reduced && ev.feel.trauma > 0) {
          this.trauma = Math.min(1, this.trauma + ev.feel.trauma * 0.65);
        }
        if (!reduced && ev.feel.hitStopMs > 0) {
          this.hitStopT = Math.max(this.hitStopT, ev.feel.hitStopMs / 1000);
        }
      }

      // Particles & floating text
      switch (ev.type) {
        case 'join':
          this.particles.burst(pt.x, pt.y, 'petal', 8);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 24, ev.text, PAL.marigold, 0.9);
          break;
        case 'nearmiss':
        case 'wah':
          this.particles.burst(pt.x, pt.y, 'spark', 10);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 28, ev.text, PAL.glow, 1.0);
          break;
        case 'pickup':
          this.particles.burst(pt.x, pt.y, 'confetti', 14);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 30, ev.text, PAL.tealB, 1.0);
          break;
        case 'coin':
          this.particles.burst(pt.x, pt.y, 'coin', 8);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 22, ev.text, PAL.marigold, 0.9);
          break;
        case 'blast':
          this.particles.burst(pt.x, pt.y, 'blast');
          break;
        case 'onbeat':
          this.particles.burst(pt.x, pt.y, 'blast');
          this.particles.burst(pt.x, pt.y, 'petal', 12);
          this.particles.floatingText(pt.x, pt.y - 46, ev.text || 'ON BEAT!', PAL.marigold, 1.2);
          break;
        case 'gate':
          this.particles.burst(pt.x, pt.y, 'confetti', 18);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 36, ev.text, PAL.cream, 1.1);
          break;
        case 'bank':
        case 'venue':
          this.particles.burst(LOGICAL_W / 2, 180, 'confettiRain');
          this.particles.burst(pt.x, pt.y, 'firework');
          this.particles.floatingText(pt.x, pt.y - 48, ev.text || `BANKED +${ev.amount}`, PAL.marigold, 1.25);
          break;
        case 'tier':
          this.particles.burst(pt.x, pt.y, 'firework');
          this.particles.floatingText(LOGICAL_W / 2, 240, ev.text || 'TIER UP!', PAL.pink, 1.35);
          break;
        case 'shield':
          this.particles.burst(pt.x, pt.y, 'splash');
          this.particles.floatingText(pt.x, pt.y - 30, ev.text || 'SHIELD SAVE!', PAL.mint, 1.1);
          break;
        case 'shed':
        case 'hit':
          this.particles.burst(pt.x, pt.y, 'dust', 12);
          if (ev.text) this.particles.floatingText(pt.x, pt.y - 26, ev.text, PAL.chilli, 1.05);
          break;
        case 'revive':
          this.particles.burst(pt.x, pt.y, 'confetti', 24);
          this.particles.floatingText(LOGICAL_W / 2, 340, ev.text || 'BARAAT IS BACK!', PAL.marigold, 1.3);
          break;
        case 'street':
          this.particles.floatingText(LOGICAL_W / 2, 200, ev.text || `STREET ${this.state.street}`, PAL.cream, 1.2);
          break;
        default:
          break;
      }
    }
    events.length = 0;
  }

  private updateFestivalParticles(dt: number, festival: FestivalId | null): void {
    if (!festival) return;
    this.festivalFxT += dt;
    if (festival === 'monsoon' && this.festivalFxT >= 0.14) {
      this.festivalFxT = 0;
      this.particles.burst(LOGICAL_W / 2, 120, 'rain', 8);
    } else if (festival === 'holi' && this.festivalFxT >= 0.65) {
      this.festivalFxT = 0;
      this.particles.burst(60 + Math.random() * 420, 160 + Math.random() * 400, 'powder', 6);
    } else if (festival === 'diwali' && this.festivalFxT >= 0.45) {
      this.festivalFxT = 0;
      const side = Math.random() < 0.5 ? 42 : 498;
      this.particles.burst(side, 200 + Math.random() * 520, 'diyaGlow', 4);
    }
  }

  private syncHudImmediate(): void {
    this.lastHudSyncMs = performance.now();
    this.lastMode = this.state.mode;
    useGameStore.getState().updateHudFromState(this.state);
  }

  private checkRunOver(): void {
    if (this.state.mode === 'over' && !this.reportedOverForRun) {
      this.reportedOverForRun = true;
      const stats = runStats(this.state);
      useGameStore.getState().finishRun(stats);
    }
  }

  // ---- Rendering ----
  private renderHomePreview(
    city: GameState['city'],
    character: string,
    dholSkin: string,
    shopTheme: string,
    festival: FestivalId | null,
    reduced: boolean,
  ): void {
    this.worldLayer.position.set(0, 0);
    const theme = resolveStreetTheme(1, shopTheme);
    drawStreetBackdrop(this.streetGfx, this.idleScrollY, this.animTime, city, theme, festival, reduced);
    this.trailGfx.clear();
    this.lineGfx.clear();
    this.clearEntityViews();

    const bp = audio.beatPulse();
    drawHero(this.heroGfx, {
      x: LOGICAL_W / 2,
      y: 440,
      t: this.animTime,
      beatPulse: bp,
      beatClock: this.beatClock,
      character,
      dholSkin,
      invuln: 0,
      magnetT: 0,
      djT: 0,
      shieldT: 0,
      shieldMax: CONFIG.SHIELD_T,
      blastFresh: 0,
      running: false,
      reduced,
    });
  }

  private renderWorld(reduced: boolean): void {
    const s = this.state;
    const theme = resolveStreetTheme(s.street, s.shopTheme);
    const festival = festivalIdOf(s);
    const look = cameraLookahead(s);

    // Camera shake + lookahead
    let shakeX = 0;
    let shakeY = 0;
    if (!reduced && this.trauma > 0) {
      const mag = this.trauma * this.trauma * 14;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
    }
    this.worldLayer.position.set(look.x + shakeX, look.y + shakeY);

    // 1. Street & atmospheric tint
    drawStreetBackdrop(this.streetGfx, s.player.y, this.animTime, s.city, theme, festival, reduced);

    // 2. Trail ribbon
    this.trailGfx.clear();
    if (s.trail.length > 1) {
      for (let i = 1; i < s.trail.length; i += 2) {
        const a = s.trail[i - 1];
        const b = s.trail[i];
        const pa = worldToScreen(s, a.x, a.y);
        const pb = worldToScreen(s, b.x, b.y);
        if (pa.y > LOGICAL_H + 40 && pb.y > LOGICAL_H + 40) continue;
        this.trailGfx
          .moveTo(pa.x, pa.y)
          .lineTo(pb.x, pb.y)
          .stroke({ color: PAL.marigold, width: 10, alpha: 0.16, cap: 'round' });
      }
    }

    // 3. Entities (venues, gates, obstacles, pickups, street dancers)
    const activeIds = new Set<number>();
    const bp = audio.beatPulse();

    for (const e of s.entities) {
      if (e.taken) continue;
      const pt = worldToScreen(s, e.x, e.y);
      if (pt.y < -260 || pt.y > LOGICAL_H + 220) continue;
      activeIds.add(e.id);

      if (e.type === 'venue') {
        let vv = this.venueViewMap.get(e.id);
        if (!vv) {
          vv = createVenueView();
          this.venueViewMap.set(e.id, vv);
          this.entityLayer.addChild(vv.container);
        }
        updateVenueView(vv, pt.y, this.animTime, reduced, s.street, theme);
      } else if (e.type === 'gate') {
        let gv = this.gateViewMap.get(e.id);
        if (!gv) {
          gv = createGateView();
          this.gateViewMap.set(e.id, gv);
          this.entityLayer.addChild(gv.container);
        }
        updateGateView(gv, e, pt.x, pt.y, this.animTime, reduced);
      } else {
        let gfx = this.entityGfxMap.get(e.id);
        if (!gfx) {
          gfx = new Graphics();
          this.entityGfxMap.set(e.id, gfx);
          this.entityLayer.addChild(gfx);
        }
        if (e.type === 'dancer') {
          gfx.clear();
          const col = resolveDancerColor(s.outfit, e.color, e.phase);
          drawDancer(gfx, {
            x: pt.x,
            y: pt.y,
            color: col,
            phase: e.phase,
            kind: (e.kind as GameState['line'][number]['kind']) || 'normal',
            scale: e.scale ?? 1,
            t: this.animTime,
            beatPulse: bp,
            joined: false,
            alpha: 1,
            reduced,
          });
        } else if (e.type === 'obstacle') {
          drawObstacle(gfx, e, pt.x, pt.y, this.animTime, bp, reduced);
        } else if (e.type === 'pickup') {
          drawPickup(gfx, e, pt.x, pt.y, this.animTime, reduced);
        }
      }
    }

    // Prune off-screen/taken entity views
    for (const [id, gfx] of this.entityGfxMap) {
      if (!activeIds.has(id)) {
        this.entityLayer.removeChild(gfx);
        gfx.destroy();
        this.entityGfxMap.delete(id);
      }
    }
    for (const [id, gv] of this.gateViewMap) {
      if (!activeIds.has(id)) {
        this.entityLayer.removeChild(gv.container);
        gv.container.destroy({ children: true });
        this.gateViewMap.delete(id);
      }
    }
    for (const [id, vv] of this.venueViewMap) {
      if (!activeIds.has(id)) {
        this.entityLayer.removeChild(vv.container);
        vv.container.destroy({ children: true });
        this.venueViewMap.delete(id);
      }
    }

    // 4. Conga line + ghost dancers
    this.lineGfx.clear();
    for (let i = s.line.length - 1; i >= 0; i--) {
      const d = s.line[i];
      const pt = worldToScreen(s, d.x, d.y);
      if (pt.y < -80 || pt.y > LOGICAL_H + 80) continue;
      const col = resolveDancerColor(s.outfit, d.color, d.phase);
      drawDancer(this.lineGfx, {
        x: pt.x,
        y: pt.y,
        color: col,
        phase: d.phase,
        kind: d.kind,
        scale: d.scale,
        t: this.animTime,
        beatPulse: bp,
        joined: true,
        alpha: 1,
        reduced,
      });
    }

    for (const g of s.ghosts) {
      const pt = worldToScreen(s, g.x, g.y);
      const frac = Math.max(0, Math.min(1, g.life / Math.max(0.01, g.maxLife)));
      const col = resolveDancerColor(s.outfit, g.color, 0);
      drawDancer(this.lineGfx, {
        x: pt.x,
        y: pt.y,
        color: col,
        phase: 0,
        kind: g.kind,
        scale: g.scale,
        t: this.animTime,
        beatPulse: bp,
        joined: true,
        alpha: frac * 0.75,
        reduced,
      });
    }

    // 5. Hero
    const p = s.player;
    const hp = worldToScreen(s, p.x, p.y);
    const cdMax = Math.max(0.1, p.blastCdMax || CONFIG.BLAST_CD);
    const blastFresh =
      s.mode === 'playing' && p.blastCd > cdMax - 0.38
        ? (p.blastCd - (cdMax - 0.38)) / 0.38
        : 0;

    drawHero(this.heroGfx, {
      x: hp.x,
      y: hp.y,
      t: this.animTime,
      beatPulse: bp,
      beatClock: this.beatClock,
      character: s.character,
      dholSkin: s.dholSkin,
      invuln: p.invuln,
      magnetT: p.magnetT,
      djT: p.djT,
      shieldT: p.shieldT,
      shieldMax: CONFIG.SHIELD_T,
      blastFresh,
      running: s.mode === 'playing',
      reduced,
    });
  }

  private clearEntityViews(): void {
    for (const gfx of this.entityGfxMap.values()) {
      this.entityLayer.removeChild(gfx);
      gfx.destroy();
    }
    this.entityGfxMap.clear();

    for (const gv of this.gateViewMap.values()) {
      this.entityLayer.removeChild(gv.container);
      gv.container.destroy({ children: true });
    }
    this.gateViewMap.clear();

    for (const vv of this.venueViewMap.values()) {
      this.entityLayer.removeChild(vv.container);
      vv.container.destroy({ children: true });
    }
    this.venueViewMap.clear();
  }
}
