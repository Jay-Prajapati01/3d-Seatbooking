import type { Seat } from "./types";

export type RingOpts = {
  cx?: number;
  cz?: number;
  a: number;
  b: number;
  /** superellipse exponent: 2 = ellipse, higher = rounder rectangle */
  n: number;
  start: number;
  end: number;
  rows: number;
  rowDepth: number;
  riser: number;
  baseElev: number;
  /** riser blocks start this far under the first row (elevated tiers) */
  slab?: number;
  spacing: number;
  section: number;
  focal: [number, number];
  tierFor: (row: number, angle: number) => number;
};

function superPoint(a: number, b: number, n: number, t: number): [number, number] {
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)];
}

/** Rows of seats along a superellipse arc, stepping outward and upward per row. */
export function ringRows(out: Seat[], o: RingOpts): void {
  const cx = o.cx ?? 0;
  const cz = o.cz ?? 0;
  const samples = 240;
  for (let r = 0; r < o.rows; r++) {
    const off = r * o.rowDepth;
    const A = o.a + off;
    const B = o.b + off;
    const y = o.baseElev + r * o.riser;
    const floor = o.slab !== undefined ? o.baseElev - o.slab : 0;
    const pts: [number, number, number][] = [];
    let len = 0;
    let prev: [number, number] | null = null;
    for (let i = 0; i <= samples; i++) {
      const t = o.start + ((o.end - o.start) * i) / samples;
      const p = superPoint(A, B, o.n, t);
      if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      pts.push([p[0], p[1], len]);
      prev = p;
    }
    let num = 1;
    let j = 1;
    for (let s = o.spacing / 2; s < len - o.spacing / 2; s += o.spacing) {
      while (j < pts.length - 1 && (pts[j]?.[2] ?? 0) < s) j++;
      const p0 = pts[j - 1]!;
      const p1 = pts[j]!;
      const k = (s - p0[2]) / Math.max(1e-6, p1[2] - p0[2]);
      const x = cx + p0[0] + (p1[0] - p0[0]) * k;
      const z = cz + p0[1] + (p1[1] - p0[1]) * k;
      const angle = o.start + ((o.end - o.start) * (j - 1 + k)) / samples;
      out.push({
        x,
        y,
        z,
        yaw: Math.atan2(o.focal[0] - x, o.focal[1] - z),
        floor: Math.min(floor, y),
        depth: o.rowDepth,
        tier: o.tierFor(r, angle),
        section: o.section,
        row: r + 1,
        num: num++,
      });
    }
  }
}

export type LineSectionOpts = {
  p1: [number, number];
  p2: [number, number];
  focal: [number, number];
  rows: number;
  rowDepth: number;
  riser: number;
  baseElev: number;
  spacing: number;
  section: number;
  tier: number;
};

