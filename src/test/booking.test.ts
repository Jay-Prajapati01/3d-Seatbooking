import { describe, expect, it } from "vitest";
import { AVAILABLE, BookingStore, HOLD_MS, MAX_SEATS, MINE, SOLD, priceBreakdown } from "@/lib/venue/booking";

const fresh = (n = 50) => {
  const s = new BookingStore(n, 0);
  s.status.fill(AVAILABLE);
  return s;
};

describe("booking rules", () => {
  it("starts a 10-minute hold on first selection", () => {
    const s = fresh();
    s.toggle(3, 1000);
    expect(s.holdExpires).toBe(1000 + HOLD_MS);
    expect(HOLD_MS).toBe(600_000);
    expect(s.status[3]).toBe(MINE);
  });
  it("refuses sold seats and caps the number held", () => {
    const s = fresh();
    s.status[0] = SOLD;
    expect(s.toggle(0, 0)).not.toBeNull();
    for (let i = 1; i <= MAX_SEATS; i++) expect(s.toggle(i, 0)).toBeNull();
    expect(s.toggle(MAX_SEATS + 1, 0)).not.toBeNull();
  });
  it("clears the hold when the last seat is released", () => {
    const s = fresh();
    s.toggle(2, 0);
    s.toggle(2, 0);
    expect(s.holdExpires).toBeNull();
  });
  it("adds 12% service fees", () => {
    expect(priceBreakdown([100, 50])).toEqual({ subtotal: 150, fees: 18, total: 168 });
  });
});
