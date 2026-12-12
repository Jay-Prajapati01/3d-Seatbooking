import { useEffect, useMemo } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { courtTexture, noiseTexture, pitchTexture } from "./textures";

export type Lighting = "day" | "night";

function Ground({ size, base, spot, y = -0.02 }: { size: number; base: string; spot: string; y?: number }) {
  const tex = useMemo(() => noiseTexture(base, spot, size / 8), [base, spot, size]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

function Env({ warm = false }: { warm?: boolean }) {
  return (
    <Environment resolution={128}>
      <Lightformer intensity={2} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
      <Lightformer intensity={0.8} color={warm ? "#ffd8a8" : "#bcd"} position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[30, 3, 1]} />
      <Lightformer intensity={0.6} color="#fff" position={[10, 2, 0]} rotation-y={-Math.PI / 2} scale={[30, 3, 1]} />
    </Environment>
  );
}

export function StadiumScene({ lighting }: { lighting: Lighting }) {
  const pitch = useMemo(() => pitchTexture(), []);
  useEffect(() => () => pitch.dispose(), [pitch]);
  const night = lighting === "night";
  const towers: [number, number][] = [[-98, -80], [98, -80], [-98, 80], [98, 80]];
  return (
    <>
      <color attach="background" args={[night ? "#162036" : "#a9c6dc"]} />
      <fog attach="fog" args={[night ? "#162036" : "#c4d6e2", 180, 520]} />
      <hemisphereLight args={[night ? "#5a6a92" : "#dfeefa", night ? "#141414" : "#5d6b4a", night ? 0.8 : 0.9]} />
      {!night && <directionalLight position={[80, 140, 60]} intensity={2.2} color="#fff2dc" />}
      <Env />
      <Ground size={700} base={night ? "#2b2e33" : "#7d7a70"} spot="#000" />
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <planeGeometry args={[122, 84]} />
        <meshStandardMaterial color="#3b6e36" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow>
        <planeGeometry args={[105, 68]} />
        <meshStandardMaterial map={pitch} roughness={0.9} />
      </mesh>
      {[-52.5, 52.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-3.66, 3.66].map((z) => (
            <mesh key={z} position={[0, 1.22, z]}>
              <cylinderGeometry args={[0.06, 0.06, 2.44]} />
              <meshStandardMaterial color="#fafafa" />
            </mesh>
          ))}
          <mesh position={[0, 2.44, 0]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.06, 0.06, 7.32]} />
            <meshStandardMaterial color="#fafafa" />
          </mesh>
          <mesh position={[x > 0 ? 1 : -1, 1.2, 0]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[7.32, 2.44]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.25} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {([[-52.5, -34], [52.5, -34], [-52.5, 34], [52.5, 34]] as const).map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position-y={0.75}>
            <cylinderGeometry args={[0.03, 0.03, 1.5]} />
            <meshStandardMaterial color="#f4f1e8" />
          </mesh>
          <mesh position={[0.22, 1.32, 0]}>
            <planeGeometry args={[0.45, 0.3]} />
            <meshStandardMaterial color="#e2b23a" side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {towers.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]} rotation-y={Math.atan2(-x, -z)}>
          <mesh position-y={30}>
            <cylinderGeometry args={[0.6, 1.2, 60, 8]} />
            <meshStandardMaterial color="#6b6f76" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 61, 1]} rotation-x={0.45}>
            <boxGeometry args={[12, 6, 0.6]} />
            <meshStandardMaterial color="#d9dde2" emissive={night ? "#ffe9b8" : "#000"} emissiveIntensity={night ? 0.9 : 0} />
          </mesh>
        </group>
      ))}
      {night &&
        towers.map(([x, z]) => (
          <spotLight key={`l${x}${z}`} position={[x * 0.95, 60, z * 0.95]} angle={0.55} penumbra={0.6} intensity={2600} distance={300} decay={1.4} color="#fff4e0" />
        ))}
      {night && <directionalLight position={[-60, 120, 40]} intensity={0.6} color="#aab8ff" />}
      {night && <ambientLight intensity={0.5} color="#c8d2ff" />}
    </>
  );
}

