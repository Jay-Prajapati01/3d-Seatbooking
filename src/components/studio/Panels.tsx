import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, FlipHorizontal2, FlipVertical2, Lock, RotateCcw, RotateCw, Trash2, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { BLOCK_DEFAULTS, BLOCK_TYPES, mirrorAbout, normDeg, rotateAbout, rotateSection, sectionAngle, sectionLength, type BlockEl, type BlueprintDoc, type Element, type SectionEl } from "@/lib/venue/blueprint";

/** Number box that commits on blur or Enter, so typing doesn't flood undo history. */
export function NumField({ label, value, onCommit, step = 0.1, min, max, unit }: {
  label: string; value: number; onCommit: (v: number) => void; step?: number; min?: number; max?: number; unit?: string;
}) {
  const [s, setS] = useState(String(value));
  useEffect(() => setS(String(Math.round(value * 1000) / 1000)), [value]);
  const done = () => {
    let v = Number(s);
    if (!Number.isFinite(v)) return setS(String(value));
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    if (v !== value) onCommit(v);
    else setS(String(value));
  };
  const id = `f-${label.replace(/\W+/g, "-")}`;
  return (
    <div className="min-w-0 space-y-1">
      <Label htmlFor={id} className="text-[11px] text-muted-foreground">{label}{unit ? ` (${unit})` : ""}</Label>
      <Input id={id} type="number" step={step} value={s} onChange={(e) => setS(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Enter" && done()} className="h-8 font-mono text-xs" />
    </div>
  );
}

export function Inspector({ doc, el, onPatch, onDocPatch, onDelete, onDuplicate }: {
  doc: BlueprintDoc;
  el: Element | null;
  onPatch: (patch: Partial<SectionEl> | Partial<BlockEl>) => void;
  onDocPatch: (patch: Partial<BlueprintDoc>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const transform = el && (
    <div className="space-y-2 rounded-lg border border-border p-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Transform</div>
      <div className="flex flex-wrap gap-1">
        {[-90, -15, 15, 90].map((d) => (
          <Button key={d} size="sm" variant="secondary" className="h-7 px-2 text-xs" aria-label={`Rotate ${d > 0 ? "+" : ""}${d}°`}
            onClick={() => onPatch(el.kind === "section" ? rotateSection(el, d) : { rot: normDeg(el.rot + d) })}>
            {d < 0 ? <RotateCcw className="h-3 w-3" /> : <RotateCw className="h-3 w-3" />} {Math.abs(d)}°
          </Button>
        ))}
        <Button size="sm" variant="secondary" className="h-7 px-2 text-xs" aria-label="Mirror left-right" onClick={() => onPatch(mirrorAbout(el, doc.focal, "x"))}><FlipHorizontal2 className="h-3 w-3" /></Button>
        <Button size="sm" variant="secondary" className="h-7 px-2 text-xs" aria-label="Mirror top-bottom" onClick={() => onPatch(mirrorAbout(el, doc.focal, "y"))}><FlipVertical2 className="h-3 w-3" /></Button>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onPatch(rotateAbout(el, doc.focal, -15))}>Orbit stage −15°</Button>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onPatch(rotateAbout(el, doc.focal, 15))}>Orbit stage +15°</Button>
      </div>
      <p className="text-[10px] text-muted-foreground">Or drag the blue dot on the plan. Hold Shift for 15° steps. R / Shift+R rotates 15°.</p>
    </div>
  );
  if (!el) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Venue</h3>
        <div className="space-y-1">
          <Label htmlFor="vname" className="text-[11px] text-muted-foreground">Name</Label>
          <Input id="vname" value={doc.name} onChange={(e) => onDocPatch({ name: e.target.value })} className="h-8" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Site width" unit="m" value={doc.width} min={5} max={1000} step={1} onCommit={(v) => onDocPatch({ width: v })} />
          <NumField label="Site depth" unit="m" value={doc.depth} min={5} max={1000} step={1} onCommit={(v) => onDocPatch({ depth: v })} />
          <NumField label="Focal x" unit="m" value={doc.focal.x} onCommit={(v) => onDocPatch({ focal: { ...doc.focal, x: v } })} />
          <NumField label="Focal y" unit="m" value={doc.focal.y} onCommit={(v) => onDocPatch({ focal: { ...doc.focal, y: v } })} />
        </div>
        <h3 className="pt-1 text-sm font-semibold">Price tiers</h3>
        {doc.tiers.map((t, i) => (
          <div key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_5rem] items-end gap-2">
            <input type="color" aria-label={`${t.name} colour`} value={t.color} onChange={(e) => onDocPatch({ tiers: doc.tiers.map((x, k) => (k === i ? { ...x, color: e.target.value } : x)) })} className="mb-1 h-6 w-6 cursor-pointer rounded border-0 bg-transparent" />
            <Input aria-label={`Tier ${i + 1} name`} value={t.name} onChange={(e) => onDocPatch({ tiers: doc.tiers.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} className="h-8" />
            <NumField label="Price" unit="$" value={t.price} min={0} step={1} onCommit={(v) => onDocPatch({ tiers: doc.tiers.map((x, k) => (k === i ? { ...x, price: v } : x)) })} />
          </div>
        ))}
        {doc.background && (
          <>
            <h3 className="pt-1 text-sm font-semibold">Plan image</h3>
            <div className="grid grid-cols-2 gap-2">
              <NumField label="Pixels per metre" value={doc.background.ppm} min={0.1} step={0.5} onCommit={(v) => onDocPatch({ background: { ...doc.background!, ppm: v } })} />
              <NumField label="Opacity" value={doc.background.opacity} min={0} max={1} step={0.1} onCommit={(v) => onDocPatch({ background: { ...doc.background!, opacity: v } })} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => onDocPatch({ background: { ...doc.background!, visible: !doc.background!.visible } })}>
                {doc.background.visible ? "Hide image" : "Show image"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onDocPatch({ background: null })}>Remove image</Button>
            </div>
          </>
        )}
        <p className="text-xs text-muted-foreground">Select something on the plan to edit it.</p>
      </div>
    );
  }

  const head = (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
      <div className="min-w-0 space-y-1">
        <Label htmlFor="ename" className="text-[11px] text-muted-foreground">{el.kind === "section" ? "Seating section" : "Block"}</Label>
        <Input id="ename" value={el.name} onChange={(e) => onPatch({ name: e.target.value })} className="h-8" />
      </div>
      <div className="flex gap-1">
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicate" onClick={onDuplicate}><Copy className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Delete selected" onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>
      </div>
    </div>
  );

  if (el.kind === "section") {
    const L = sectionLength(el);
    return (
      <div className="space-y-3">
        {head}
        <p className="font-mono text-[11px] text-muted-foreground">
          Front {L.toFixed(2)} m · angle {((Math.atan2(el.b.y - el.a.y, el.b.x - el.a.x) * 180) / Math.PI).toFixed(1)}° · ~{Math.floor(L / el.spacing) * el.rows} seats
        </p>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Start x" unit="m" value={el.a.x} onCommit={(v) => onPatch({ a: { ...el.a, x: v } })} />
          <NumField label="Start y" unit="m" value={el.a.y} onCommit={(v) => onPatch({ a: { ...el.a, y: v } })} />
          <NumField label="End x" unit="m" value={el.b.x} onCommit={(v) => onPatch({ b: { ...el.b, x: v } })} />
          <NumField label="End y" unit="m" value={el.b.y} onCommit={(v) => onPatch({ b: { ...el.b, y: v } })} />
          <NumField label="Length" unit="m" value={Math.round(L * 100) / 100} min={1} onCommit={(v) => {
            const k = v / (L || 1);
            onPatch({ b: { x: el.a.x + (el.b.x - el.a.x) * k, y: el.a.y + (el.b.y - el.a.y) * k } });
          }} />
          <NumField label="Angle" unit="°" value={Math.round(sectionAngle(el) * 10) / 10} step={1} onCommit={(v) => onPatch(rotateSection(el, v - sectionAngle(el)))} />
          <NumField label="Curve" unit="m" value={el.bulge} step={0.5} onCommit={(v) => onPatch({ bulge: v })} />
          <NumField label="Rows" value={el.rows} min={1} max={80} step={1} onCommit={(v) => onPatch({ rows: Math.round(v) })} />
          <NumField label="Row depth" unit="m" value={el.rowDepth} min={0.6} max={2} step={0.05} onCommit={(v) => onPatch({ rowDepth: v })} />
          <NumField label="Riser height" unit="m" value={el.riser} min={0} max={1.5} step={0.02} onCommit={(v) => onPatch({ riser: v })} />
          <NumField label="Base elevation" unit="m" value={el.baseElev} min={0} max={80} step={0.2} onCommit={(v) => onPatch({ baseElev: v })} />
          <NumField label="Seat width" unit="m" value={el.spacing} min={0.4} max={1} step={0.01} onCommit={(v) => onPatch({ spacing: v })} />
          <div className="flex items-end">
            <Button size="sm" variant="secondary" className="h-8 w-full text-xs" onClick={() => onPatch({ flip: !el.flip })}>
              {el.flip ? "Rows grow outward" : "Flip rows side"}
            </Button>
          </div>
        </div>
        {transform}
        <div className="flex gap-1">
          {doc.tiers.map((t, i) => (
            <button key={t.id} type="button" onClick={() => onPatch({ tier: i })} className={cn("min-w-0 flex-1 truncate rounded-md border px-1 py-1 text-xs", el.tier === i ? "border-foreground" : "border-border text-muted-foreground")}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
              {t.name}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {head}
      <div className="flex flex-wrap gap-1">
        {BLOCK_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => onPatch({ type: t, color: BLOCK_DEFAULTS[t].color })} className={cn("rounded-md border px-2 py-0.5 text-xs", el.type === t ? "border-foreground" : "border-border text-muted-foreground")}>
            {BLOCK_DEFAULTS[t].label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <NumField label="Centre x" unit="m" value={el.x} onCommit={(v) => onPatch({ x: v })} />
        <NumField label="Centre y" unit="m" value={el.y} onCommit={(v) => onPatch({ y: v })} />
        <NumField label="Width" unit="m" value={el.w} min={0.05} onCommit={(v) => onPatch({ w: v })} />
        <NumField label="Depth" unit="m" value={el.d} min={0.05} onCommit={(v) => onPatch({ d: v })} />
        <NumField label="Height" unit="m" value={el.h} min={0} step={0.5} onCommit={(v) => onPatch({ h: v })} />
        <NumField label="Elevation" unit="m" value={el.elev} min={0} step={0.5} onCommit={(v) => onPatch({ elev: v })} />
        <NumField label="Rotation" unit="°" value={el.rot} step={5} onCommit={(v) => onPatch({ rot: normDeg(v) })} />
        <div className="space-y-1">
          <Label htmlFor="bcolor" className="text-[11px] text-muted-foreground">Colour</Label>
          <input id="bcolor" type="color" value={el.color} onChange={(e) => onPatch({ color: e.target.value })} className="h-8 w-full cursor-pointer rounded border border-input bg-transparent" />
        </div>
      </div>
      {transform}
    </div>
  );
}

export function Layers({ doc, selected, onSelect, onToggle, onDelete, onMove }: {
  doc: BlueprintDoc;
  selected: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string, key: "hidden" | "locked") => void;
  onDelete: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
}) {
  if (!doc.elements.length) return <p className="text-xs text-muted-foreground">Nothing drawn yet. Pick a tool on the left and draw on the plan.</p>;
  return (
    <ul className="space-y-1">
      {[...doc.elements].reverse().map((e) => (
        <li key={e.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 rounded-md px-2 py-1", e.id === selected ? "bg-accent" : "hover:bg-accent/60")}>
          <button type="button" onClick={() => onSelect(e.id)} className="min-w-0 text-left">
            <div className={cn("truncate text-sm", e.hidden && "text-muted-foreground line-through")}>{e.name}</div>
            <div className="truncate font-mono text-[10px] text-muted-foreground">
              {e.kind === "section" ? `${e.rows} rows · ${sectionLength(e).toFixed(1)} m` : `${BLOCK_DEFAULTS[e.type].label} · ${e.w}×${e.d}×${e.h} m`}
            </div>
          </button>
          <div className="flex shrink-0">
            <button type="button" aria-label="Move up" onClick={() => onMove(e.id, 1)} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground">↑</button>
            <button type="button" aria-label="Move down" onClick={() => onMove(e.id, -1)} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground">↓</button>
            <button type="button" aria-label={e.hidden ? `Show ${e.name}` : `Hide ${e.name}`} onClick={() => onToggle(e.id, "hidden")} className="rounded p-1 text-muted-foreground hover:text-foreground">
              {e.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            <button type="button" aria-label={e.locked ? `Unlock ${e.name}` : `Lock ${e.name}`} onClick={() => onToggle(e.id, "locked")} className="rounded p-1 text-muted-foreground hover:text-foreground">
              {e.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            </button>
            <button type="button" aria-label={`Delete ${e.name}`} onClick={() => onDelete(e.id)} className="rounded p-1 text-muted-foreground hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
