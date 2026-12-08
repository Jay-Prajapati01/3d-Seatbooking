import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Orbit } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BlockEl, BlueprintDoc } from "@/lib/venue/blueprint";
import type { Seat } from "@/lib/venue/types";
import { SeatField } from "@/components/venue/SeatField";
import { CameraRig } from "@/components/venue/CameraRig";
import { noiseTexture } from "@/components/venue/textures";

export function Preview3D({ doc, seats, sectionIds, selectedId }: { doc: BlueprintDoc; seats: Seat[]; sectionIds: string[]; selectedId: string | null }) {
  const [mode, setMode] = useState<"orbit" | "pov">("orbit");
  const [seat, setSeat] = useState<number | null>(null);
  const [underlay, setUnderlay] = useState(true);
  const R = Math.max(doc.width, doc.depth);
  const home = useMemo(
    () => ({ position: [R * 0.55, R * 0.6, R * 0.85] as [number, number, number], target: [0, 0, 0] as [number, number, number] }),
    [R],
  );
  // keep the chosen seat valid as the layout changes
  useEffect(() => {
    if (seat !== null && seat >= seats.length) {
      setSeat(null);
      setMode("orbit");
    }
  }, [seats.length, seat]);

  const enterSeatView = () => {
    let i = seat;
    if (i === null) {
      const sec = sectionIds.indexOf(selectedId ?? "");
      const inSec = seats.map((s, k) => (s.section === sec ? k : -1)).filter((k) => k >= 0);
      const pool = inSec.length ? inSec : seats.map((_, k) => k);
      i = pool[Math.floor(pool.length / 2)] ?? null;
    }
    if (i === null) return;
    setSeat(i);
    setMode("pov");
  };
  const cur = seat !== null ? seats[seat] : undefined;

  return (
    <div className="relative h-full w-full">
      <Canvas className="touch-none" camera={{ fov: 50, near: 0.1, far: 2000, position: home.position }} dpr={[1, 2]}>
        <PreviewScene doc={doc} underlay={underlay} />
        <SeatField seats={seats} tiers={doc.tiers} spacing={0.52} focused={seat} onPick={(i) => setSeat(i)} />
        <CameraRig mode={mode} seat={cur ?? null} focal={[0, 1.2, 0]} home={home} maxDistance={R * 4} />
      </Canvas>
      <div className="absolute right-2 top-2 flex gap-1 rounded-lg border border-border bg-panel p-1 backdrop-blur-md">
        <Button size="sm" variant={mode === "orbit" ? "default" : "ghost"} onClick={() => setMode("orbit")} aria-label="Orbit view"><Orbit className="h-4 w-4" /></Button>
        <Button size="sm" variant={mode === "pov" ? "default" : "ghost"} disabled={seats.length === 0} onClick={enterSeatView}>
          <Eye className="h-4 w-4" /> Seat view
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setUnderlay((u) => !u)}>{underlay ? "Hide plan" : "Show plan"}</Button>
      </div>
      <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-panel px-2 py-1 text-xs text-muted-foreground backdrop-blur-md">
        {mode === "pov" && cur
          ? `Row ${cur.row} · Seat ${cur.num} — drag to look around, click another seat to move`
          : seats.length
            ? "Click any seat to pick it for Seat view · drag to orbit"
            : "Draw a section to see seats here"}
      </div>
    </div>
  );
}

function Block3D({ b, f }: { b: BlockEl; f: { x: number; y: number } }) {
  return (
    <mesh position={[b.x - f.x, b.elev + b.h / 2, b.y - f.y]} rotation-y={(-b.rot * Math.PI) / 180}>
      <boxGeometry args={[b.w, Math.max(0.02, b.h), b.d]} />
      <meshStandardMaterial
        color={b.color}
        roughness={b.type === "screen" ? 0.3 : 0.85}
        emissive={b.type === "screen" ? "#2a4f8f" : "#000"}
        emissiveIntensity={b.type === "screen" ? 0.6 : 0}
      />
    </mesh>
  );
}

function PreviewScene({ doc, underlay }: { doc: BlueprintDoc; underlay: boolean }) {
  const bg = doc.background;
  const tex = useMemo(() => {
    if (!bg) return null;
    const t = new THREE.TextureLoader().load(bg.url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [bg?.url]);
  const ground = useMemo(() => noiseTexture("#6f7068", "#000", 60), []);
  const f = doc.focal;
  return (
    <>
      <color attach="background" args={["#b9c9d6"]} />
      <fog attach="fog" args={["#c4d2dd", Math.max(doc.width, doc.depth) * 2, Math.max(doc.width, doc.depth) * 6]} />
      <hemisphereLight args={["#eef4fa", "#5a5a50", 1.1]} />
      <directionalLight position={[60, 100, 40]} intensity={2} color="#fff4e2" />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.04}>
        <planeGeometry args={[2000, 2000]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[doc.width / 2 - f.x, -0.02, doc.depth / 2 - f.y]}>
        <planeGeometry args={[doc.width, doc.depth]} />
        <meshStandardMaterial color="#8f9088" roughness={1} />
      </mesh>
      {bg && tex && underlay && (
        <mesh rotation-x={-Math.PI / 2} position={[bg.w / bg.ppm / 2 - f.x, 0, bg.h / bg.ppm / 2 - f.y]}>
          <planeGeometry args={[bg.w / bg.ppm, bg.h / bg.ppm]} />
          <meshStandardMaterial map={tex} roughness={1} transparent opacity={Math.max(0.3, bg.opacity)} />
        </mesh>
      )}
      {doc.elements.map((e) => (e.kind === "block" && !e.hidden ? <Block3D key={e.id} b={e} f={f} /> : null))}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 0.2, 24]} />
        <meshStandardMaterial color="#e0a23a" />
      </mesh>
    </>
  );
}