function Curtain({ x, width }: { x: number; width: number }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, 12, 48, 1);
    const p = g.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.2) * 0.18);
    g.computeVertexNormals();
    return g;
  }, [width]);
  return (
    <mesh geometry={geo} position={[x, 7.2, -2.4]}>
      <meshStandardMaterial color="#7d1622" roughness={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Parapet({ cz, r, w, y }: { cz: number; r: number; w: number; y: number }) {
  return (
    <mesh position={[0, y, cz]}>
      <cylinderGeometry args={[r, r, 1.1, 64, 1, true, -w, 2 * w]} />
      <meshStandardMaterial color="#5a2430" roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function TheaterScene() {
  const wood = useMemo(() => noiseTexture("#3a2618", "#120a05", 10), []);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <>
      <color attach="background" args={["#120c0e"]} />
      <hemisphereLight args={["#f3dcc4", "#2a1a14", 0.55]} />
      <Env warm />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 12]} receiveShadow>
        <planeGeometry args={[70, 60]} />
        <meshStandardMaterial map={wood} roughness={0.8} />
      </mesh>
      {/* room shell */}
      <mesh position={[0, 15, 10]}>
        <boxGeometry args={[72, 32, 66]} />
        <meshStandardMaterial color="#2a1c1f" side={THREE.BackSide} roughness={0.95} />
      </mesh>
      {/* stage */}
      <mesh position={[0, 0.6, -7.5]}>
        <boxGeometry args={[18, 1.2, 11]} />
        <meshStandardMaterial color="#2b1d14" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.21, -7.5]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[18, 11]} />
        <meshStandardMaterial map={wood} roughness={0.5} />
      </mesh>
      {/* proscenium arch: pillars + lintel framing the stage opening */}
      {[-11.5, 11.5].map((x) => (
        <mesh key={x} position={[x, 12, -2.2]}>
          <boxGeometry args={[6, 24, 0.8]} />
          <meshStandardMaterial color="#6e4a2c" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 18.6, -2.2]}>
        <boxGeometry args={[17, 10.8, 0.8]} />
        <meshStandardMaterial color="#6e4a2c" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 7, -13]}>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial color="#1a1214" roughness={1} />
      </mesh>
      <Curtain x={-6.4} width={4.6} />
      <Curtain x={6.4} width={4.6} />
      <mesh position={[0, 12.5, -2.0]}>
        <boxGeometry args={[17.2, 1.4, 0.3]} />
        <meshStandardMaterial color="#8a1d2a" roughness={0.7} />
      </mesh>
      <Parapet cz={-6} r={25.6} w={0.72} y={5.6} />
      <Parapet cz={-6} r={29.6} w={0.87} y={10.9} />
      <spotLight position={[0, 16, 14]} angle={0.35} penumbra={0.5} intensity={1800} target-position={[0, 1, -7]} color="#ffe6c2" />
      <pointLight position={[0, 8, -6]} intensity={160} color="#ffcf9a" />
      <pointLight position={[0, 22, 18]} intensity={500} color="#f2d6b3" />
    </>
  );
}

