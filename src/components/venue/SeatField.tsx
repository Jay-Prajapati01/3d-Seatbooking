import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Seat, Tier } from "@/lib/venue/types";
import { HELD, MINE, SOLD } from "@/lib/venue/booking";

function seatGeometry(spacing: number) {
  const w = spacing * 0.86;
  const cushion = new THREE.BoxGeometry(w * 0.78, 0.12, 0.43).translate(0, 0.47, 0.02);
  const back = new THREE.BoxGeometry(w * 0.82, 0.48, 0.12).translate(0, 0.76, -0.19);
  back.rotateX(-0.12);
  const arms = [-1, 1].map((side) => new THREE.BoxGeometry(w * 0.13, 0.14, 0.48).translate(side * w * 0.44, 0.57, -0.005));
  const legs = [-1, 1].flatMap((side) => [
    new THREE.BoxGeometry(w * 0.1, 0.28, 0.08).translate(side * w * 0.37, 0.22, 0.15),
    new THREE.BoxGeometry(w * 0.1, 0.28, 0.08).translate(side * w * 0.37, 0.22, -0.16),
  ]);
  const g = mergeGeometries([cushion, back, ...arms, ...legs])!;
  return g;
}

const C_HELD = new THREE.Color("#e2b95c");
const C_SOLD = new THREE.Color("#697181");
const C_MINE = new THREE.Color("#ffb82f");
const C_HOVER = new THREE.Color("#ffffff");

type Props = {
  seats: Seat[];
  tiers: Tier[];
  spacing: number;
  status?: Uint8Array | null;
  version?: number;
  hovered?: number | null;
  focused?: number | null;
  onHover?: (i: number | null) => void;
  onPick?: (i: number) => void;
  riserColor?: string;
};

export function SeatField({
  seats, tiers, spacing, status, version = 0, hovered = null, focused = null, onHover, onPick,
  riserColor = "#8f8a80",
}: Props) {
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const riserRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => seatGeometry(spacing), [spacing]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  useEffect(() => {
    return () => {
      geo.dispose();
      box.dispose();
    };
  }, [geo, box]);
  const tierColors = useMemo(() => tiers.map((t) => new THREE.Color(t.color)), [tiers]);
  const count = seats.length;

  // instance matrices: only when the layout changes
  useLayoutEffect(() => {
    const sm = seatRef.current;
    const rm = riserRef.current;
    if (!sm || !rm) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const s = seats[i]!;
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, s.yaw, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      sm.setMatrixAt(i, o.matrix);
      const h = Math.max(0.05, s.y - s.floor);
      const fx = Math.sin(s.yaw);
      const fz = Math.cos(s.yaw);
      o.position.set(s.x - fx * s.depth * 0.15, s.floor + h / 2, s.z - fz * s.depth * 0.15);
      o.scale.set(spacing * 1.02, h, s.depth * 1.02);
      o.updateMatrix();
      rm.setMatrixAt(i, o.matrix);
    }
    sm.instanceMatrix.needsUpdate = true;
    rm.instanceMatrix.needsUpdate = true;
    sm.computeBoundingSphere();
    rm.computeBoundingSphere();
  }, [seats, count, spacing]);

  // instance colors: on status/hover changes
  useLayoutEffect(() => {
    const sm = seatRef.current;
    if (!sm) return;
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const st = status ? status[i] : 0;
      if (st === SOLD) c.copy(C_SOLD);
      else if (st === HELD) c.copy(C_HELD);
      else if (st === MINE) c.copy(C_MINE);
      else c.copy(tierColors[seats[i]!.tier] ?? C_HELD);
      if (i === hovered || i === focused) c.lerp(C_HOVER, 0.55);
      sm.setColorAt(i, c);
    }
    if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
  }, [status, version, hovered, focused, tierColors, seats, count]);

  return (
    <group>
      <instancedMesh
        key={`s${count}`}
        ref={seatRef}
        args={[geo, undefined, count]}
        raycast={() => null}
        castShadow={false}
        receiveShadow
      >
        <meshStandardMaterial roughness={0.55} metalness={0.05} />
      </instancedMesh>
      <instancedMesh key={`r${count}`} ref={riserRef} args={[box, undefined, count]} raycast={() => null} receiveShadow>
        <meshStandardMaterial color={riserColor} roughness={0.95} />
      </instancedMesh>
      {(onHover || onPick) && <SeatPicker seats={seats} onHover={onHover} onPick={onPick} />}
    </group>
  );
}

