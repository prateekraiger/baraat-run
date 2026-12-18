import type { Entity, Hitbox, TrailPoint } from './types';

export function circleHit(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rr = ar + br;
  return dx * dx + dy * dy <= rr * rr;
}

export function segmentCircleHit(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = x1 + dx * t - cx;
  const py = y1 + dy * t - cy;
  return px * px + py * py <= r * r;
}

export function entityHitbox(e: Entity | null | undefined): Hitbox {
  if (!e) return { x: 0, y: 0, r: 0 };
  let r: number;
  if (e.type === 'venue') {
    return { x: typeof e.x === 'number' ? e.x : 270, y: e.y, r: e.r || 240 };
  }
  if (e.type === 'gate') {
    r = Math.max((e.w || 200) * 0.5, (e.h || 44) * 0.5);
    return { x: e.x, y: e.y, r };
  }
  if (e.type === 'obstacle') {
    if (e.kind === 'cow') {
      r = Math.max((e.r || 44) * 1.15, (e.w || 0) * 0.46);
    } else if (e.kind === 'barricade' || e.kind === 'shifter') {
      r = Math.min(52, Math.max(20, (e.w || (e.r || 45) * 2 || 90) * 0.38));
    } else if (e.kind === 'scooter') {
      r = Math.min(40, Math.max(16, (e.r || 30) * 0.72));
    } else if (e.kind === 'barrel') {
      r = Math.min(38, Math.max(15, (e.r || 28) * 0.75));
    } else if (e.kind === 'djtruck') {
      r = Math.max((e.r || 64) * 0.85, (e.w || 150) * 0.4);
    } else {
      r = (e.r || 34) * 0.62;
    }
  } else if (e.type === 'dancer') {
    const scale = typeof e.scale === 'number' && e.scale > 0 ? e.scale : 1;
    r = (e.r || 18) * 0.85 * scale;
  } else if (e.type === 'pickup') {
    r = (e.r || 20) * 0.9;
  } else {
    r = (e.r || 20) * 0.7;
  }
  return { x: e.x, y: e.y, r };
}

export function sampleTrail(
  trail: readonly TrailPoint[] | null | undefined,
  distBehind: number,
): { x: number; y: number } {
  if (!trail || trail.length === 0) return { x: 0, y: 0 };
  const head = trail[trail.length - 1];
  if (!(distBehind > 0) || trail.length === 1) return { x: head.x, y: head.y };

  if (typeof head.d === 'number' && typeof trail[0].d === 'number') {
    const target = head.d - distBehind;
    if (target <= trail[0].d) return { x: trail[0].x, y: trail[0].y };
    let lo = 0;
    let hi = trail.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (trail[mid].d < target) lo = mid + 1;
      else hi = mid;
    }
    const b = trail[lo];
    const a = trail[Math.max(0, lo - 1)];
    const span = b.d - a.d;
    const t = span > 0 ? (target - a.d) / span : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  let remaining = distBehind;
  for (let i = trail.length - 1; i > 0; i--) {
    const p = trail[i];
    const q = trail[i - 1];
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    const seg = Math.sqrt(dx * dx + dy * dy);
    if (seg >= remaining) {
      const f = seg > 0 ? remaining / seg : 0;
      return { x: p.x - dx * f, y: p.y - dy * f };
    }
    remaining -= seg;
  }
  return { x: trail[0].x, y: trail[0].y };
}
