import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, Box, Crosshair, Download, FilePlus2, FolderOpen, Hand, Info, MousePointer2, PenLine, Redo2, Ruler, Scaling, Undo2, Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useHistory } from "@/hooks/use-history";
import {
  BLOCK_DEFAULTS, BLOCK_TYPES, blankDoc, normDeg, rotateSection, buildSeats, checkUpload, checkUploadContent, makeBlock, makeSection, newId, parseDoc,
  type BlockType, type BlueprintDoc, type Pt,
} from "@/lib/venue/blueprint";
import { Editor2D, updateEl, type Tool } from "@/components/studio/Editor2D";
import { Preview3D } from "@/components/studio/Preview3D";
import { Inspector, Layers } from "@/components/studio/Panels";

const STORAGE_KEY = "tessera.studio.v1";

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
<rect width="100%" height="100%" fill="#f3efe4"/>
<rect x="100" y="80" width="1000" height="740" fill="none" stroke="#2c3440" stroke-width="8"/>
<rect x="430" y="300" width="340" height="300" fill="#d8cfb8" stroke="#2c3440" stroke-width="4"/>
<text x="600" y="460" text-anchor="middle" font-family="monospace" font-size="28" fill="#2c3440">STAGE</text>
<line x1="200" y1="760" x2="400" y2="760" stroke="#2c3440" stroke-width="4"/>
<text x="300" y="790" text-anchor="middle" font-family="monospace" font-size="18" fill="#2c3440">10 m</text>
</svg>`;

function sampleDoc(): BlueprintDoc {
  const d = blankDoc(60, 45);
  d.name = "Sample hall";
  d.background = { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SAMPLE_SVG)}`, w: 1200, h: 900, ppm: 20, opacity: 0.85, visible: true };
  d.focal = { x: 30, y: 22.5 };
  d.elements = [
    makeBlock("stage", 30, 22.5, { w: 17, d: 15 }),
    makeSection({ x: 21, y: 13.5 }, { x: 39, y: 13.5 }, "North", { tier: 0, rows: 14, bulge: -1.5 }),
    makeSection({ x: 21, y: 31.5 }, { x: 39, y: 31.5 }, "South", { rows: 14, bulge: 1.5 }),
    makeSection({ x: 20, y: 15 }, { x: 20, y: 30 }, "West", { tier: 2, rows: 12 }),
    makeSection({ x: 40, y: 15 }, { x: 40, y: 30 }, "East", { tier: 2, rows: 12 }),
  ];
  return d;
}

function mapDoc(): BlueprintDoc {
  const d = blankDoc(200, 140);
  d.name = "Festival site map";
  d.focal = { x: 100, y: 40 };
  d.elements = [
    makeBlock("field", 100, 75, { w: 180, d: 120, name: "Main lawn" }),
    makeBlock("stage", 100, 30, { w: 30, d: 14, h: 2, name: "Main stage" }),
    makeBlock("screen", 70, 26, { w: 8, d: 0.4, h: 7, elev: 2, name: "Screen L" }),
    makeBlock("screen", 130, 26, { w: 8, d: 0.4, h: 7, elev: 2, name: "Screen R" }),
    makeBlock("path", 100, 115, { w: 8, d: 50, name: "Entry road" }),
    makeBlock("building", 30, 120, { w: 26, d: 16, h: 8, name: "Food hall" }),
    makeBlock("building", 170, 120, { w: 22, d: 14, h: 6, name: "Merch" }),
    makeBlock("wall", 100, 140, { w: 200, d: 0.4, h: 3, name: "South fence" }),
    makeSection({ x: 75, y: 60 }, { x: 125, y: 60 }, "Grandstand", { rows: 18, riser: 0.45, tier: 0, bulge: 3 }),
  ];
  return d;
}

