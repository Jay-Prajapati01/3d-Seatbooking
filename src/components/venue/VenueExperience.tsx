import { Component, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ErrorInfo, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Canvas } from "@react-three/fiber";
import { ArrowLeft, Eye, Moon, Orbit, Radio, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SeatField } from "./SeatField";
import { CameraRig } from "./CameraRig";
import { AmphitheaterScene, ArenaScene, CinemaRoomScene, StadiumScene, TheaterScene, type Lighting } from "./Scenes";
import { SelectionTray, type TrayItem } from "./SelectionTray";
import { AVAILABLE, BookingStore, HELD, MINE, SOLD, mulberry32 } from "@/lib/venue/booking";
import type { VenueLayout } from "@/lib/venue/types";

class CanvasErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override componentDidCatch(error: Error, info: ErrorInfo) { console.error("3D render failed:", error, info); }
  override render() {
    if (this.state.error) return (
      <div className="flex h-full items-center justify-center bg-background p-8 text-center">
        <div>
          <p className="text-lg font-semibold">3D view could not load</p>
          <p className="mt-2 text-sm text-muted-foreground">{this.state.error.message}</p>
          <Button className="mt-4" onClick={() => this.setState({ error: null })}>Try again</Button>
        </div>
      </div>
    );
    return this.props.children;
  }
}

export function seatLabel(v: VenueLayout, i: number) {
  const s = v.seats[i];
  if (!s) return "";
  const row = v.id === "cineview-cinema" ? String.fromCharCode(64 + s.row) : String(s.row);
  return `Row ${row} · Seat ${s.num}`;
}

