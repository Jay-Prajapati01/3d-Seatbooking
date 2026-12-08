import { useEffect, useRef, useState, type PointerEvent as RPE } from "react";
import { cn } from "@/lib/utils";
import {
  makeBlock, makeSection, normDeg, rotateSection, sectionFootprint, sectionLength,
  type BlockEl, type BlockType, type BlueprintDoc, type Element, type Pt, type SectionEl,
} from "@/lib/venue/blueprint";
import { frontCurve } from "@/lib/venue/generate";

export type Tool = "select" | "pan" | "section" | "block" | "focal" | "calibrate" | "measure";

type Drag =
  | { kind: "pan"; sx: number; sy: number; cx: number; cy: number }
  | { kind: "move"; id: string; start: Pt; orig: Element }
  | { kind: "handle"; id: string; handle: "a" | "b" | "bulge" }
  | { kind: "draw"; a: Pt; b: Pt }
  | { kind: "box"; a: Pt; b: Pt }
  | { kind: "focal" }
  | { kind: "rotate"; id: string; orig: Element; center: Pt; startAng: number }
  | { kind: "resize"; id: string; orig: BlockEl; sx: number; sy: number };

type Props = {
  doc: BlueprintDoc;
  tool: Tool;
  blockType: BlockType;
  snap: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  commit: (fn: (d: BlueprintDoc) => BlueprintDoc) => void;
  replace: (fn: (d: BlueprintDoc) => BlueprintDoc) => void;
  checkpoint: () => void;
  calib: { a: Pt; b: Pt | null } | null;
  onCalib: (c: { a: Pt; b: Pt | null }) => void;
  onToolDone: () => void;
};

const SNAP = 0.5;

export function updateEl(d: BlueprintDoc, id: string, patch: Partial<SectionEl> | Partial<BlockEl>): BlueprintDoc {
  return { ...d, elements: d.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as Element) : e)) };
}

