import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { PAL } from './SpriteFactory';

export type ParticleKind =
  | 'petal'
  | 'firework'
  | 'coin'
  | 'splash'
  | 'confetti'
  | 'confettiRain'
  | 'heart'
  | 'ring'
  | 'dust'
  | 'spark'
  | 'rain'
  | 'powder'
  | 'diyaGlow'
  | 'blast';

type ShapeType =
  | 'dot'
  | 'petal'
  | 'rect'
  | 'coin'
  | 'heart'
  | 'splash'
  | 'ring'
  | 'dust'
  | 'spark'
  | 'rain'
  | 'glow';

interface ParticleSpec {
  n: number;
  sp: readonly [number, number];
  life: readonly [number, number];
  size: readonly [number, number];
  grav: number;
  drag: number;
  up: number;
  shape: ShapeType;
  colors: readonly number[];
  grow?: readonly [number, number];
  alpha?: number;
  rain?: boolean;
  spreadX?: number;
  yOff?: readonly [number, number];
  fall?: readonly [number, number];
}

interface CompositePart {
  kind: Exclude<ParticleKind, 'blast'>;
  n: number;
  growScale?: number;
  sizeScale?: number;
}

const SPECS: Record<Exclude<ParticleKind, 'blast'>, ParticleSpec> = {
  petal: {
    n: 14,
    sp: [40, 190],
    life: [0.7, 1.3],
    size: [4, 8],
    grav: 260,
    drag: 1.6,
    up: -150,
    shape: 'petal',
    colors: [PAL.marigold, PAL.pink, PAL.cream, PAL.marigold],
  },
  firework: {
    n: 28,
    sp: [120, 340],
    life: [0.6, 1.15],
    size: [2.5, 5],
    grav: 300,
    drag: 1.1,
    up: 0,
    shape: 'dot',
    colors: [PAL.marigold, PAL.teal, PAL.pink, PAL.cream],
  },
  coin: {
    n: 11,
    sp: [30, 150],
    life: [0.55, 0.95],
    size: [4, 7],
    grav: 520,
    drag: 0.6,
    up: -260,
    shape: 'coin',
    colors: [PAL.marigold, PAL.marigold, PAL.cream],
  },
  splash: {
    n: 13,
    sp: [60, 230],
    life: [0.4, 0.8],
    size: [3, 6],
    grav: 640,
    drag: 0.8,
    up: -190,
    shape: 'splash',
    colors: [PAL.teal, PAL.teal, PAL.cream, PAL.chilli],
  },
  confetti: {
    n: 26,
    sp: [60, 260],
    life: [0.9, 1.6],
    size: [4, 7],
    grav: 340,
    drag: 1.9,
    up: -300,
    shape: 'rect',
    colors: [PAL.marigold, PAL.teal, PAL.pink, PAL.cream],
  },
  confettiRain: {
    n: 36,
    sp: [10, 60],
    life: [1.6, 2.6],
    size: [4, 7],
    grav: 90,
    drag: 1.1,
    up: 0,
    shape: 'rect',
    rain: true,
    spreadX: 270,
    yOff: [-190, -30],
    alpha: 1,
    colors: [PAL.marigold, PAL.teal, PAL.pink, PAL.cream],
  },
  heart: {
    n: 8,
    sp: [15, 70],
    life: [0.9, 1.5],
    size: [5, 9],
    grav: -70,
    drag: 1.4,
    up: -90,
    shape: 'heart',
    colors: [PAL.pink, PAL.pink, PAL.marigold],
  },
  ring: {
    n: 1,
    sp: [0, 0],
    life: [0.45, 0.55],
    size: [10, 14],
    grav: 0,
    drag: 0,
    up: 0,
    shape: 'ring',
    grow: [260, 340],
    alpha: 0.9,
    colors: [PAL.marigold, PAL.cream],
  },
  dust: {
    n: 10,
    sp: [20, 90],
    life: [0.5, 1.0],
    size: [6, 13],
    grav: -26,
    drag: 2.2,
    up: -36,
    shape: 'dust',
    grow: [14, 30],
    alpha: 0.22,
    colors: [PAL.cream, PAL.cream, PAL.marigold],
  },
  spark: {
    n: 14,
    sp: [220, 460],
    life: [0.22, 0.45],
    size: [2, 3.5],
    grav: 520,
    drag: 1.4,
    up: -60,
    shape: 'spark',
    alpha: 1,
    colors: [PAL.marigold, PAL.cream, PAL.marigold, PAL.pink],
  },
  rain: {
    n: 22,
    sp: [0, 0],
    life: [0.5, 0.9],
    size: [2, 3.5],
    grav: 0,
    drag: 0,
    up: 0,
    shape: 'rain',
    rain: true,
    spreadX: 270,
    yOff: [-160, -10],
    fall: [620, 860],
    alpha: 0.55,
    colors: [PAL.paleSky, PAL.paleSky, PAL.mint],
  },
  powder: {
    n: 20,
    sp: [30, 150],
    life: [0.8, 1.6],
    size: [5, 11],
    grav: 60,
    drag: 2.4,
    up: -70,
    shape: 'dust',
    grow: [10, 26],
    alpha: 0.42,
    colors: [PAL.pink, PAL.teal, PAL.marigold, PAL.purple, PAL.sky],
  },
  diyaGlow: {
    n: 12,
    sp: [8, 42],
    life: [1.1, 2.0],
    size: [3, 6],
    grav: -46,
    drag: 1.2,
    up: -64,
    shape: 'glow',
    alpha: 0.85,
    colors: [PAL.marigold, PAL.glow, PAL.orange],
  },
};

