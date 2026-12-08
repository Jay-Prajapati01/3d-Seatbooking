import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import type { Seat } from "@/lib/venue/types";

export const EYE_HEIGHT = 1.15;

type Props = {
  mode: "orbit" | "pov";
  seat: Seat | null;
  focal: [number, number, number];
  home: { position: [number, number, number]; target: [number, number, number] };
  maxDistance?: number;
  /** smooth fly-to for the orbit camera; change `key` to trigger */
  flyTo?: { key: number; position: [number, number, number]; target: [number, number, number] } | null;
};

/** Orbit "god view" plus a first-person seat view with drag-to-look, blended smoothly. */
export function CameraRig({ mode, seat, focal, home, maxDistance = 320, flyTo = null }: Props) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitImpl>(null);
  const look = useRef({ yaw: 0, pitch: 0 });
  const saved = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const returning = useRef(false);
  const eye = useRef(new THREE.Vector3());
  const tmpQ = useRef(new THREE.Quaternion());
  const tmpE = useRef(new THREE.Euler(0, 0, 0, "YXZ"));

  const fly = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    if (!flyTo) return;
    fly.current = { pos: new THREE.Vector3(...flyTo.position), target: new THREE.Vector3(...flyTo.target) };
  }, [flyTo]);
  // the user grabbing the camera cancels a fly-to
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const stop = () => {
      fly.current = null;
    };
    c.addEventListener("start", stop);
    return () => c.removeEventListener("start", stop);
  }, []);

  // initial placement
  useEffect(() => {
    camera.position.set(...home.position);
    controls.current?.target.set(...home.target);
    controls.current?.update();
  }, [camera, home]);

  // enter / leave seat view
  useEffect(() => {
    if (mode === "pov" && seat) {
      if (!saved.current && controls.current) {
        saved.current = { pos: camera.position.clone(), target: controls.current.target.clone() };
      }
      eye.current.set(seat.x, seat.y + EYE_HEIGHT, seat.z);
      const dx = focal[0] - seat.x;
      const dy = focal[1] - (seat.y + EYE_HEIGHT);
      const dz = focal[2] - seat.z;
      look.current.yaw = Math.atan2(-dx, -dz);
      look.current.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      returning.current = false;
    } else if (mode === "orbit" && saved.current) {
      returning.current = true;
    }
  }, [mode, seat, focal, camera]);

  // drag to look around in seat view (mouse and touch)
  useEffect(() => {
    if (mode !== "pov") return;
    const el = gl.domElement;
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const k = 0.0042 * ((camera as THREE.PerspectiveCamera).fov / 60);
      look.current.yaw += (e.clientX - last.x) * k;
      look.current.pitch = THREE.MathUtils.clamp(look.current.pitch + (e.clientY - last.y) * k, -1.2, 1.2);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      last = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const cam = camera as THREE.PerspectiveCamera;
      cam.fov = THREE.MathUtils.clamp(cam.fov * Math.exp(e.deltaY * 0.0012), 25, 85);
      cam.updateProjectionMatrix();
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("wheel", wheel);
      const cam = camera as THREE.PerspectiveCamera;
      cam.fov = 50;
      cam.updateProjectionMatrix();
    };
  }, [mode, gl, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-5 * dt);
    if (mode === "pov" && seat) {
      camera.position.lerp(eye.current, k);
      tmpE.current.set(look.current.pitch, look.current.yaw, 0, "YXZ");
      tmpQ.current.setFromEuler(tmpE.current);
      camera.quaternion.slerp(tmpQ.current, k * 1.4);
    } else if (fly.current && controls.current && !returning.current) {
      const kf = 1 - Math.exp(-3.2 * dt);
      camera.position.lerp(fly.current.pos, kf);
      controls.current.target.lerp(fly.current.target, kf);
      if (camera.position.distanceTo(fly.current.pos) < 0.2) fly.current = null;
    } else if (returning.current && saved.current && controls.current) {
      camera.position.lerp(saved.current.pos, k);
      controls.current.target.lerp(saved.current.target, k);
      if (camera.position.distanceTo(saved.current.pos) < 0.5) {
        returning.current = false;
        saved.current = null;
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={mode === "orbit"}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI * 0.47}
      minDistance={6}
      maxDistance={maxDistance}
    />
  );
}