type SpatialGrid = { cells: Map<number, number[]>; cellSize: number; toKey: (x: number, z: number) => number };

function buildSpatialGrid(pts: Float32Array, cellSize = 2): SpatialGrid {
  const cells = new Map<number, number[]>();
  const n = pts.length / 3;
  const toKey = (x: number, z: number) => {
    const cx = Math.floor(x / cellSize);
    const cz = Math.floor(z / cellSize);
    return cx * 100003 + cz;
  };
  for (let i = 0; i < n; i++) {
    const key = toKey(pts[i * 3]!, pts[i * 3 + 2]!);
    const cell = cells.get(key);
    if (cell) cell.push(i);
    else cells.set(key, [i]);
  }
  return { cells, cellSize, toKey };
}

/** Ray-to-point picking using a spatial grid: O(1) average instead of O(n) per query. */
function SeatPicker({
  seats, onHover, onPick,
}: { seats: Seat[]; onHover?: ((i: number | null) => void) | undefined; onPick?: ((i: number) => void) | undefined }) {
  const { gl, camera } = useThree();
  const pts = useMemo(() => {
    const a = new Float32Array(seats.length * 3);
    seats.forEach((s, i) => {
      a[i * 3] = s.x;
      a[i * 3 + 1] = s.y + 0.55;
      a[i * 3 + 2] = s.z;
    });
    return a;
  }, [seats]);
  const grid = useMemo(() => buildSpatialGrid(pts), [pts]);
  const cbs = useRef({ onHover, onPick });
  cbs.current = { onHover, onPick };

  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let last = -2;
    let down: { x: number; y: number } | null = null;
    let raf = 0;
    let pending: PointerEvent | null = null;

    const pick = (e: PointerEvent): number | null => {
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const o = ray.ray.origin;
      const d = ray.ray.direction;
      const R2 = 0.34 * 0.34;
      let best = -1;
      let bestT = Infinity;

      // estimate where the ray hits a horizontal plane at avg seat height
      const avgY = seats.length > 0 ? (seats[0]!.y + 0.55) : 1;
      const tPlane = d.y !== 0 ? (avgY - o.y) / d.y : 100;
      const hitX = o.x + d.x * Math.max(tPlane, 0);
      const hitZ = o.z + d.z * Math.max(tPlane, 0);
      const cs = grid.cellSize;

      // check a 5x5 neighborhood of grid cells around the hit point
      const cx = Math.floor(hitX / cs);
      const cz = Math.floor(hitZ / cs);
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const key = (cx + dx) * 100003 + (cz + dz);
          const cell = grid.cells.get(key);
          if (!cell) continue;
          for (const i of cell) {
            const px = pts[i * 3]! - o.x;
            const py = pts[i * 3 + 1]! - o.y;
            const pz = pts[i * 3 + 2]! - o.z;
            const t = px * d.x + py * d.y + pz * d.z;
            if (t <= 0 || t >= bestT) continue;
            const d2 = px * px + py * py + pz * pz - t * t;
            if (d2 < R2) {
              best = i;
              bestT = t;
            }
          }
        }
      }
      return best >= 0 ? best : null;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pending = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const ev = pending;
        if (!ev) return;
        const i = ev.buttons ? null : pick(ev);
        if (i !== last) {
          last = i ?? -1;
          cbs.current.onHover?.(i);
        }
      });
    };
    const pd = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const pu = (e: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 6) return;
      const i = pick(e);
      if (i !== null) cbs.current.onPick?.(i);
    };
    const leave = () => {
      last = -1;
      cbs.current.onHover?.(null);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", pd);
    el.addEventListener("pointerup", pu);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", pd);
      el.removeEventListener("pointerup", pu);
      el.removeEventListener("pointerleave", leave);
    };
  }, [gl, camera, pts]);
  return null;
}