const BLAST_PARTS: readonly CompositePart[] = [
  { kind: 'ring', n: 1, growScale: 1.9, sizeScale: 1.4 },
  { kind: 'ring', n: 1, growScale: 1.0, sizeScale: 0.8 },
  { kind: 'spark', n: 18 },
  { kind: 'dust', n: 10 },
];

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  vr: number;
  color: number;
  shape: ShapeType;
  grav: number;
  drag: number;
  phase: number;
  grow: number;
  alpha: number;
}

interface FloatingTextSlot {
  active: boolean;
  text: Text;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

function rand(a: number, b: number): number {
  return a + Math.random() * (b - a);
}

const PARTICLE_CAP = 220;
const TEXT_CAP = 16;

export class ParticleSystem {
  readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly textContainer = new Container();
  private readonly pool: ParticleSlot[] = [];
  private readonly textPool: FloatingTextSlot[] = [];
  private cursor = 0;
  private textCursor = 0;
  reducedMotion = false;

  constructor(reducedMotion = false) {
    this.reducedMotion = reducedMotion;
    this.container.addChild(this.gfx, this.textContainer);

    for (let i = 0; i < PARTICLE_CAP; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        rot: 0,
        vr: 0,
        color: PAL.cream,
        shape: 'dot',
        grav: 0,
        drag: 0,
        phase: 0,
        grow: 0,
        alpha: 1,
      });
    }

    const baseStyle = new TextStyle({
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontSize: 22,
      fontWeight: '900',
      fill: PAL.cream,
      stroke: { color: PAL.indigo, width: 4 },
      dropShadow: {
        alpha: 0.4,
        angle: Math.PI / 2,
        blur: 2,
        color: PAL.ink,
        distance: 2,
      },
    });

