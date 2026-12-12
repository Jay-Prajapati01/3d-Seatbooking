import { ringRows, splitArc } from "./generate";
import type { Seat, VenueLayout } from "./types";
// Reference-derived model: seat labels/categories are observed; physical coordinates are estimates.
import auditorium from "./cinema-auditorium.json" with { type: "json" };

const TAU = Math.PI * 2;

function stadium(): VenueLayout {
  const seats: Seat[] = [];
  const sections: string[] = [];
  const focal: [number, number] = [0, 0];
  splitArc(0, TAU, 20, 0.018).forEach(([s, e], i) => {
    sections.push(`${101 + i}`);
    const mid = (s + e) / 2;
    const side = Math.abs(Math.sin(mid)) > 0.75;
    ringRows(seats, {
      a: 62, b: 44, n: 5, start: s, end: e, rows: 24, rowDepth: 0.8, riser: 0.42, baseElev: 1.2,
      spacing: 0.52, section: sections.length - 1, focal,
      tierFor: (r) => (side ? (r < 10 ? 0 : 1) : 2),
    });
  });
  splitArc(0, TAU, 20, 0.018).forEach(([s, e], i) => {
    sections.push(`${201 + i}`);
    const mid = (s + e) / 2;
    const side = Math.abs(Math.sin(mid)) > 0.75;
    ringRows(seats, {
      a: 85, b: 67, n: 5, start: s, end: e, rows: 20, rowDepth: 0.85, riser: 0.62, baseElev: 15,
      slab: 1.4, spacing: 0.52, section: sections.length - 1, focal,
      tierFor: () => (side ? 2 : 3),
    });
  });
  return {
    id: "stadium", name: "Harbour Park Stadium", kind: "stadium",
    tagline: "Two-tier football ground with floodlights",
    tiers: [
      { id: "pitch", name: "Pitchside", price: 185, color: "#e0a23a" },
      { id: "side", name: "Sideline", price: 120, color: "#3f8f7a" },
      { id: "end", name: "Lower End & Upper Side", price: 75, color: "#4f74b8" },
      { id: "upper", name: "Upper End", price: 45, color: "#8a6bb0" },
    ],
    sections, seats, focal: [0, 0, 0], spacing: 0.52,
    camera: { position: [0, 95, 150], target: [0, 0, 0] },
  };
}

function theater(): VenueLayout {
  const seats: Seat[] = [];
  const sections: string[] = [];
  const focal: [number, number] = [0, -2];
  const cz = -6;
  const names = ["Stalls Left", "Stalls Centre", "Stalls Right"];
  splitArc(Math.PI / 2 - 0.62, Math.PI / 2 + 0.62, 3, 0.05).forEach(([s, e], i) => {
    sections.push(names[2 - i] ?? "Stalls");
    ringRows(seats, {
      cz, a: 13, b: 13, n: 2, start: s, end: e, rows: 20, rowDepth: 0.92, riser: 0.13, baseElev: 0.2,
      spacing: 0.55, section: sections.length - 1, focal,
      tierFor: (r) => (r < 8 && i === 1 ? 0 : r < 12 ? 1 : 2),
    });
  });
  splitArc(Math.PI / 2 - 0.7, Math.PI / 2 + 0.7, 3, 0.05).forEach(([s, e], i) => {
    sections.push(`Mezzanine ${["R", "C", "L"][i] ?? ""}`);
    ringRows(seats, {
      cz, a: 26, b: 26, n: 2, start: s, end: e, rows: 7, rowDepth: 0.95, riser: 0.45, baseElev: 5.2,
      slab: 1, spacing: 0.55, section: sections.length - 1, focal,
      tierFor: (r) => (r < 3 ? 1 : 2),
    });
  });
  splitArc(Math.PI / 2 - 0.85, Math.PI / 2 + 0.85, 4, 0.04).forEach(([s, e], i) => {
    sections.push(`Balcony ${i + 1}`);
    ringRows(seats, {
      cz, a: 30, b: 30, n: 2, start: s, end: e, rows: 9, rowDepth: 0.95, riser: 0.58, baseElev: 10.5,
      slab: 1, spacing: 0.55, section: sections.length - 1, focal,
      tierFor: () => 3,
    });
  });
  return {
    id: "theater", name: "The Lyric Playhouse", kind: "theater",
    tagline: "Proscenium house with stalls, mezzanine and balcony",
    tiers: [
      { id: "premium", name: "Premium Stalls", price: 140, color: "#e0a23a" },
      { id: "stalls", name: "Stalls & Dress", price: 95, color: "#c4574a" },
      { id: "rear", name: "Rear & Mezzanine", price: 65, color: "#3f8f7a" },
      { id: "balcony", name: "Balcony", price: 38, color: "#4f74b8" },
    ],
    sections, seats, focal: [0, 1.5, -2], spacing: 0.55,
    camera: { position: [20, 19, 16], target: [0, 3, 2] },
  };
}