const TOOLS: { id: Tool; label: string; key: string; icon: typeof Ruler; hint: string }[] = [
  { id: "select", label: "Select & move", key: "V", icon: MousePointer2, hint: "Click to select. Drag to move. White dots resize/change ends, the amber diamond curves, the blue dot rotates (Shift = 15° steps, R key = 15°). Delete removes, Ctrl+D duplicates, arrows nudge." },
  { id: "pan", label: "Pan", key: "H", icon: Hand, hint: "Drag to move around the plan. Scroll to zoom. Alt+drag pans with any tool." },
  { id: "section", label: "Seating section", key: "S", icon: PenLine, hint: "Drag along the front edge of a seating block. Rows grow away from the focal point." },
  { id: "block", label: "Block / building", key: "B", icon: Box, hint: "Drag a rectangle (or click) to place a block. Use it for stages, buildings, walls, lawns and roads." },
  { id: "focal", label: "Focal point", key: "F", icon: Crosshair, hint: "Click the stage or pitch centre. Every seat turns to face it." },
  { id: "measure", label: "Measure", key: "M", icon: Ruler, hint: "Drag to measure any distance in metres." },
  { id: "calibrate", label: "Set scale", key: "C", icon: Scaling, hint: "Click both ends of a known distance on the plan image, then type its real length." },
];