/** Straight section drawn as its front edge; rows extrude away from the focal point. */
export function lineRows(out: Seat[], o: LineSectionOpts): void {
  const dx = o.p2[0] - o.p1[0];
  const dz = o.p2[1] - o.p1[1];
  const len = Math.hypot(dx, dz);
  if (len < o.spacing) return;
  const ux = dx / len;
  const uz = dz / len;
  let nx = -uz;
  let nz = ux;
  const mx = (o.p1[0] + o.p2[0]) / 2 - o.focal[0];
  const mz = (o.p1[1] + o.p2[1]) / 2 - o.focal[1];
  if (nx * mx + nz * mz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const count = Math.floor(len / o.spacing);
  const pad = (len - count * o.spacing) / 2 + o.spacing / 2;
  for (let r = 0; r < o.rows; r++) {
    const y = o.baseElev + r * o.riser;
    for (let i = 0; i < count; i++) {
      const s = pad + i * o.spacing;
      const x = o.p1[0] + ux * s + nx * r * o.rowDepth;
      const z = o.p1[1] + uz * s + nz * r * o.rowDepth;
      out.push({
        x,
        y,
        z,
        yaw: Math.atan2(o.focal[0] - x, o.focal[1] - z),
        floor: 0,
        depth: o.rowDepth,
        tier: o.tier,
        section: o.section,
        row: r + 1,
        num: i + 1,
      });
    }
  }
}

/** Splits [start,end] into n sections with aisle gaps. */
export function splitArc(start: number, end: number, n: number, gap: number): [number, number][] {
  const w = (end - start) / n;
  return Array.from({ length: n }, (_, i) => [start + i * w + gap / 2, start + (i + 1) * w - gap / 2]);
}

/** Front edge of a section: straight when bulge is 0, otherwise a quadratic arc whose midpoint sits `bulge` metres off the chord. */
export function frontCurve(a: [number, number], b: [number, number], bulge: number, n = 48): [number, number][] {
  if (Math.abs(bulge) < 0.01) return [a, b];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const L = Math.hypot(dx, dz) || 1;
  const nx = -dz / L;
  const nz = dx / L;
  const c: [number, number] = [(a[0] + b[0]) / 2 + nx * bulge * 2, (a[1] + b[1]) / 2 + nz * bulge * 2];
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return pts;
}

export type CurveSectionOpts = Omit<LineSectionOpts, "p1" | "p2"> & { pts: [number, number][]; flip?: boolean };

/** Rows along any front polyline; each row steps away from the focal point along the local normal. */
export function curveRows(out: Seat[], o: CurveSectionOpts): void {
  const P = o.pts;
  if (P.length < 2) return;
  const first = P[0]!;
  const last = P[P.length - 1]!;
  const mid = P[Math.floor(P.length / 2)]!;
  // orientation: normal of the chord pointing away from focal
  let sx = -(last[1] - first[1]);
  let sz = last[0] - first[0];
  if (sx * (mid[0] - o.focal[0]) + sz * (mid[1] - o.focal[1]) < 0) {
    sx = -sx;
    sz = -sz;
  }
  if (o.flip) {
    sx = -sx;
    sz = -sz;
  }
  const normals = P.map((_, i) => {
    const p0 = P[Math.max(0, i - 1)]!;
    const p1 = P[Math.min(P.length - 1, i + 1)]!;
    const tx = p1[0] - p0[0];
    const tz = p1[1] - p0[1];
    const l = Math.hypot(tx, tz) || 1;
    let nx = -tz / l;
    let nz = tx / l;
    if (nx * sx + nz * sz < 0) {
      nx = -nx;
      nz = -nz;
    }
    return [nx, nz] as const;
  });
  for (let r = 0; r < o.rows; r++) {
    const off = r * o.rowDepth;
    const row = P.map((p, i) => [p[0] + normals[i]![0] * off, p[1] + normals[i]![1] * off] as [number, number]);
    const cum = [0];
    for (let i = 1; i < row.length; i++) cum.push(cum[i - 1]! + Math.hypot(row[i]![0] - row[i - 1]![0], row[i]![1] - row[i - 1]![1]));
    const len = cum[cum.length - 1]!;
    const count = Math.floor(len / o.spacing);
    if (count < 1) continue;
    const pad = (len - count * o.spacing) / 2 + o.spacing / 2;
    const y = o.baseElev + r * o.riser;
    let j = 1;
    for (let k = 0; k < count; k++) {
      const s = pad + k * o.spacing;
      while (j < row.length - 1 && cum[j]! < s) j++;
      const p0 = row[j - 1]!;
      const p1 = row[j]!;
      const t = (s - cum[j - 1]!) / Math.max(1e-6, cum[j]! - cum[j - 1]!);
      const x = p0[0] + (p1[0] - p0[0]) * t;
      const z = p0[1] + (p1[1] - p0[1]) * t;
      out.push({
        x, y, z,
        yaw: Math.atan2(o.focal[0] - x, o.focal[1] - z),
        floor: 0,
        depth: o.rowDepth,
        tier: o.tier,
        section: o.section,
        row: r + 1,
        num: k + 1,
      });
    }
  }
}