function arena(): VenueLayout {
  const seats: Seat[] = [];
  const sections: string[] = [];
  const focal: [number, number] = [0, 0];
  splitArc(0, TAU, 16, 0.03).forEach(([s, e], i) => {
    sections.push(`${101 + i}`);
    const side = Math.abs(Math.sin((s + e) / 2)) > 0.7;
    ringRows(seats, {
      a: 21, b: 15, n: 3, start: s, end: e, rows: 18, rowDepth: 0.85, riser: 0.45, baseElev: 0.6,
      spacing: 0.52, section: sections.length - 1, focal,
      tierFor: (r) => (r < 4 && side ? 0 : side ? 1 : 2),
    });
  });
  splitArc(0, TAU, 16, 0.03).forEach(([s, e], i) => {
    sections.push(`${201 + i}`);
    ringRows(seats, {
      a: 39, b: 33, n: 3, start: s, end: e, rows: 14, rowDepth: 0.85, riser: 0.66, baseElev: 11,
      slab: 1.2, spacing: 0.52, section: sections.length - 1, focal,
      tierFor: () => 3,
    });
  });
  return {
    id: "arena", name: "Meridian Arena", kind: "arena",
    tagline: "360° indoor bowl with a hanging scoreboard",
    tiers: [
      { id: "court", name: "Courtside", price: 260, color: "#e0a23a" },
      { id: "lower", name: "Lower Bowl Side", price: 110, color: "#c4574a" },
      { id: "baseline", name: "Lower Baseline", price: 80, color: "#3f8f7a" },
      { id: "upper", name: "Upper Bowl", price: 42, color: "#4f74b8" },
    ],
    sections, seats, focal: [0, 0, 0], spacing: 0.52,
    camera: { position: [0, 55, 75], target: [0, 4, 0] },
  };
}

function amphitheater(): VenueLayout {
  const seats: Seat[] = [];
  const sections: string[] = [];
  const focal: [number, number] = [0, -3];
  splitArc(0.12, Math.PI - 0.12, 7, 0.035).forEach(([s, e], i) => {
    sections.push(`Lower ${String.fromCharCode(65 + i)}`);
    ringRows(seats, {
      a: 12, b: 12, n: 2, start: s, end: e, rows: 26, rowDepth: 0.9, riser: 0.34, baseElev: 0.3,
      spacing: 0.5, section: sections.length - 1, focal,
      tierFor: (r) => (r < 9 ? 0 : 1),
    });
  });
  splitArc(0.08, Math.PI - 0.08, 9, 0.03).forEach(([s, e], i) => {
    sections.push(`Upper ${String.fromCharCode(65 + i)}`);
    ringRows(seats, {
      a: 37.5, b: 37.5, n: 2, start: s, end: e, rows: 16, rowDepth: 0.9, riser: 0.42, baseElev: 9.6,
      spacing: 0.5, section: sections.length - 1, focal,
      tierFor: (r) => (r < 8 ? 2 : 3),
    });
  });
  return {
    id: "amphitheater", name: "Cedar Hollow Amphitheatre", kind: "amphitheater",
    tagline: "Open-air fan of terraces facing an acoustic shell",
    tiers: [
      { id: "front", name: "Front Terrace", price: 95, color: "#e0a23a" },
      { id: "lower", name: "Lower Terrace", price: 68, color: "#c4574a" },
      { id: "upper", name: "Upper Terrace", price: 45, color: "#3f8f7a" },
      { id: "rim", name: "Rim", price: 28, color: "#4f74b8" },
    ],
    sections, seats, focal: [0, 1.5, -3], spacing: 0.5,
    camera: { position: [38, 40, 70], target: [0, 2, 12] },
  };
}