/** 2D plan canvas in metres with zoom, pan, snapping, drawing and direct manipulation. */
export function Editor2D(p: Props) {
  const { doc } = p;
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [cam, setCam] = useState({ cx: doc.width / 2, cy: doc.depth / 2, zoom: 8 });
  const camRef = useRef(cam);
  camRef.current = cam;
  const drag = useRef<Drag | null>(null);
  const [live, setLive] = useState<Drag | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [measure, setMeasure] = useState<{ a: Pt; b: Pt } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 800, h: el.clientHeight || 600 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // fit the site whenever its size changes (new doc / template)
  useEffect(() => {
    const zoom = Math.min(size.w / (doc.width * 1.15), size.h / (doc.depth * 1.15));
    setCam({ cx: doc.width / 2, cy: doc.depth / 2, zoom: Math.max(0.5, zoom) });
  }, [doc.width, doc.depth, size.w, size.h]);

  const vw = size.w / cam.zoom;
  const vh = size.h / cam.zoom;
  const vx = cam.cx - vw / 2;
  const vy = cam.cy - vh / 2;

  // wheel zoom anchored at the cursor (native non-passive listener)
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const c = camRef.current;
      const r = el.getBoundingClientRect();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const next = Math.min(200, Math.max(0.3, c.zoom * Math.exp(-dy * 0.0015)));
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const wx = c.cx - r.width / 2 / c.zoom + px / c.zoom;
      const wy = c.cy - r.height / 2 / c.zoom + py / c.zoom;
      setCam({ zoom: next, cx: wx - px / next + r.width / 2 / next, cy: wy - py / next + r.height / 2 / next });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const toWorld = (e: { clientX: number; clientY: number }, snap = p.snap): Pt => {
    const r = svg.current!.getBoundingClientRect();
    const c = camRef.current;
    let x = c.cx - r.width / 2 / c.zoom + (e.clientX - r.left) / c.zoom;
    let y = c.cy - r.height / 2 / c.zoom + (e.clientY - r.top) / c.zoom;
    if (snap) {
      x = Math.round(x / SNAP) * SNAP;
      y = Math.round(y / SNAP) * SNAP;
    }
    return { x, y };
  };

  const start = (d: Drag, e: RPE<Element | SVGElement>) => {
    svg.current?.setPointerCapture(e.pointerId);
    drag.current = d;
    setLive(d);
  };

  const onDown = (e: RPE<SVGSVGElement>) => {
    const w = toWorld(e);
    if (p.tool === "pan" || e.button === 1 || (e.button === 0 && e.altKey)) {
      start({ kind: "pan", sx: e.clientX, sy: e.clientY, cx: cam.cx, cy: cam.cy }, e);
      return;
    }
    if (p.tool === "section") start({ kind: "draw", a: w, b: w }, e);
    else if (p.tool === "block") start({ kind: "box", a: w, b: w }, e);
    else if (p.tool === "focal") {
      p.checkpoint();
      p.replace((d) => ({ ...d, focal: w }));
      start({ kind: "focal" }, e);
    } else if (p.tool === "calibrate") {
      const raw = toWorld(e, false);
      if (!p.calib || p.calib.b) p.onCalib({ a: raw, b: null });
      else p.onCalib({ a: p.calib.a, b: raw });
    } else if (p.tool === "measure") {
      setMeasure({ a: w, b: w });
      start({ kind: "draw", a: w, b: w }, e);
    } else if (p.tool === "select") p.onSelect(null);
  };

  const onElDown = (el: Element, e: RPE<SVGElement>) => {
    if (p.tool !== "select") return;
    e.stopPropagation();
    p.onSelect(el.id);
    if (el.locked) return;
    p.checkpoint();
    start({ kind: "move", id: el.id, start: toWorld(e), orig: el }, e);
  };
  const onHandleDown = (el: SectionEl, handle: "a" | "b" | "bulge", e: RPE<SVGElement>) => {
    e.stopPropagation();
    if (el.locked) return;
    p.checkpoint();
    start({ kind: "handle", id: el.id, handle }, e);
  };

  const onRotateDown = (el: Element, center: Pt, e: RPE<SVGElement>) => {
    e.stopPropagation();
    if (el.locked) return;
    const w = toWorld(e, false);
    p.checkpoint();
    start({ kind: "rotate", id: el.id, orig: el, center, startAng: Math.atan2(w.y - center.y, w.x - center.x) }, e);
  };
  const onResizeDown = (el: BlockEl, sx: number, sy: number, e: RPE<SVGElement>) => {
    e.stopPropagation();
    if (el.locked) return;
    p.checkpoint();
    start({ kind: "resize", id: el.id, orig: el, sx, sy }, e);
  };

  const onMove = (e: RPE<SVGSVGElement>) => {
    const w = toWorld(e);
    setCursor(w);
    const d = drag.current;
    if (!d) return;
    if (d.kind === "pan") {
      setCam((c) => ({ ...c, cx: d.cx - (e.clientX - d.sx) / c.zoom, cy: d.cy - (e.clientY - d.sy) / c.zoom }));
    } else if (d.kind === "move") {
      const dx = w.x - d.start.x;
      const dy = w.y - d.start.y;
      const o = d.orig;
      p.replace((doc) =>
        updateEl(doc, d.id, o.kind === "section"
          ? { a: { x: o.a.x + dx, y: o.a.y + dy }, b: { x: o.b.x + dx, y: o.b.y + dy } }
          : { x: o.x + dx, y: o.y + dy }),
      );
    } else if (d.kind === "handle") {
      p.replace((doc) => {
        const s = doc.elements.find((x) => x.id === d.id);
        if (!s || s.kind !== "section") return doc;
        if (d.handle !== "bulge") return updateEl(doc, d.id, { [d.handle]: w });
        const L = sectionLength(s) || 1;
        const nx = -(s.b.y - s.a.y) / L;
        const ny = (s.b.x - s.a.x) / L;
        const mx = (s.a.x + s.b.x) / 2;
        const my = (s.a.y + s.b.y) / 2;
        const bulge = Math.round((((w.x - mx) * nx + (w.y - my) * ny) / 1) * 10) / 10;
        return updateEl(doc, d.id, { bulge });
      });
    } else if (d.kind === "draw" || d.kind === "box") {
      const n = { ...d, b: w };
      drag.current = n;
      setLive(n);
      if (p.tool === "measure") setMeasure({ a: d.a, b: w });
    } else if (d.kind === "rotate") {
      const raw = toWorld(e, false);
      let delta = ((Math.atan2(raw.y - d.center.y, raw.x - d.center.x) - d.startAng) * 180) / Math.PI;
      const step = e.shiftKey ? 15 : p.snap ? 5 : 0;
      if (step) delta = Math.round(delta / step) * step;
      const o = d.orig;
      p.replace((doc) => updateEl(doc, d.id, o.kind === "section" ? rotateSection(o, delta) : { rot: normDeg(o.rot + delta) }));
    } else if (d.kind === "resize") {
      const o = d.orig;
      const r = (o.rot * Math.PI) / 180;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      const dx = w.x - o.x;
      const dy = w.y - o.y;
      const qx = dx * cos + dy * sin;
      const qy = -dx * sin + dy * cos;
      const ox = (-d.sx * o.w) / 2;
      const oy = (-d.sy * o.d) / 2;
      const nw = Math.max(0.1, Math.abs(qx - ox));
      const nd = Math.max(0.1, Math.abs(qy - oy));
      const mx = (qx + ox) / 2;
      const my = (qy + oy) / 2;
      p.replace((doc) => updateEl(doc, d.id, {
        w: Math.round(nw * 100) / 100, d: Math.round(nd * 100) / 100,
        x: o.x + mx * cos - my * sin, y: o.y + mx * sin + my * cos,
      }));
    } else if (d.kind === "focal") {
      p.replace((doc) => ({ ...doc, focal: w }));
    }
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    setLive(null);
    if (!d) return;
    if (d.kind === "draw" && p.tool === "section") {
      if (Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) > 1.5) {
        const n = doc.elements.filter((e) => e.kind === "section").length + 1;
        const s = makeSection(d.a, d.b, `Section ${n}`);
        p.commit((doc) => ({ ...doc, elements: [...doc.elements, s] }));
        p.onSelect(s.id);
        p.onToolDone();
      }
    } else if (d.kind === "box") {
      const w = Math.abs(d.b.x - d.a.x);
      const h = Math.abs(d.b.y - d.a.y);
      const big = w > 0.4 || h > 0.4;
      const b = makeBlock(p.blockType, big ? (d.a.x + d.b.x) / 2 : d.a.x, big ? (d.a.y + d.b.y) / 2 : d.a.y, big ? { w: Math.max(0.2, w), d: Math.max(0.2, h) } : {});
      p.commit((doc) => ({ ...doc, elements: [...doc.elements, b] }));
      p.onSelect(b.id);
      p.onToolDone();
    }
  };

  const px = 1 / cam.zoom; // one screen pixel in metres
  const bg = doc.background;
  const grid = cam.zoom > 6 ? 1 : cam.zoom > 1.5 ? 5 : 10;

  return (
    <div ref={wrap} className="relative h-full w-full overflow-hidden bg-blueprint">
      <svg
        ref={svg}
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        className={cn("h-full w-full touch-none select-none", p.tool === "pan" ? "cursor-grab" : p.tool !== "select" && "cursor-crosshair")}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={() => setCursor(null)}
        data-testid="blueprint"
      >
        <defs>
          <pattern id="g-minor" width={grid} height={grid} patternUnits="userSpaceOnUse">
            <path d={`M ${grid} 0 L 0 0 0 ${grid}`} fill="none" stroke="var(--blueprint-line)" strokeWidth={px} />
          </pattern>
          <pattern id="g-major" width={grid * 10} height={grid * 10} patternUnits="userSpaceOnUse">
            <rect width={grid * 10} height={grid * 10} fill="url(#g-minor)" />
            <path d={`M ${grid * 10} 0 L 0 0 0 ${grid * 10}`} fill="none" stroke="var(--blueprint-line)" strokeWidth={px * 2} />
          </pattern>
        </defs>
        <rect x={vx} y={vy} width={vw} height={vh} fill="url(#g-major)" />
        {bg?.visible && (
          <image href={bg.url} x={0} y={0} width={bg.w / bg.ppm} height={bg.h / bg.ppm} opacity={bg.opacity} preserveAspectRatio="none" />
        )}
        <rect x={0} y={0} width={doc.width} height={doc.depth} fill="none" stroke="#e8edf3" strokeOpacity={0.6} strokeWidth={px * 1.5} strokeDasharray={`${px * 8} ${px * 5}`} />
        <text x={0} y={-px * 6} fontSize={px * 11} fill="#c9d4e0" fontFamily="monospace">{doc.width} m × {doc.depth} m site</text>

        {doc.elements.filter((e) => !e.hidden && e.kind === "block").map((el) => {
          const b = el as BlockEl;
          const sel = b.id === p.selected;
          return (
            <g key={b.id} transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`} onPointerDown={(e) => onElDown(b, e)} className={p.tool === "select" ? "cursor-move" : ""}>
              <rect x={-b.w / 2} y={-b.d / 2} width={b.w} height={b.d} fill={b.color} fillOpacity={0.75} stroke={sel ? "#fff" : "#1b2330"} strokeWidth={px * (sel ? 2.5 : 1)} />
              {Math.min(b.w, b.d) * cam.zoom > 30 && (
                <text textAnchor="middle" dominantBaseline="middle" fontSize={px * 11} fill="#10151c" fontFamily="monospace" pointerEvents="none">{b.name}</text>
              )}
            </g>
          );
        })}

        {doc.elements.filter((e) => !e.hidden && e.kind === "section").map((el) => {
          const s = el as SectionEl;
          const sel = s.id === p.selected;
          const color = doc.tiers[s.tier]?.color ?? "#999";
          const fp = sectionFootprint(s, doc.focal);
          const front = frontCurve([s.a.x, s.a.y], [s.b.x, s.b.y], s.bulge, 24);
          const L = sectionLength(s) || 1;
          const mx = (s.a.x + s.b.x) / 2 + (-(s.b.y - s.a.y) / L) * s.bulge;
          const my = (s.a.y + s.b.y) / 2 + ((s.b.x - s.a.x) / L) * s.bulge;
          return (
            <g key={s.id}>
              <g onPointerDown={(e) => onElDown(s, e)} className={p.tool === "select" ? "cursor-move" : ""}>
                <polygon points={fp.map((q) => `${q.x},${q.y}`).join(" ")} fill={color} fillOpacity={sel ? 0.5 : 0.3} stroke={color} strokeWidth={px} />
                <polyline points={front.map((q) => `${q[0]},${q[1]}`).join(" ")} fill="none" stroke={sel ? "#fff" : "#1b2330"} strokeWidth={px * 4} strokeLinecap="round" />
                {cam.zoom * L > 70 && (
                  <text x={mx} y={my} dy={-px * 8} textAnchor="middle" fontSize={px * 11} fill="#fff" fontFamily="monospace" pointerEvents="none">
                    {s.name} · {L.toFixed(1)} m
                  </text>
                )}
              </g>
              {sel && p.tool === "select" && !s.locked && (
                <>
                  {(["a", "b"] as const).map((h) => (
                    <circle key={h} cx={s[h].x} cy={s[h].y} r={px * 7} fill="#fff" stroke="#1b2330" strokeWidth={px * 2} className="cursor-pointer" onPointerDown={(e) => onHandleDown(s, h, e)} />
                  ))}
                  {(() => {
                    const c = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
                    const nx = -(s.b.y - s.a.y) / L;
                    const ny = (s.b.x - s.a.x) / L;
                    const sign = nx * (doc.focal.x - c.x) + ny * (doc.focal.y - c.y) > 0 ? 1 : -1;
                    const hx = c.x + nx * sign * px * 34;
                    const hy = c.y + ny * sign * px * 34;
                    return (
                      <>
                        <line x1={c.x} y1={c.y} x2={hx} y2={hy} stroke="#7fd1ff" strokeWidth={px * 1.5} strokeDasharray={`${px * 4} ${px * 3}`} />
                        <circle cx={hx} cy={hy} r={px * 7} fill="#7fd1ff" stroke="#1b2330" strokeWidth={px * 2} className="cursor-grab" onPointerDown={(e) => onRotateDown(s, c, e)} data-testid="rotate-handle" />
                      </>
                    );
                  })()}
                  <rect x={mx - px * 6} y={my - px * 6} width={px * 12} height={px * 12} fill="#e0a23a" stroke="#1b2330" strokeWidth={px * 2} transform={`rotate(45 ${mx} ${my})`} className="cursor-pointer" onPointerDown={(e) => onHandleDown(s, "bulge", e)} />
                </>
              )}
            </g>
          );
        })}

        {(() => {
          const b = doc.elements.find((e) => e.id === p.selected && e.kind === "block" && !e.hidden) as BlockEl | undefined;
          if (!b) return null;
          const sel = true;
          return (
            <g transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}>
              {sel && p.tool === "select" && !b.locked && (
                <>
                  <line x1={0} y1={-b.d / 2} x2={0} y2={-b.d / 2 - px * 26} stroke="#fff" strokeWidth={px * 1.5} />
                  <circle cx={0} cy={-b.d / 2 - px * 26} r={px * 7} fill="#7fd1ff" stroke="#1b2330" strokeWidth={px * 2} className="cursor-grab" onPointerDown={(e) => onRotateDown(b, { x: b.x, y: b.y }, e)} data-testid="rotate-handle" />
                  {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => (
                    <rect key={`${sx}${sy}`} x={(sx! * b.w) / 2 - px * 5} y={(sy! * b.d) / 2 - px * 5} width={px * 10} height={px * 10} fill="#fff" stroke="#1b2330" strokeWidth={px * 2} className="cursor-nwse-resize" onPointerDown={(e) => onResizeDown(b, sx!, sy!, e)} />
                  ))}
                </>
              )}
            </g>
          );
        })()}

        {live?.kind === "draw" && p.tool === "section" && (
          <line x1={live.a.x} y1={live.a.y} x2={live.b.x} y2={live.b.y} stroke="#e0a23a" strokeWidth={px * 4} strokeLinecap="round" />
        )}
        {live?.kind === "box" && (
          <rect x={Math.min(live.a.x, live.b.x)} y={Math.min(live.a.y, live.b.y)} width={Math.abs(live.b.x - live.a.x)} height={Math.abs(live.b.y - live.a.y)} fill="#e0a23a" fillOpacity={0.3} stroke="#e0a23a" strokeWidth={px * 2} />
        )}
        {measure && p.tool === "measure" && (
          <g stroke="#7fd1ff" fill="#7fd1ff">
            <line x1={measure.a.x} y1={measure.a.y} x2={measure.b.x} y2={measure.b.y} strokeWidth={px * 2} strokeDasharray={`${px * 6} ${px * 4}`} />
            <text x={measure.b.x} y={measure.b.y} dx={px * 8} fontSize={px * 12} stroke="none" fontFamily="monospace">
              {Math.hypot(measure.b.x - measure.a.x, measure.b.y - measure.a.y).toFixed(2)} m
            </text>
          </g>
        )}
        {p.calib && (
          <g stroke="#ff6b6b" fill="#ff6b6b">
            <circle cx={p.calib.a.x} cy={p.calib.a.y} r={px * 5} />
            {p.calib.b && (
              <>
                <line x1={p.calib.a.x} y1={p.calib.a.y} x2={p.calib.b.x} y2={p.calib.b.y} strokeWidth={px * 2} strokeDasharray={`${px * 6} ${px * 4}`} />
                <circle cx={p.calib.b.x} cy={p.calib.b.y} r={px * 5} />
              </>
            )}
          </g>
        )}
        <g transform={`translate(${doc.focal.x} ${doc.focal.y})`} stroke="#e0a23a" strokeWidth={px * 2} fill="none" pointerEvents="none">
          <circle r={px * 10} />
          <line x1={-px * 16} x2={px * 16} />
          <line y1={-px * 16} y2={px * 16} />
        </g>
      </svg>
      <div className="pointer-events-none absolute right-2 top-2 rounded-md bg-panel px-2 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur-md">
        {cursor ? `x ${cursor.x.toFixed(1)}  y ${cursor.y.toFixed(1)} m` : "—"} · grid {grid} m · {Math.round(cam.zoom * 100) / 100} px/m
      </div>
      <div className="absolute bottom-2 right-2 flex gap-1">
        <button type="button" className="rounded-md bg-panel px-2 py-1 text-xs backdrop-blur-md hover:bg-accent" onClick={() => setCam((c) => ({ ...c, zoom: Math.min(200, c.zoom * 1.25) }))} aria-label="Zoom in">+</button>
        <button type="button" className="rounded-md bg-panel px-2 py-1 text-xs backdrop-blur-md hover:bg-accent" onClick={() => setCam((c) => ({ ...c, zoom: Math.max(0.3, c.zoom / 1.25) }))} aria-label="Zoom out">−</button>
        <button
          type="button"
          className="rounded-md bg-panel px-2 py-1 text-xs backdrop-blur-md hover:bg-accent"
          onClick={() => setCam({ cx: doc.width / 2, cy: doc.depth / 2, zoom: Math.min(size.w / (doc.width * 1.15), size.h / (doc.depth * 1.15)) })}
        >
          Fit
        </button>
      </div>
    </div>
  );
}