    for (let i = 0; i < TEXT_CAP; i++) {
      const txt = new Text({ text: '', style: baseStyle.clone() });
      txt.anchor.set(0.5);
      txt.visible = false;
      this.textContainer.addChild(txt);
      this.textPool.push({
        active: false,
        text: txt,
        x: 0,
        y: 0,
        vy: -75,
        life: 0,
        maxLife: 0.9,
        baseScale: 1,
      });
    }
  }

  clear(): void {
    for (const p of this.pool) p.active = false;
    for (const t of this.textPool) {
      t.active = false;
      t.text.visible = false;
    }
    this.gfx.clear();
  }

  burst(x: number, y: number, kind: ParticleKind, countOverride?: number): void {
    if (kind === 'blast') {
      for (const part of BLAST_PARTS) {
        const spec = SPECS[part.kind];
        const count = this.scaledCount(part.n, spec.shape);
        for (let i = 0; i < count; i++) {
          this.spawnOne(x, y, spec, part.growScale ?? 1, part.sizeScale ?? 1, i);
        }
      }
      return;
    }

    const spec = SPECS[kind];
    if (!spec) return;
    const baseCount = countOverride ?? spec.n;
    const count = this.scaledCount(baseCount, spec.shape);
    for (let i = 0; i < count; i++) {
      this.spawnOne(x, y, spec, 1, 1, i);
    }
  }

  floatingText(x: number, y: number, label: string, color: number = PAL.marigold, scale = 1): void {
    if (!label) return;
    const slot = this.textPool[this.textCursor];
    this.textCursor = (this.textCursor + 1) % TEXT_CAP;

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vy = this.reducedMotion ? -35 : -78;
    slot.maxLife = this.reducedMotion ? 0.7 : 0.95;
    slot.life = slot.maxLife;
    slot.baseScale = scale;

    slot.text.text = label;
    slot.text.style.fill = color;
    slot.text.position.set(x, y);
    slot.text.alpha = 1;
    slot.text.scale.set(scale);
    slot.text.visible = true;
  }

  update(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);

    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= clampedDt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.drag > 0) {
        const damp = Math.max(0, 1 - p.drag * clampedDt);
        p.vx *= damp;
        p.vy *= damp;
      }
      p.vy += p.grav * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.rot += p.vr * clampedDt;
      p.size += p.grow * clampedDt;
    }

    for (const t of this.textPool) {
      if (!t.active) continue;
      t.life -= clampedDt;
      if (t.life <= 0) {
        t.active = false;
        t.text.visible = false;
        continue;
      }
      t.y += t.vy * clampedDt;
      t.vy *= Math.max(0, 1 - 1.8 * clampedDt);
      const frac = t.life / t.maxLife;
      const pop = frac > 0.8 ? 1 + (1 - frac) * 1.4 : 1;
      t.text.position.set(t.x, t.y);
      t.text.alpha = Math.min(1, frac * 2.2);
      t.text.scale.set(t.baseScale * pop);
    }

    this.render();
  }

  private scaledCount(n: number, shape: ShapeType): number {
    if (shape === 'ring') return n;
    const mult = this.reducedMotion ? 0.35 : 1;
    return Math.max(1, Math.round(n * mult));
  }

  private spawnOne(
    sx: number,
    sy: number,
    spec: ParticleSpec,
    growScale: number,
    sizeScale: number,
    idx: number,
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % PARTICLE_CAP;

    const speedScale = this.reducedMotion ? 0.5 : 1;
    const finalGrowScale = this.reducedMotion && spec.shape === 'ring' ? growScale * 0.45 : growScale;

    p.active = true;
    p.shape = spec.shape;
    p.grav = spec.grav;
    p.drag = spec.drag;
    p.alpha = spec.alpha ?? 1;
    p.grow = spec.grow ? rand(spec.grow[0], spec.grow[1]) * finalGrowScale : 0;
    p.maxLife = rand(spec.life[0], spec.life[1]) * (this.reducedMotion && spec.shape === 'ring' ? 1.3 : 1);
    p.life = p.maxLife;
    p.size = rand(spec.size[0], spec.size[1]) * sizeScale * (this.reducedMotion ? 0.85 : 1);
    p.rot = Math.random() * Math.PI * 2;
    p.vr = rand(-7, 7) * (this.reducedMotion ? 0.4 : 1);
    p.phase = Math.random() * Math.PI * 2;
    p.color = spec.colors[idx % spec.colors.length];

    if (spec.rain) {
      const spreadX = spec.spreadX ?? 260;
      const yOff = spec.yOff ?? [-160, -20];
      p.x = sx + rand(-spreadX, spreadX);
      p.y = sy + rand(yOff[0], yOff[1]);
      if (spec.fall) {
        p.vx = rand(-30, -10) * speedScale;
        p.vy = rand(spec.fall[0], spec.fall[1]) * (this.reducedMotion ? 0.65 : 1);
      } else {
        p.vx = rand(-30, 30) * speedScale;
        p.vy = rand(spec.sp[0], spec.sp[1]) * speedScale;
      }
    } else {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(spec.sp[0], spec.sp[1]) * speedScale;
      p.x = sx;
      p.y = sy;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp + spec.up * speedScale;
    }
  }

  private render(): void {
    const g = this.gfx;
    g.clear();

    for (const p of this.pool) {
      if (!p.active) continue;
      if (p.x < -80 || p.x > 620 || p.y < -120 || p.y > 1080) continue;

      const frac = Math.max(0, Math.min(1, p.life / p.maxLife));
      const a = p.alpha * (p.shape === 'ring' ? frac : Math.min(1, frac * 1.4));
      if (a <= 0.01) continue;

      switch (p.shape) {
        case 'ring': {
          g.circle(p.x, p.y, Math.max(2, p.size)).stroke({
            color: p.color,
            width: Math.max(1.5, 5 * frac),
            alpha: a,
          });
          break;
        }
        case 'dust': {
          g.circle(p.x, p.y, Math.max(2, p.size)).fill({ color: p.color, alpha: a });
          break;
        }
        case 'glow': {
          g.circle(p.x, p.y, p.size * 1.9).fill({ color: p.color, alpha: a * 0.25 });
          g.circle(p.x, p.y, p.size).fill({ color: p.color, alpha: a });
          break;
        }
        case 'rain': {
          g.moveTo(p.x, p.y)
            .lineTo(p.x - 3, p.y + p.size * 6)
            .stroke({ color: p.color, width: Math.max(1.5, p.size * 0.6), alpha: a, cap: 'round' });
          break;
        }
        case 'spark': {
          const dx = Math.cos(p.rot) * p.size * 2.4;
          const dy = Math.sin(p.rot) * p.size * 2.4;
          g.moveTo(p.x - dx, p.y - dy)
            .lineTo(p.x + dx, p.y + dy)
            .stroke({ color: p.color, width: Math.max(1.5, p.size * 0.7), alpha: a, cap: 'round' });
          break;
        }
        case 'rect': {
          const hw = p.size;
          const hh = p.size * 0.55 * Math.cos(p.rot * 2);
          g.rect(p.x - hw, p.y - hh, hw * 2, Math.max(1.5, Math.abs(hh) * 2)).fill({
            color: p.color,
            alpha: a,
          });
          break;
        }
        case 'petal': {
          g.ellipse(p.x, p.y, p.size * 1.1, p.size * 0.6).fill({ color: p.color, alpha: a });
          break;
        }
        case 'coin': {
          g.circle(p.x, p.y, p.size).fill({ color: p.color, alpha: a });
          g.circle(p.x, p.y, p.size * 0.55).stroke({ color: PAL.amber, width: 1.5, alpha: a });
          break;
        }
        case 'heart': {
          const s = p.size * 0.85;
          g.moveTo(p.x, p.y + s * 0.85)
            .bezierCurveTo(p.x - s * 1.2, p.y + s * 0.1, p.x - s * 0.7, p.y - s * 0.9, p.x, p.y - s * 0.3)
            .bezierCurveTo(p.x + s * 0.7, p.y - s * 0.9, p.x + s * 1.2, p.y + s * 0.1, p.x, p.y + s * 0.85)
            .closePath()
            .fill({ color: p.color, alpha: a });
          break;
        }
        default: {
          g.circle(p.x, p.y, p.size).fill({ color: p.color, alpha: a });
          break;
        }
      }
    }
  }
}