type CinemaModel = {
  room: { width: number; length: number; height: number };
  screen: { center: { x: number; y: number; z: number }; width: number; height: number };
  categories: Record<string, { priceBeforeGST: number }>;
  rows: Array<{ id: string; category: string; floorElevation: number }>;
  seats: Array<{ row: string; seatNumber: number; category: string; position: { x: number; y: number; z: number }; yawRadians: number; depth: number; height: number }>;
};

function cinema(): VenueLayout {
  const model = auditorium as CinemaModel;
  const categories = ["classic", "prime", "extra_legroom", "recliner"];
  const sections = model.rows.map((r) => `Row ${r.id} · ${r.category.replaceAll("_", " ")}`);
  const rowIndex = new Map(model.rows.map((r, i) => [r.id, i]));
  const seats: Seat[] = model.seats.map((seat) => ({
    x: seat.position.x,
    y: seat.position.y,
    z: seat.position.z,
    // SeatField's local forward vector is +Z; this model's screen-facing vector is -Z.
    yaw: seat.yawRadians + Math.PI,
    floor: model.rows[rowIndex.get(seat.row) ?? 0]?.floorElevation ?? 0,
    depth: seat.depth,
    tier: Math.max(0, categories.indexOf(seat.category)),
    section: rowIndex.get(seat.row) ?? 0,
    row: (seat.row.charCodeAt(0) - 64),
    num: seat.seatNumber,
  }));
  const tierNames = ["Classic", "Prime", "Extra Legroom", "Recliner"];
  const colors = ["#7ba8ed", "#53c79c", "#f2cc59", "#ae7ce8"];
  return {
    id: "cineview-cinema", name: "CineView Cinema Auditorium", kind: "theater",
    tagline: `${seats.length} seats across ${model.rows.length} rows · reference model with estimated geometry`,
    tiers: categories.map((key, i) => ({ id: key, name: tierNames[i]!, price: model.categories[key]?.priceBeforeGST ?? 0, color: colors[i]! })),
    sections, seats, focal: [model.screen.center.x, model.screen.center.y, model.screen.center.z], spacing: 0.6,
    camera: { position: [0, 24, 31], target: [0, 2.5, 11] },
  };
}

export const VENUE_IDS = ["stadium", "theater", "arena", "amphitheater", "cineview-cinema"] as const;
export type VenueId = (typeof VENUE_IDS)[number];

const builders: Record<VenueId, () => VenueLayout> = { stadium, theater, arena, amphitheater, "cineview-cinema": cinema };
const MAX_CACHE = 3;
const cache = new Map<string, VenueLayout>();

export function getVenue(id: string): VenueLayout | null {
  if (!(VENUE_IDS as readonly string[]).includes(id)) return null;
  let v = cache.get(id);
  if (!v) {
    v = builders[id as VenueId]();
    if (cache.size >= MAX_CACHE) {
      const oldest = cache.keys().next().value!;
      cache.delete(oldest);
    }
    cache.set(id, v);
  }
  return v;
}

export function clearVenueCache() {
  cache.clear();
}

export const VENUE_SUMMARIES: { id: VenueId; name: string; tagline: string; kind: string }[] = [
  { id: "cineview-cinema", name: "CineView Cinema Auditorium", tagline: "Interactive 186-seat screen, central aisle and four price zones", kind: "Cinema" },
  { id: "stadium", name: "Harbour Park Stadium", tagline: "Two-tier football ground with floodlights", kind: "Stadium" },
  { id: "theater", name: "The Lyric Playhouse", tagline: "Stalls, mezzanine and curved balcony", kind: "Theatre" },
  { id: "arena", name: "Meridian Arena", tagline: "360° bowl with a hanging scoreboard", kind: "Arena" },
  { id: "amphitheater", name: "Cedar Hollow Amphitheatre", tagline: "Fan terraces facing an acoustic shell", kind: "Amphitheatre" },
];
