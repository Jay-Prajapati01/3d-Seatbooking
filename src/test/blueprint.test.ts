import { describe, expect, it } from "vitest";
import { blankDoc, buildSeats, checkUpload, makeSection, parseDoc } from "@/lib/venue/blueprint";

describe("blueprint rules", () => {
  it("fills a straight 10 m section with seats per row at the chosen width", () => {
    const d = blankDoc(40, 40);
    d.elements = [makeSection({ x: 15, y: 10 }, { x: 25, y: 10 }, "A", { rows: 3, spacing: 0.5 })];
    const { seats } = buildSeats(d);
    expect(seats.length).toBe(60);
    expect(Math.max(...seats.map((s) => s.row))).toBe(3);
  });
  it("skips hidden sections", () => {
    const d = blankDoc();
    d.elements = [makeSection({ x: 0, y: 0 }, { x: 10, y: 0 }, "A", { hidden: true })];
    expect(buildSeats(d).seats.length).toBe(0);
  });
  it("accepts only PNG/JPG/WebP/SVG up to 10 MB", () => {
    expect(checkUpload({ type: "image/png", size: 1000 })).toBeNull();
    expect(checkUpload({ type: "application/pdf", size: 1000 })).not.toBeNull();
    expect(checkUpload({ type: "image/jpeg", size: 11 * 1024 * 1024 })).not.toBeNull();
  });
  it("round-trips a saved project and rejects other files", () => {
    const d = blankDoc(50, 30);
    expect(parseDoc(JSON.stringify(d))?.width).toBe(50);
    expect(parseDoc("{\"hello\":1}")).toBeNull();
  });
});

import { rotateSection, sectionAngle, normDeg } from "@/lib/venue/blueprint";
describe("rotation", () => {
  it("rotates a section 90° about its midpoint keeping its length", () => {
    const s = makeSection({ x: 0, y: 0 }, { x: 10, y: 0 }, "A");
    const r = { ...s, ...rotateSection(s, 90) };
    expect(Math.round(sectionAngle(r))).toBe(90);
    expect(r.a.x).toBeCloseTo(5);
    expect(Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y)).toBeCloseTo(10);
  });
  it("keeps angles within -180..180", () => {
    expect(normDeg(270)).toBe(-90);
    expect(normDeg(-190)).toBe(170);
  });
});