/** Compact auditorium shell for the coordinate-derived cinema model (screen at z=0). */
export function CinemaRoomScene() {
  return (
    <>
      <color attach="background" args={["#090d16"]} />
      <fog attach="fog" args={["#090d16", 34, 78]} />
      <hemisphereLight args={["#c9d8ee", "#10131b", 1.15]} />
      <directionalLight position={[-8, 12, 9]} intensity={1.8} color="#d8e6ff" />
      <pointLight position={[0, 7, 2]} intensity={190} distance={28} color="#93baff" />
      <pointLight position={[0, 6, 20]} intensity={95} distance={22} color="#ffcf8a" />
      {/* Carpeted floor and a restrained, dark auditorium shell. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.08, 11.5]} receiveShadow>
        <planeGeometry args={[15, 25]} />
        <meshStandardMaterial color="#242733" roughness={0.96} />
      </mesh>
      <mesh position={[-7.65, 4.5, 11.5]}><boxGeometry args={[0.3, 9, 26]} /><meshStandardMaterial color="#171b26" roughness={0.92} /></mesh>
      <mesh position={[7.65, 4.5, 11.5]}><boxGeometry args={[0.3, 9, 26]} /><meshStandardMaterial color="#171b26" roughness={0.92} /></mesh>
      <mesh position={[0, 4.5, 24.6]}><boxGeometry args={[15.4, 9, 0.3]} /><meshStandardMaterial color="#171b26" roughness={0.92} /></mesh>
      {/* Wall acoustic panels */}
      {Array.from({ length: 8 }, (_, i) => {
        const z = 2 + i * 2.8;
        return [-1, 1].map((side) => (
          <mesh key={`${side}-${i}`} position={[side * 7.48, 3.1, z]}>
            <boxGeometry args={[0.08, 2.2, 1.7]} />
            <meshStandardMaterial color={i % 2 ? "#242a38" : "#1c2230"} roughness={0.8} />
          </mesh>
        ));
      })}
      {/* Screen plane faces the seating rows (+Z). */}
      <mesh position={[0, 4.32, 0.03]}>
        <planeGeometry args={[12, 5.02]} />
        <meshStandardMaterial color="#d9e5f5" emissive="#9fc5ff" emissiveIntensity={0.7} roughness={0.24} />
      </mesh>
      <mesh position={[0, 4.32, -0.12]}>
        <boxGeometry args={[12.2, 5.22, 0.12]} />
        <meshStandardMaterial color="#070a10" roughness={0.45} />
      </mesh>
      {/* Low aisle guide lights */}
      {[-0.55, 0.55].flatMap((x) => Array.from({ length: 8 }, (_, i) => (
        <mesh key={`${x}-${i}`} position={[x, 0.04 + i * 0.012, 5.2 + i * 1.05]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color="#f2bd58" emissive="#f2a52b" emissiveIntensity={1.4} />
        </mesh>
      )))}
    </>
  );
}

export function ArenaScene() {
  const court = useMemo(() => courtTexture(), []);
  useEffect(() => () => court.dispose(), [court]);
  return (
    <>
      <color attach="background" args={["#0d0f14"]} />
      <fog attach="fog" args={["#0d0f14", 90, 220]} />
      <hemisphereLight args={["#d8dde8", "#202228", 0.6]} />
      <Env />
      <Ground size={160} base="#22252c" spot="#000" />
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <planeGeometry args={[34, 20]} />
        <meshStandardMaterial color="#1c2a40" roughness={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <planeGeometry args={[28, 15]} />
        <meshStandardMaterial map={court} roughness={0.35} metalness={0.05} />
      </mesh>
      {[-14.6, 14.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position-y={1.6}>
            <boxGeometry args={[0.3, 3.2, 0.3]} />
            <meshStandardMaterial color="#303540" />
          </mesh>
          <mesh position={[x > 0 ? -0.9 : 0.9, 3.4, 0]} rotation-y={Math.PI / 2}>
            <boxGeometry args={[1.8, 1.05, 0.05]} />
            <meshStandardMaterial color="#e8ecf2" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
      {/* jumbotron */}
      <group position={[0, 20, 0]}>
        <mesh>
          <boxGeometry args={[9, 5.5, 7]} />
          <meshStandardMaterial color="#1a1c22" metalness={0.6} roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation-y={(i * Math.PI) / 2} position={[Math.sin((i * Math.PI) / 2) * (i % 2 ? 4.52 : 3.52), 0, Math.cos((i * Math.PI) / 2) * (i % 2 ? 4.52 : 3.52)]}>
            <planeGeometry args={[i % 2 ? 6.4 : 8.4, 4.8]} />
            <meshStandardMaterial color="#000" emissive={i % 2 ? "#3a6fd8" : "#e0a23a"} emissiveIntensity={1.4} />
          </mesh>
        ))}
        {([[-3.5, -2.5], [3.5, -2.5], [-3.5, 2.5], [3.5, 2.5]] as const).map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 12, z]}>
            <cylinderGeometry args={[0.04, 0.04, 19]} />
            <meshStandardMaterial color="#444" />
          </mesh>
        ))}
      </group>
      <mesh position-y={34} rotation-x={Math.PI / 2}>
        <torusGeometry args={[46, 1.2, 8, 64]} />
        <meshStandardMaterial color="#2a2d35" />
      </mesh>
      <pointLight position={[0, 30, 0]} intensity={3500} distance={120} color="#fff" />
      <spotLight position={[0, 32, 0]} angle={0.5} penumbra={0.4} intensity={4000} color="#fff8ec" />
    </>
  );
}

export function AmphitheaterScene() {
  return (
    <>
      <color attach="background" args={["#e6b48a"]} />
      <fog attach="fog" args={["#e6c1a0", 90, 300]} />
      <hemisphereLight args={["#ffe1c4", "#4b5a33", 0.9]} />
      <directionalLight position={[-60, 40, 80]} intensity={2.4} color="#ffcc99" />
      <Env warm />
      <Ground size={400} base="#58703a" spot="#26341a" />
      <mesh position={[0, 0.7, -7]}>
        <cylinderGeometry args={[10, 10, 1.4, 48, 1, false, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#8c7a64" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.7, -9.5]}>
        <boxGeometry args={[20, 1.4, 5]} />
        <meshStandardMaterial color="#8c7a64" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.4, -10]}>
        <sphereGeometry args={[11, 40, 20, Math.PI, Math.PI, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#efe6d8" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0, 1.4, -10]} rotation-y={((i + 0.5) / 9) * Math.PI}>
          <torusGeometry args={[11.05, 0.12, 6, 24, Math.PI / 2]} />
          <meshStandardMaterial color="#b9ab95" />
        </mesh>
      ))}
      {/* surrounding hills */}
      {([[-90, -60, 40], [80, -80, 50], [0, -140, 60], [-140, 40, 45], [140, 30, 50]] as const).map(([x, z, r]) => (
        <mesh key={`${x}${z}`} position={[x, -r * 0.6, z]}>
          <sphereGeometry args={[r, 24, 12]} />
          <meshStandardMaterial color="#4c6232" roughness={1} />
        </mesh>
      ))}
      <pointLight position={[0, 6, -5]} intensity={200} color="#ffe2b8" />
    </>
  );
}
