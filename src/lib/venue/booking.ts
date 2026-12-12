export const AVAILABLE = 0;
export const HELD = 1;
export const SOLD = 2;
export const MINE = 3;

export const HOLD_MS = 10 * 60 * 1000;
export const MAX_SEATS = 10;

export type Activity = { id: number; text: string };

/** Deterministic PRNG so the simulated house looks the same on each load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class BookingStore {
  status: Uint8Array;
  selected: number[] = [];
  holdExpires: number | null = null;
  activity: Activity[] = [];
  version = 0;
  private listeners = new Set<() => void>();
  private actId = 0;
  private simInterval: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  constructor(count: number, soldRatio = 0.35, seed = 7) {
    this.status = new Uint8Array(count);
    const rnd = mulberry32(seed);
    // sell in runs so the map shows realistic clusters
    let i = 0;
    while (i < count) {
      const run = 2 + Math.floor(rnd() * 14);
      const st = rnd() < soldRatio ? SOLD : AVAILABLE;
      for (let k = 0; k < run && i < count; k++, i++) this.status[i] = st;
    }
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getVersion = () => this.version;

  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  /** Returns a reason string when the seat cannot be toggled. */
  toggle(i: number, now: number): string | null {
    const st = this.status[i];
    if (st === SOLD) return "That seat is sold.";
    if (st === HELD) return "Someone else is holding that seat.";
    if (st === MINE) {
      this.status[i] = AVAILABLE;
      this.selected = this.selected.filter((s) => s !== i);
      if (this.selected.length === 0) this.holdExpires = null;
      this.emit();
      return null;
    }
    if (this.selected.length >= MAX_SEATS) return `You can hold up to ${MAX_SEATS} seats.`;
    this.status[i] = MINE;
    this.selected = [...this.selected, i];
    if (this.holdExpires === null) this.holdExpires = now + HOLD_MS;
    this.emit();
    return null;
  }

  releaseAll() {
    for (const i of this.selected) this.status[i] = AVAILABLE;
    this.selected = [];
    this.holdExpires = null;
    this.emit();
  }

  confirm() {
    for (const i of this.selected) this.status[i] = SOLD;
    this.selected = [];
    this.holdExpires = null;
    this.emit();
  }

  startSimulation(rnd: () => number, label: (i: number) => string, intervalMs = 1400) {
    this.stopSimulation();
    const tick = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      this.simulate(rnd, label);
    };
    this.simInterval = setInterval(tick, intervalMs);
    return () => this.stopSimulation();
  }

  stopSimulation() {
    if (this.simInterval !== null) {
      clearInterval(this.simInterval);
      this.simInterval = null;
    }
  }

  destroy() {
    this.destroyed = true;
    this.stopSimulation();
    this.listeners.clear();
  }

  /** One tick of simulated other guests holding, releasing and buying seats. */
  simulate(rnd: () => number, label: (i: number) => string) {
    const n = this.status.length;
    let changed = false;
    const moves = 2 + Math.floor(rnd() * 5);
    for (let m = 0; m < moves; m++) {
      const i = Math.floor(rnd() * n);
      const st = this.status[i];
      if (st === AVAILABLE) {
        const len = 1 + Math.floor(rnd() * 4);
        let held = 0;
        for (let k = 0; k < len && i + k < n; k++) {
          if (this.status[i + k] === AVAILABLE) {
            this.status[i + k] = HELD;
            held++;
          }
        }
        if (held && m === 0) this.pushActivity(`A guest is holding ${held} seat${held > 1 ? "s" : ""} in ${label(i)}`);
        changed = true;
      } else if (st === HELD) {
        const buy = rnd() < 0.5;
        this.status[i] = buy ? SOLD : AVAILABLE;
        if (buy && m === 0) this.pushActivity(`A seat in ${label(i)} was just booked`);
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  private pushActivity(text: string) {
    this.activity = [{ id: ++this.actId, text }, ...this.activity].slice(0, 4);
  }
}

export function priceBreakdown(prices: number[]) {
  const subtotalCents = prices.reduce((a, b) => a + Math.round(b * 100), 0);
  const feesCents = Math.round(subtotalCents * 0.12);
  const totalCents = subtotalCents + feesCents;
  return { subtotal: subtotalCents / 100, fees: feesCents / 100, total: totalCents / 100 };
}
