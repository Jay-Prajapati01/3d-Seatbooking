import { curveRows, frontCurve } from "./generate";
import type { Seat, Tier } from "./types";

/** All plan coordinates are metres; x to the right, y down the page (becomes world z). */
export type Pt = { x: number; y: number };

export type SectionEl = {
  id: string;
  kind: "section";
  name: string;
  a: Pt;
  b: Pt;
  bulge: number;
  rows: number;
  rowDepth: number;
  riser: number;
  baseElev: number;
  spacing: number;
  tier: number;
  /** grow rows toward the focal point instead of away from it */
  flip?: boolean;
  hidden: boolean;
  locked: boolean;
};

export const BLOCK_TYPES = ["stage", "building", "wall", "field", "path", "screen"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export type BlockEl = {
  id: string;
  kind: "block";
  name: string;
  type: BlockType;
  x: number;
  y: number;
  w: number;
  d: number;
  rot: number;
  h: number;
  elev: number;
  color: string;
  hidden: boolean;
  locked: boolean;
};

export type Element = SectionEl | BlockEl;

export type Background = { url: string; w: number; h: number; ppm: number; opacity: number; visible: boolean };

export type BlueprintDoc = {
  version: 1;
  name: string;
  width: number;
  depth: number;
  focal: Pt;
  background: Background | null;
  elements: Element[];
  tiers: Tier[];
};

export const DEFAULT_TIERS: Tier[] = [
  { id: "a", name: "Premium", price: 120, color: "#e0a23a" },
  { id: "b", name: "Standard", price: 70, color: "#3f8f7a" },
  { id: "c", name: "Value", price: 35, color: "#4f74b8" },
];

export const BLOCK_DEFAULTS: Record<BlockType, { w: number; d: number; h: number; color: string; label: string }> = {
  stage: { w: 16, d: 10, h: 1.2, color: "#8c7a64", label: "Stage" },
  building: { w: 20, d: 14, h: 12, color: "#c9c2b5", label: "Building" },
  wall: { w: 20, d: 0.3, h: 3, color: "#9aa0a8", label: "Wall" },
  field: { w: 30, d: 20, h: 0.05, color: "#4f8a45", label: "Field / lawn" },
  path: { w: 4, d: 20, h: 0.02, color: "#b7ab95", label: "Path / road" },
  screen: { w: 10, d: 0.4, h: 6, color: "#20242c", label: "Screen" },
};

export const SECTION_DEFAULTS = { bulge: 0, rows: 12, rowDepth: 0.85, riser: 0.38, baseElev: 0.4, spacing: 0.52, tier: 1 };

export const newId = (p: string) =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `${p}${crypto.randomUUID().slice(0, 12)}`
    : `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function blankDoc(width = 80, depth = 60): BlueprintDoc {
  return {
    version: 1,
    name: "Untitled venue",
    width,
    depth,
    focal: { x: width / 2, y: depth / 2 },
    background: null,
    elements: [],
    tiers: DEFAULT_TIERS,
  };
}

export function makeSection(a: Pt, b: Pt, name: string, over: Partial<SectionEl> = {}): SectionEl {
  return { id: newId("s"), kind: "section", name, a, b, ...SECTION_DEFAULTS, hidden: false, locked: false, ...over };
}

export function makeBlock(type: BlockType, x: number, y: number, over: Partial<BlockEl> = {}): BlockEl {
  const d = BLOCK_DEFAULTS[type];
  return {
    id: newId("b"), kind: "block", name: d.label, type, x, y, w: d.w, d: d.d, rot: 0, h: d.h, elev: 0, color: d.color,
    hidden: false, locked: false, ...over,
  };
}

/** Seats for all visible sections, in world coordinates centred on the focal point. */
export function buildSeats(doc: BlueprintDoc): { seats: Seat[]; sectionIds: string[] } {
  const seats: Seat[] = [];
  const sectionIds: string[] = [];
  const f = doc.focal;
  for (const el of doc.elements) {
    if (el.kind !== "section" || el.hidden) continue;
    const pts = frontCurve([el.a.x - f.x, el.a.y - f.y], [el.b.x - f.x, el.b.y - f.y], el.bulge);
    curveRows(seats, {
      pts, focal: [0, 0], rows: el.rows, rowDepth: el.rowDepth, riser: el.riser, baseElev: el.baseElev,
      spacing: el.spacing, section: sectionIds.length, tier: el.tier, flip: !!el.flip,
    });
    sectionIds.push(el.id);
  }
  return { seats, sectionIds };
}

export function sectionLength(s: SectionEl) {
  return Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
}

/** Corners of the area a section's rows cover, for drawing its footprint on the plan. */
export function sectionFootprint(s: SectionEl, focal: Pt): Pt[] {
  const front = frontCurve([s.a.x, s.a.y], [s.b.x, s.b.y], s.bulge, 24);
  const f = front[0]!;
  const l = front[front.length - 1]!;
  const m = front[Math.floor(front.length / 2)]!;
  let nx = -(l[1] - f[1]);
  let ny = l[0] - f[0];
  const L = Math.hypot(nx, ny) || 1;
  nx /= L;
  ny /= L;
  if (nx * (m[0] - focal.x) + ny * (m[1] - focal.y) < 0) {
    nx = -nx;
    ny = -ny;
  }
  if (s.flip) {
    nx = -nx;
    ny = -ny;
  }
  const d = s.rows * s.rowDepth;
  const back = [...front].reverse().map(([x, y]) => ({ x: x + nx * d, y: y + ny * d }));
  return [...front.map(([x, y]) => ({ x, y })), ...back];
}

export const UPLOAD_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const MAGIC_BYTES: Record<string, number[][]> = {
  "image/png": [[0x89, 0x50, 0x4e, 0x47]],
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "image/webp": [[0x52, 0x49, 0x46, 0x46]],
};

/** Checks a plan file before upload; returns an error to show, or null. */
export function checkUpload(file: { type: string; size: number }): string | null {
  if (!UPLOAD_TYPES.includes(file.type)) return "Use a PNG, JPG, WebP or SVG image of the floor plan.";
  if (file.size > UPLOAD_MAX_BYTES) return "That file is over 10 MB. Export the plan at a smaller size.";
  return null;
}

export async function checkUploadContent(file: File): Promise<string | null> {
  const basic = checkUpload(file);
  if (basic) return basic;
  if (file.type === "image/svg+xml") {
    const text = await file.slice(0, 4096).text();
    if (/<script[\s>]/i.test(text) || /\bon\w+\s*=/i.test(text) || /javascript:/i.test(text)) {
      return "That SVG contains scripts. Remove them and try again.";
    }
    return null;
  }
  const expected = MAGIC_BYTES[file.type];
  if (expected) {
    const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const valid = expected.some((sig) => sig.every((b, i) => header[i] === b));
    if (!valid) return "The file content doesn't match its extension. Re-export it as a real image.";
  }
  return null;
}

const MAX_DOC_SIZE = 5 * 1024 * 1024;

/** Parses an exported project file; returns null when it isn't one. */
export function parseDoc(text: string): BlueprintDoc | null {
  if (text.length > MAX_DOC_SIZE) return null;
  try {
    const d = JSON.parse(text) as Partial<BlueprintDoc>;
    if (d.version !== 1 || !Array.isArray(d.elements) || typeof d.width !== "number" || !d.focal) return null;
    return { ...blankDoc(), ...d, tiers: d.tiers?.length ? d.tiers : DEFAULT_TIERS } as BlueprintDoc;
  } catch {
    return null;
  }
}

export function sectionAngle(s: SectionEl) {
  return (Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) * 180) / Math.PI;
}

const rot = (p: Pt, c: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180;
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * Math.cos(r) - dy * Math.sin(r), y: c.y + dx * Math.sin(r) + dy * Math.cos(r) };
};

/** Rotates a section about its midpoint by `deg` (clockwise on the plan). */
export function rotateSection(s: SectionEl, deg: number): Pick<SectionEl, "a" | "b"> {
  const c = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
  return { a: rot(s.a, c, deg), b: rot(s.b, c, deg) };
}

/** Rotates any element about a pivot (the focal point for "orbit around stage"). */
export function rotateAbout(e: Element, pivot: Pt, deg: number): Partial<SectionEl> | Partial<BlockEl> {
  if (e.kind === "section") return { a: rot(e.a, pivot, deg), b: rot(e.b, pivot, deg) };
  const c = rot({ x: e.x, y: e.y }, pivot, deg);
  return { x: c.x, y: c.y, rot: normDeg(e.rot + deg) };
}

/** Mirrors an element across a vertical (x) or horizontal (y) line through the pivot. */
export function mirrorAbout(e: Element, pivot: Pt, axis: "x" | "y"): Partial<SectionEl> | Partial<BlockEl> {
  const m = (p: Pt): Pt => (axis === "x" ? { x: 2 * pivot.x - p.x, y: p.y } : { x: p.x, y: 2 * pivot.y - p.y });
  if (e.kind === "section") return { a: m(e.b), b: m(e.a) };
  const c = m({ x: e.x, y: e.y });
  return { x: c.x, y: c.y, rot: normDeg(-e.rot) };
}

export const normDeg = (d: number) => Math.round((((d % 360) + 540) % 360 - 180) * 100) / 100;