export function VenueExperience({ venue }: { venue: VenueLayout }) {
  const isCinema = venue.id === "cineview-cinema";
  const store = useMemo(() => new BookingStore(venue.seats.length, isCinema ? 0.48 : 0.34, venue.id.length * 31), [venue, isCinema]);
  useEffect(() => () => store.destroy(), [store]);
  const version = useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [mode, setMode] = useState<"orbit" | "pov">("orbit");
  const [lighting, setLighting] = useState<Lighting>("day");
  const [now, setNow] = useState(() => Date.now());
  const [ready, setReady] = useState(false);
  const [zoomSection, setZoomSection] = useState<number | null>(null);
  const [flyTo, setFlyTo] = useState<{ key: number; position: [number, number, number]; target: [number, number, number] } | null>(null);

  // seat indices per section, and a camera spot in front of each section looking at it
  const sectionSeats = useMemo(() => {
    const m = new Map<number, number[]>();
    venue.seats.forEach((s, i) => {
      const a = m.get(s.section);
      if (a) a.push(i);
      else m.set(s.section, [i]);
    });
    return m;
  }, [venue]);
  const zoomTo = useCallback(
    (sec: number) => {
      const idx = sectionSeats.get(sec) ?? [];
      if (!idx.length) return;
      let x = 0, y = 0, z = 0;
      for (const i of idx) {
        const s = venue.seats[i]!;
        x += s.x; y += s.y; z += s.z;
      }
      x /= idx.length; y /= idx.length; z /= idx.length;
      let dx = venue.focal[0] - x;
      let dz = venue.focal[2] - z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const back = Math.min(22, len * 0.8);
      setMode("orbit");
      setZoomSection(sec);
      setFlyTo({ key: Date.now(), position: [x + dx * back, y + 9, z + dz * back], target: [x, y, z] });
    },
    [sectionSeats, venue],
  );
  // fly close to a group of seats (a row or a single seat)
  const flyToSeats = useCallback(
    (idx: number[]) => {
      if (!idx.length) return;
      let x = 0, y = 0, z = 0;
      for (const i of idx) {
        const s = venue.seats[i]!;
        x += s.x; y += s.y; z += s.z;
      }
      x /= idx.length; y /= idx.length; z /= idx.length;
      let dx = venue.focal[0] - x;
      let dz = venue.focal[2] - z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const back = idx.length > 1 ? 9 : 5;
      setMode("orbit");
      setFlyTo({ key: Date.now(), position: [x + dx * back, y + back * 0.6, z + dz * back], target: [x, y, z] });
    },
    [venue],
  );
  const resetView = () => {
    setZoomSection(null);
    setMode("orbit");
    setFlyTo({ key: Date.now(), position: venue.camera.position, target: venue.camera.target });
  };

  const sectionLabel = useCallback((i: number) => `Section ${venue.sections[venue.seats[i]?.section ?? 0] ?? ""}`, [venue]);

  // simulated other guests (pauses on tab hidden)
  useEffect(() => {
    if (isCinema) return;
    const rnd = mulberry32(99);
    return store.startSimulation(rnd, sectionLabel, 1400);
  }, [store, sectionLabel, isCinema]);

  // hold timer
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (store.holdExpires !== null && now >= store.holdExpires) {
      store.releaseAll();
      setMode("orbit");
      toast.error("Your hold expired", { description: "The seats went back on sale." });
    }
  }, [now, store]);

  const pick = useCallback(
    (i: number) => {
      const sec = venue.seats[i]?.section;
      // first click on a section flies in; clicks inside the zoomed section pick seats
      if (sec !== undefined && sec !== zoomSection && mode === "orbit") {
        zoomTo(sec);
        setFocused(i);
        return;
      }
      const reason = store.toggle(i, Date.now());
      if (reason) toast(reason);
      setNow(Date.now());
      setFocused(i);
    },
    [store, venue, zoomSection, mode, zoomTo],
  );

  const counts = useMemo(() => {
    const c = [0, 0, 0, 0];
    for (const st of store.status) c[st] = (c[st] ?? 0) + 1;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, version]);

  const items: TrayItem[] = store.selected.map((idx) => {
    const s = venue.seats[idx]!;
    const t = venue.tiers[s.tier]!;
    return { idx, label: seatLabel(venue, idx), tierName: t.name, price: t.price, color: t.color };
  });
  const remaining = store.holdExpires !== null ? store.holdExpires - now : null;
  const focusSeat = focused !== null ? (venue.seats[focused] ?? null) : null;
  const info = hovered ?? focused;
  const infoSeat = info !== null ? venue.seats[info] : undefined;
  const infoStatus = info !== null ? store.status[info] : undefined;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background" data-scene-ready={ready ? "" : undefined}>
      <CanvasErrorBoundary>
      <Canvas
        className="touch-none"
        camera={{ fov: 50, near: 0.1, far: 1200, position: venue.camera.position }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        onCreated={() => requestAnimationFrame(() => setReady(true))}
      >
        {venue.kind === "stadium" && <StadiumScene lighting={lighting} />}
        {isCinema ? <CinemaRoomScene /> : venue.kind === "theater" ? <TheaterScene /> : null}
        {venue.kind === "arena" && <ArenaScene />}
        {venue.kind === "amphitheater" && <AmphitheaterScene />}
        <SeatField
          seats={venue.seats}
          tiers={venue.tiers}
          spacing={venue.spacing}
          status={store.status}
          version={version}
          hovered={hovered}
          focused={focused}
          onHover={setHovered}
          onPick={pick}
          riserColor={isCinema ? "#454957" : venue.kind === "theater" ? "#3a2a22" : venue.kind === "stadium" && lighting === "night" ? "#4d5160" : "#8f8a80"}
        />
        <CameraRig mode={mode} seat={focusSeat} focal={venue.focal} home={venue.camera} flyTo={flyTo} maxDistance={isCinema ? 75 : 320} />
      </Canvas>
      </CanvasErrorBoundary>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3 rounded-xl border border-border bg-panel px-3 py-2 backdrop-blur-md">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
            <Link to="/" aria-label="All venues"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold sm:text-base">{venue.name}</h1>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
              {venue.seats.length.toLocaleString()} seats · {(counts[AVAILABLE] ?? 0).toLocaleString()} {isCinema ? "demo open" : "open"}
            </p>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-border bg-panel p-1.5 backdrop-blur-md">
          <Button size="sm" variant={mode === "orbit" && zoomSection === null ? "default" : "ghost"} onClick={resetView}>
            <Orbit className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
          <Button size="sm" variant={mode === "pov" ? "default" : "ghost"} disabled={focused === null && store.selected.length === 0} onClick={() => {
            if (store.selected.length && (focused === null || !store.selected.includes(focused))) setFocused(store.selected[0] ?? null);
            setMode("pov");
          }}>
            <Eye className="h-4 w-4" /> <span className="hidden sm:inline">View from seat</span>
          </Button>
          {venue.kind === "stadium" && (
            <Button size="sm" variant="ghost" onClick={() => setLighting((l) => (l === "day" ? "night" : "day"))} aria-label="Toggle day or night lighting">
              {lighting === "day" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </div>

      {/* left column: legend + live feed */}
      <div className="pointer-events-none absolute left-3 top-24 hidden w-60 flex-col gap-3 md:flex">
        <div className="pointer-events-auto rounded-xl border border-border bg-panel p-3 backdrop-blur-md">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price tiers</h2>
          <ul className="space-y-1.5 text-sm">
            {venue.tiers.map((t) => (
              <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: t.color }} />
                <span className="truncate">{t.name}</span>
                <span className="font-mono text-xs">${t.price}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-3 gap-1 border-t border-border pt-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-foreground" />Yours</span>
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-muted-foreground" />Held</span>
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-secondary ring-1 ring-border" />Sold</span>
          </div>
        </div>
        {!isCinema && <div className="pointer-events-auto rounded-xl border border-border bg-panel p-3 backdrop-blur-md">
          <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Radio className="h-3.5 w-3.5 text-success" /> Live · {(counts[HELD] ?? 0).toLocaleString()} on hold
          </h2>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {store.activity.length === 0 && <li>Watching for activity…</li>}
            {store.activity.map((a) => <li key={a.id} className="animate-in fade-in">{a.text}</li>)}
          </ul>
        </div>}
      </div>

      {zoomSection !== null && mode === "orbit" && (
        <SectionPanel
          venue={venue}
          section={zoomSection}
          seats={sectionSeats.get(zoomSection) ?? []}
          status={store.status}
          version={version}
          onPick={(i) => {
            pick(i);
            flyToSeats([i]);
          }}
          onRow={flyToSeats}
          onHover={setHovered}
          onClose={resetView}
        />
      )}

      {/* seat info + POV hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 sm:flex-row sm:items-end sm:justify-between sm:p-4">
        <div className="pointer-events-auto max-w-full">
          {infoSeat ? (
            <div className="rounded-xl border border-border bg-panel px-4 py-2.5 backdrop-blur-md">
              <div className="text-sm font-semibold">{seatLabel(venue, info!)}</div>
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <span>{venue.tiers[infoSeat.tier]?.name}</span>·<span>${venue.tiers[infoSeat.tier]?.price}</span>·
                <span>
                  {infoStatus === SOLD ? "Sold" : infoStatus === HELD ? "On hold" : infoStatus === MINE ? "In your cart" : "Available"}
                </span>
              </div>
              {mode === "pov" && <div className="mt-1 text-xs text-muted-foreground">Drag to look around · scroll or pinch to zoom</div>}
              {mode === "pov" && store.selected.length > 1 && focused !== null && (() => {
                const list = store.selected;
                const at = Math.max(0, list.indexOf(focused));
                const go = (d: number) => setFocused(list[(at + d + list.length) % list.length] ?? focused);
                return (
                  <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => go(-1)} aria-label="Previous selected seat">‹ Prev</Button>
                    <span className="text-center font-mono text-xs">Seat {at + 1} of {list.length}</span>
                    <Button size="sm" variant="secondary" onClick={() => go(1)} aria-label="Next selected seat">Next ›</Button>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-panel px-4 py-2.5 text-xs text-muted-foreground backdrop-blur-md">
              {zoomSection === null ? "Tap any section to fly in · drag to orbit · scroll to zoom" : "Tap a seat to hold it · tap another section to move there"}
            </div>
          )}
        </div>
        <SelectionTray
          items={items}
          remaining={remaining}
          onRemove={(i) => store.toggle(i, Date.now())}
          onClear={() => {
            store.releaseAll();
            setMode("orbit");
          }}
          onView={(i) => {
            setFocused(i);
            setMode("pov");
          }}
          onCheckout={() => {
            const n = store.selected.length;
            store.confirm();
            setMode("orbit");
            toast.success(`${n} seat${n > 1 ? "s" : ""} booked`, { description: "Demo booking — no payment taken." });
          }}
        />
      </div>
    </div>
  );
}

function SectionPanel({
  venue, section, seats, status, version, onPick, onRow, onHover, onClose,
}: {
  onRow: (idx: number[]) => void;
  venue: VenueLayout;
  section: number;
  seats: number[];
  status: Uint8Array;
  version: number;
  onPick: (i: number) => void;
  onHover: (i: number | null) => void;
  onClose: () => void;
}) {
  const rows = useMemo(() => {
    const m = new Map<number, number[]>();
    for (const i of seats) {
      const r = venue.seats[i]!.row;
      const a = m.get(r);
      if (a) a.push(i);
      else m.set(r, [i]);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [seats, venue]);
  const [showAll, setShowAll] = useState(false);
  const MAX_VISIBLE = 30;
  const visibleRows = showAll ? rows : rows.slice(0, MAX_VISIBLE);
  const open = seats.filter((i) => status[i] === AVAILABLE).length;
  void version;
  const tierIds = [...new Set(seats.map((i) => venue.seats[i]!.tier))];
  return (
    <div className="pointer-events-auto absolute right-3 top-20 flex max-h-[45vh] w-[calc(100%-1.5rem)] flex-col rounded-xl border border-border bg-panel backdrop-blur-md sm:top-24 sm:max-h-[60vh] sm:w-80">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 border-b border-border p-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">Section {venue.sections[section]}</h2>
          <p className="font-mono text-xs text-muted-foreground">
            {open} of {seats.length} open · {tierIds.map((t) => `$${venue.tiers[t]?.price}`).join(" / ")}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>Back</Button>
      </div>
      <div className="min-h-0 space-y-2 overflow-y-auto p-3" onMouseLeave={() => onHover(null)}>
        {visibleRows.map(([row, idx]) => (
          <div key={row} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
            <button
              type="button"
              onClick={() => onRow(idx)}
              aria-label={`Go to row ${row}`}
              className="h-5 rounded font-mono text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              R{row}
            </button>
            <div className="flex flex-wrap gap-1">
              {idx.map((i) => {
                const st = status[i];
                const s = venue.seats[i]!;
                const t = venue.tiers[s.tier]!;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={st === SOLD || st === HELD}
                    onMouseEnter={() => onHover(i)}
                    onClick={() => onPick(i)}
                    aria-label={`Row ${row} seat ${s.num}, $${t.price}`}
                    title={`Row ${row} · Seat ${s.num} · $${t.price}`}
                    className={
                      st === MINE
                        ? "h-5 min-w-5 rounded bg-foreground px-0.5 font-mono text-[9px] text-background"
                        : st === AVAILABLE
                          ? "h-5 min-w-5 rounded px-0.5 font-mono text-[9px] text-primary-foreground hover:ring-2 hover:ring-ring"
                          : "h-5 min-w-5 rounded bg-secondary px-0.5 font-mono text-[9px] text-muted-foreground opacity-50"
                    }
                    style={st === AVAILABLE ? { backgroundColor: t.color } : undefined}
                  >
                    {s.num}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {!showAll && rows.length > MAX_VISIBLE && (
          <button type="button" onClick={() => setShowAll(true)} className="w-full rounded py-1 text-xs text-primary hover:bg-accent">
            Show all {rows.length} rows
          </button>
        )}
      </div>
    </div>
  );
}