export function VenueStudio() {
  const h = useHistory<BlueprintDoc>(sampleDoc);
  const { doc, commit, replace, checkpoint, undo, redo } = h;
  const [tool, setTool] = useState<Tool>("select");
  const [blockType, setBlockType] = useState<BlockType>("building");
  const [snap, setSnap] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [calib, setCalib] = useState<{ a: Pt; b: Pt | null } | null>(null);
  const [calibLen, setCalibLen] = useState("10");
  const [dialog, setDialog] = useState<null | "upload" | "new">(null);
  const [newSize, setNewSize] = useState({ w: "80", d: "60" });
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [tab, setTab] = useState("props");
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  // restore the last session, then autosave
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch { /* private browsing */ }
    const d = raw ? parseDoc(raw) : null;
    if (d) h.reset(d);
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
      } catch {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...doc, background: null }));
        } catch {
          /* storage full */
        }
      }
    }, 400);
    return () => clearTimeout(t);
  }, [doc]);

  const { seats, sectionIds } = useMemo(() => buildSeats(doc), [doc]);
  const el = doc.elements.find((e) => e.id === selected) ?? null;

  const del = (id: string | null = selected) => {
    if (!id) return;
    commit((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }));
    if (id === selected) setSelected(null);
  };
  const duplicate = () => {
    if (!el) return;
    const off = 2;
    const copy = el.kind === "section"
      ? { ...el, id: newId("s"), name: `${el.name} copy`, a: { x: el.a.x + off, y: el.a.y + off }, b: { x: el.b.x + off, y: el.b.y + off }, locked: false }
      : { ...el, id: newId("b"), name: `${el.name} copy`, x: el.x + off, y: el.y + off, locked: false };
    commit((d) => ({ ...d, elements: [...d.elements, copy] }));
    setSelected(copy.id);
  };

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicate();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        del();
      } else if (e.key === "Escape") {
        setSelected(null);
        setTool("select");
      } else if (e.key.startsWith("Arrow") && el && !el.locked) {
        e.preventDefault();
        const s = e.shiftKey ? 1 : 0.1;
        const dx = e.key === "ArrowLeft" ? -s : e.key === "ArrowRight" ? s : 0;
        const dy = e.key === "ArrowUp" ? -s : e.key === "ArrowDown" ? s : 0;
        commit((d) => updateEl(d, el.id, el.kind === "section"
          ? { a: { x: el.a.x + dx, y: el.a.y + dy }, b: { x: el.b.x + dx, y: el.b.y + dy } }
          : { x: el.x + dx, y: el.y + dy }));
      } else if (!mod && e.key.toLowerCase() === "r" && el && !el.locked) {
        e.preventDefault();
        const d = e.shiftKey ? -15 : 15;
        commit((doc) => updateEl(doc, el.id, el.kind === "section" ? rotateSection(el, d) : { rot: normDeg(el.rot + d) }));
      } else if (!mod) {
        const tt = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase());
        if (tt) setTool(tt.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, commit, selected, el, duplicate, del]);

  const onUpload = async (f: File | undefined) => {
    if (!f) return;
    const err = await checkUploadContent(f);
    if (err) {
      setUploadErr(err);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const im = new Image();
      im.onload = () => {
        const w = im.naturalWidth || 1200;
        const hh = im.naturalHeight || 900;
        if (Math.max(w, hh) < 600) toast("Low-resolution plan", { description: "Seats will be harder to place accurately. 1500 px or more works best." });
        // Create a useful editable cinema draft immediately. A raster plan does not
        // contain trustworthy dimensions or semantic labels, so this is a clearly
        // approximate seat layout over the image, ready for calibration and edits.
        const ppm = Math.max(w, hh) / 60;
        const width = Math.max(20, w / ppm);
        const depth = Math.max(20, hh / ppm);
        const focal = { x: width / 2, y: depth * 0.15 };
        const split = [0.36, 0.55, 0.75];
        const tiers = [0, 1, 2];
        const labels = ["Classic", "Prime", "Extra legroom"];
        const sections = split.flatMap((ratio, i) => {
          const y = depth * ratio;
          const halfSpan = width * (i === 2 ? 0.31 : 0.27);
          const aisleGap = width * 0.055;
          const rows = Math.max(2, Math.min(7, Math.round(depth * 0.09)));
          return [
            makeSection({ x: width / 2 - aisleGap - halfSpan, y }, { x: width / 2 - aisleGap, y }, `${labels[i]} left`, { rows, tier: tiers[i]!, spacing: i === 2 ? 0.62 : 0.54 }),
            makeSection({ x: width / 2 + aisleGap, y }, { x: width / 2 + aisleGap + halfSpan, y }, `${labels[i]} right`, { rows, tier: tiers[i]!, spacing: i === 2 ? 0.62 : 0.54 }),
          ];
        });
        const screen = makeBlock("screen", width / 2, depth * 0.09, { name: "Cinema screen (approx.)", w: width * 0.58, h: 6, d: 0.35 });
        commit((d) => ({
          ...d,
          name: f.name.replace(/\.[^.]+$/, "") || "Uploaded cinema plan",
          width,
          depth,
          focal,
          background: { url, w, h: hh, ppm, opacity: 0.72, visible: true },
          elements: [screen, ...sections],
        }));
        setDialog(null);
        setUploadErr(null);
        setCalib(null);
        setTool("select");
        toast.success("Cinema seating draft created", { description: "Classic, Prime, and Extra Legroom banks are split around a center aisle. Calibrate dimensions and adjust rows against the image." });
      };
      im.onerror = () => setUploadErr("That image couldn't be read. Try exporting it again as PNG.");
      im.src = url;
    };
    reader.readAsDataURL(f);
  };

  const applyCalib = () => {
    if (!calib?.b || !doc.background) return;
    const cur = Math.hypot(calib.b.x - calib.a.x, calib.b.y - calib.a.y);
    const real = Number(calibLen);
    if (!(real > 0) || cur <= 0) return;
    const ppm = (doc.background.ppm * cur) / real;
    const bg = doc.background;
    commit((d) => ({ ...d, background: { ...bg, ppm }, width: Math.max(10, Math.ceil(bg.w / ppm)), depth: Math.max(10, Math.ceil(bg.h / ppm)) }));
    setCalib(null);
    setTool("focal");
    toast.success(`Scale set: ${ppm.toFixed(1)} px per metre`, { description: "Next, click the stage or pitch centre." });
  };

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const ts = new Date().toISOString().slice(0, 10);
    a.download = `${doc.name.replace(/[^\w-]+/g, "-").toLowerCase() || "venue"}-${ts}.tessera.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importFile = (f: File | undefined) => {
    if (!f) return;
    f.text().then((t) => {
      const d = parseDoc(t);
      if (!d) {
        toast.error("That isn't a Venue Builder project file.");
        return;
      }
      commit(d);
      setSelected(null);
      toast.success(`Opened “${d.name}”`);
    });
  };

  const activeTool = TOOLS.find((t) => t.id === tool)!;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-dvh flex-col bg-background">
        {/* top bar */}
        <header className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1.5">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
            <Link to="/" aria-label="Home"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <h1 className="mr-2 truncate font-semibold">Cineview — Venue Builder</h1>
          <Button size="sm" variant="ghost" onClick={() => setDialog("new")}><FilePlus2 className="h-4 w-4" /> New</Button>
          <Button size="sm" variant="ghost" onClick={() => { setUploadErr(null); setDialog("upload"); }}><Upload className="h-4 w-4" /> Upload plan</Button>
          <Button size="sm" variant="ghost" onClick={() => importRef.current?.click()}><FolderOpen className="h-4 w-4" /> Open</Button>
          <Button size="sm" variant="ghost" onClick={exportFile}><Download className="h-4 w-4" /> Save file</Button>
          <input ref={importRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
          <span className="mx-1 h-5 w-px bg-border" />
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={undo} disabled={!h.canUndo} aria-label="Undo"><Undo2 className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={redo} disabled={!h.canRedo} aria-label="Redo"><Redo2 className="h-4 w-4" /></Button>
          <label className="ml-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={snap} onCheckedChange={setSnap} aria-label="Snap to grid" /> Snap 0.5 m
          </label>
          <span className="ml-auto hidden font-mono text-xs text-muted-foreground md:inline">
            {seats.length.toLocaleString()} seats · {sectionIds.length} sections · {doc.elements.length - sectionIds.length} blocks · autosaved
          </span>
        </header>

        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[3rem_minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-1">
          {/* tool rail */}
          <nav aria-label="Tools" className="row-start-1 flex gap-1 overflow-x-auto border-b border-border p-1 lg:flex-col lg:border-b-0 lg:border-r">
            {TOOLS.map((t) => (
              <Tooltip key={t.id}>
                <TooltipTrigger asChild>
                  <Button size="icon" variant={tool === t.id ? "default" : "ghost"} className="h-9 w-9 shrink-0" onClick={() => setTool(t.id)} aria-label={t.label} disabled={t.id === "calibrate" && !doc.background}>
                    <t.icon className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">{t.label} ({t.key})</TooltipContent>
              </Tooltip>
            ))}
          </nav>

          {/* 2D plan */}
          <section className="relative row-start-1 min-h-0 border-b border-border lg:border-b-0 lg:border-r" aria-label="Plan editor">
            <div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center gap-1 p-2">
              {tool === "block" && BLOCK_TYPES.map((b) => (
                <button key={b} type="button" onClick={() => setBlockType(b)} className={cn("rounded-md border px-2 py-0.5 text-xs backdrop-blur-md", blockType === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-panel")}>
                  {BLOCK_DEFAULTS[b].label}
                </button>
              ))}
            </div>
            <Editor2D
              doc={doc} tool={tool} blockType={blockType} snap={snap} selected={selected} onSelect={setSelected}
              commit={commit} replace={replace} checkpoint={checkpoint}
              calib={calib} onCalib={setCalib} onToolDone={() => setTool("select")}
            />
            <div className="pointer-events-none absolute bottom-2 left-2 right-28 rounded-md bg-panel px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-md">
              <span className="font-semibold text-foreground">{activeTool.label}:</span> {activeTool.hint}
            </div>
            {tool === "calibrate" && calib?.b && (
              <div className="absolute left-1/2 top-12 z-10 flex -translate-x-1/2 items-end gap-2 rounded-lg border border-border bg-panel p-2 backdrop-blur-md">
                <div className="space-y-1">
                  <Label htmlFor="calib-len" className="text-[11px]">Real length of that line (m)</Label>
                  <Input id="calib-len" type="number" min={0.1} step={0.1} value={calibLen} onChange={(e) => setCalibLen(e.target.value)} className="h-8 w-28" />
                </div>
                <Button size="sm" onClick={applyCalib}>Apply scale</Button>
              </div>
            )}
          </section>

          {/* right: 3D + panels */}
          <div className="row-start-2 grid min-h-0 grid-cols-2 lg:col-start-3 lg:row-start-1 lg:grid-cols-1 lg:grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <section className="min-h-0 border-r border-border lg:border-b lg:border-r-0" aria-label="Live 3D preview">
              <Preview3D doc={doc} seats={seats} sectionIds={sectionIds} selectedId={selected} />
            </section>
            <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-col">
              <TabsList className="m-2 mb-0 grid grid-cols-2">
                <TabsTrigger value="props">Properties</TabsTrigger>
                <TabsTrigger value="layers">Layers ({doc.elements.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="props" className="min-h-0 flex-1 overflow-y-auto p-3">
                <Inspector
                  doc={doc}
                  el={el}
                  onPatch={(patch) => el && commit((d) => updateEl(d, el.id, patch))}
                  onDocPatch={(patch) => commit((d) => ({ ...d, ...patch }))}
                  onDelete={() => del()}
                  onDuplicate={duplicate}
                />
              </TabsContent>
              <TabsContent value="layers" className="min-h-0 flex-1 overflow-y-auto p-2">
                <Layers
                  doc={doc}
                  selected={selected}
                  onSelect={(id) => { setSelected(id); setTool("select"); }}
                  onToggle={(id, key) => commit((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? { ...e, [key]: !e[key] } : e)) }))}
                  onDelete={(id) => del(id)}
                  onMove={(id, dir) => commit((d) => {
                    const i = d.elements.findIndex((e) => e.id === id);
                    const j = i + dir;
                    if (i < 0 || j < 0 || j >= d.elements.length) return d;
                    const els = [...d.elements];
                    [els[i], els[j]] = [els[j]!, els[i]!];
                    return { ...d, elements: els };
                  })}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* New project */}
        <Dialog open={dialog === "new"} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start a new venue</DialogTitle>
              <DialogDescription>Start from an empty site with exact measurements, or open a template.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="nw">Site width (m)</Label>
                <Input id="nw" type="number" min={5} value={newSize.w} onChange={(e) => setNewSize((s) => ({ ...s, w: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="nd">Site depth (m)</Label>
                <Input id="nd" type="number" min={5} value={newSize.d} onChange={(e) => setNewSize((s) => ({ ...s, d: e.target.value }))} />
              </div>
            </div>
            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => { commit(sampleDoc()); setSelected(null); setDialog(null); }}>Sample hall</Button>
                <Button variant="secondary" onClick={() => { commit(mapDoc()); setSelected(null); setDialog(null); }}>Site map</Button>
              </div>
              <Button onClick={() => {
                const w = Math.min(1000, Math.max(5, Number(newSize.w) || 80));
                const d = Math.min(1000, Math.max(5, Number(newSize.d) || 60));
                commit(blankDoc(w, d));
                setSelected(null);
                setTool("section");
                setDialog(null);
              }}>Create blank site</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Upload guide */}
        <Dialog open={dialog === "upload"} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Upload a floor plan</DialogTitle>
              <DialogDescription>Seat-map screenshots and floor plans can both be used as references. Uploading creates an editable cinema draft with price zones and a center aisle. Review dimensions and rows against your image.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border border-border p-3">
                <h3 className="mb-2 flex items-center gap-1.5 font-semibold"><Info className="h-4 w-4 text-primary" /> What works best</h3>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  <li><b className="text-foreground">Format:</b> PNG, JPG, WebP or SVG, up to 10 MB.</li>
                  <li><b className="text-foreground">Best references:</b> a top-down venue plan or clear cinema seat-map screenshot with visible rows and aisles.</li>
                  <li><b className="text-foreground">Scale:</b> include a scale bar or one known measurement (e.g. pitch length, stage width).</li>
                  <li><b className="text-foreground">Size:</b> at least 1500 px on the long side; crop to the venue's outer walls.</li>
                  <li><b className="text-foreground">Clarity:</b> light background with dark lines; seat blocks and the stage clearly marked.</li>
                </ul>
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>Upload a venue plan or cinema seat-map screenshot. CineView creates an editable starter seating layout.</li>
                <li>Set scale: click both ends of a known distance, type its real length.</li>
                <li>Click the stage or pitch centre (focal point).</li>
                <li>Trace each seating block's front edge with the Seating section tool, then fine-tune in Properties.</li>
              </ol>
              {uploadErr && <p role="alert" className="rounded-md bg-destructive px-3 py-2 text-destructive-foreground">{uploadErr}</p>}
            </div>
            <DialogFooter>
              <Button onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Choose plan image</Button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" data-testid="plan-file" onChange={(e) => { onUpload(e.target.files?.[0]); e.target.value = ""; }} />
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
