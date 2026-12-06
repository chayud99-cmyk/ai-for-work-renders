// LF04, PhysicAI Long-Form 04: "Kenapa Suara Memantul Jadi Gema? Pantulan Bunyi Dijelaskan"
// 1920x1080, 24fps, 429.667s (10312 frames). FULL 3D via Three.js / R3F,
// one composition LF04, 8 scenes SC-01..SC-08 selected by timeline anchors.
// Golden-hour canyon: terracotta cliffs under a teal-blue sky. The core
// animation is the sound ring: expanding torus fronts that travel from the
// shouter to the cliff and BACK (Rule 14 - rings must visibly propagate in
// every scene that talks about sound). Camera: declarative CameraRig
// (dolly + orbit), NO useFrame(), NO zoom float, NO camera roll ever.
// Materials: metalness capped 0.65-0.7. Lighting: ambient 0.55, key
// directional 1.9 with shadows, cool rim 0.6, warm fill 0.5. NO plain
// black/dark void background, every scene has real context (canyon, room,
// hall, sea, night cave). On-screen text: HTML overlay (NOT in the 3D
// canvas), safe zones x 96-1824, y 60-900. Captions are NOT in Remotion,
// burned post-render from the Whisper .ass (numbers as digits). Honesty:
// ring travel speed and distances are drawn compressed for legibility;
// speeds, times and distances on screen are the verified numbers from the
// package (343 m/s at 20 C, 0,1 s persistence, 17 m minimum, 34 m / 0,2 s,
// 1.500 m/s in water, 1.500 m depth, 20 Hz - 20.000 Hz hearing).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { C, FONT_S, FPS, LF04Props, REQUIRED, guard } from "./timeline";

// ---------- helpers ----------
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const rnd = (seed: number): number => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// opacity window [t0, t1] in seconds, with 0.15s fades at both ends.
const win = (t: number, t0: number, t1: number, fade = 0.15): number =>
  clamp01((t - t0) / fade) * clamp01((t1 - t) / fade);
const lerpHex = (a: string, b: string, k: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
type V3 = [number, number, number];
const FLOOR = -3.0;

// ---------- shared 3D pieces ----------
const SkyDome: React.FC<{ top: string; horizon: string; r?: number }> = ({ top, horizon, r = 48 }) => (
  <mesh position={[0, 0, -6]}>
    <sphereGeometry args={[r, 32, 24]} />
    <meshBasicMaterial color={top} side={2} />
    <mesh position={[0, 0, 6]}>
      <sphereGeometry args={[r * 0.98, 32, 24]} />
      <meshBasicMaterial color={horizon} side={2} transparent opacity={0.55} />
    </mesh>
  </mesh>
);

const Stars: React.FC<{ count?: number; seed?: number; minY?: number }> = ({ count = 160, seed = 7, minY = -2 }) => {
  const pts: V3[] = [];
  for (let i = 0; i < count; i++) {
    const th = rnd(seed + i * 3) * Math.PI * 2;
    const ph = Math.acos(rnd(seed + i * 3 + 1) * 0.9);
    const r = 40;
    pts.push([r * Math.sin(ph) * Math.cos(th), Math.max(minY, r * Math.cos(ph)), r * Math.sin(ph) * Math.sin(th) - 10]);
  }
  return (
    <>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.09 + rnd(i + seed) * 0.12, 6, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      ))}
    </>
  );
};

const Cloud: React.FC<{ p: V3; s?: number; speed?: number; t: number; seed?: number }> = ({ p, s = 1, speed = 0.15, t, seed = 3 }) => {
  const x = p[0] + Math.sin(t * speed + seed) * 1.2;
  const y = p[1] + Math.sin(t * 0.5 + seed * 2) * 0.12;
  return (
    <group position={[x, y, p[2]]}>
      {[
        { dx: -1.3, dy: 0, r: 0.8 },
        { dx: -0.65, dy: 0.35, r: 0.95 },
        { dx: 0, dy: 0.1, r: 1.0 },
        { dx: 0.65, dy: 0.4, r: 0.9 },
        { dx: 1.3, dy: 0.05, r: 0.75 },
      ].map((c, i) => (
        <mesh key={i} position={[c.dx * s, c.dy * s, 0]}>
          <sphereGeometry args={[c.r * s, 12, 10]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} metalness={0} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
};

const MoleculeField: React.FC<{ count: number; seed: number; area: [number, number, number]; yRange: [number, number]; t: number; drift?: number }> = ({
  count, seed, area, yRange, t, drift = 0.05,
}) => (
  <>
    {Array.from({ length: count }).map((_, i) => {
      const x = (rnd(seed + i * 7) - 0.5) * area[0] + Math.sin(t * drift + i) * 0.08;
      const y = yRange[0] + rnd(seed + i * 13) * (yRange[1] - yRange[0]) + Math.sin(t * 0.3 + i * 2) * 0.06;
      const z = (rnd(seed + i * 17) - 0.5) * area[2];
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.07 + rnd(seed + i * 3) * 0.05, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
        </mesh>
      );
    })}
  </>
);

// ---------- sound rings (the core animation) ----------
// One expanding torus front travelling along X from x0 to x1, then (if
// returns) travelling back. Radius grows as it travels, opacity fades.
const Ring: React.FC<{ x: number; y: number; z: number; r: number; op: number; color: string; rot?: V3 }> = ({ x, y, z, r, op, color, rot }) => (
  <mesh position={[x, y, z]} rotation={rot ?? [0, Math.PI / 2, 0]}>
    <torusGeometry args={[Math.max(0.15, r), 0.06, 8, 48]} />
    <meshBasicMaterial color={color} transparent opacity={Math.max(0, Math.min(0.95, op))} />
  </mesh>
);

const RingTrain: React.FC<{
  t: number; t0: number; t1: number; x0: number; x1: number; y: number; z?: number;
  period?: number; speed?: number; color?: string; returns?: boolean; maxR?: number; baseOp?: number; vertical?: boolean; vx?: number;
}> = ({ t, t0, t1, x0, x1, y, z = 0, period = 1.2, speed = 5.25, color = C.ringGold, returns = true, maxR = 2.6, baseOp = 0.9, vertical = false, vx = 0 }) => {
  const rings: React.ReactNode[] = [];
  const dist = Math.abs(x1 - x0);
  const travel = dist / speed;
  const dir = Math.sign(x1 - x0) || 1;
  const n = Math.ceil((t1 - t0) / period) + 2;
  for (let i = 0; i < n; i++) {
    const spawn = t0 + i * period;
    const age = t - spawn;
    if (age < 0 || age > travel * 2 + 0.2) continue;
    if (age <= travel) {
      const k = age / travel;
      const r = Math.min(0.3 + age * 0.9, maxR);
      const op = baseOp * (1 - k * 0.45);
      if (vertical) {
        // vertical mode: x0 = start height, x1 = end height (y axis),
        // vx = the fixed x position (the sonar dome).
        const yPos = x0 + (x1 - x0) * k;
        rings.push(<Ring key={`o${i}`} x={vx} y={yPos} z={z} r={r} op={op} color={color} rot={[Math.PI / 2, 0, 0]} />);
      } else rings.push(<Ring key={`o${i}`} x={x0 + dir * speed * age} y={y} z={z} r={r} op={op} color={color} />);
    } else if (returns) {
      const back = age - travel;
      const k = back / travel;
      const r = Math.min(0.3 + (travel + back) * 0.9, maxR);
      const op = baseOp * 0.75 * (1 - k * 0.6);
      if (vertical) {
        // vertical mode: x0 = start height, x1 = end height (y axis).
        const yPos = x1 - (x1 - x0) * k;
        rings.push(<Ring key={`r${i}`} x={vx} y={yPos} z={z} r={r} op={op} color={color} rot={[Math.PI / 2, 0, 0]} />);
      } else rings.push(<Ring key={`r${i}`} x={x1 - dir * speed * back} y={y} z={z} r={r} op={op} color={color} />);
    }
  }
  return <>{rings}</>;
};

// ---------- canyon ----------
const CanyonWall: React.FC<{ side: 1 | -1 }> = ({ side }) => {
  // Layered strata: 5 stacked boxes with varying thickness and offset,
  // so the silhouette is a stepped rock wall, not a flat slab.
  const layers: { y: number; h: number; w: number; d: number; c: string; dx: number }[] = [
    { y: -2.35, h: 1.3, w: 2.2, d: 7, c: C.cliffDark, dx: 0 },
    { y: -1.05, h: 1.3, w: 1.9, d: 6.4, c: C.cliff, dx: 0.25 },
    { y: 0.25, h: 1.3, w: 2.4, d: 6.8, c: C.cliffLight, dx: -0.15 },
    { y: 1.55, h: 1.3, w: 1.8, d: 6.0, c: C.cliff, dx: 0.3 },
    { y: 2.85, h: 1.3, w: 2.1, d: 6.4, c: C.cliffDark, dx: -0.1 },
  ];
  // Walls converge toward the far wall (rotation.y) so the valley reads
  // as a receding canyon, not a flat corridor.
  return (
    <group position={[side * 8.2, 0, -2]} rotation={[0, -side * 0.28, 0]}>
      {layers.map((L, i) => (
        <mesh key={i} position={[side * L.dx, L.y, 0]}>
          <boxGeometry args={[L.w, L.h, L.d]} />
          <meshStandardMaterial color={L.c} roughness={0.95} metalness={0} flatShading />
        </mesh>
      ))}
      {/* boulders at the foot */}
      {[0, 1, 2].map((i) => (
        <mesh key={`b${i}`} position={[side * (0.6 + rnd(i + 5) * 0.8), FLOOR + 0.35, -0.5 + i * 1.4 - 1.2]} rotation={[0, rnd(i) * 3, 0]}>
          <boxGeometry args={[0.7 + rnd(i + 9) * 0.5, 0.7, 0.7]} />
          <meshStandardMaterial color={C.rock} roughness={1} metalness={0} flatShading />
        </mesh>
      ))}
    </group>
  );
};

const Canyon: React.FC<{ t: number }> = ({ t }) => (
  <>
    <SkyDome top={C.skyTeal} horizon={C.skyWarm} />
    <mesh position={[4.5, 5.0, -10]}>
      <sphereGeometry args={[1.1, 24, 18]} />
      <meshBasicMaterial color={C.sunWhite} />
    </mesh>
    <mesh position={[4.5, 5.0, -10]}>
      <sphereGeometry args={[1.6, 24, 18]} />
      <meshBasicMaterial color={C.sunWhite} transparent opacity={0.22} />
    </mesh>
    <fog attach="fog" args={[C.skyWarm, 20, 70]} />
    <mesh position={[0, FLOOR - 0.05, -2]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[60, 30]} />
      <meshStandardMaterial color={C.ground} roughness={1} metalness={0} />
    </mesh>
    {/* far wall closes the valley: lower + farther so the sky reads, with a
        hazier second ridge behind it for depth */}
    <mesh position={[0, -0.5, -12]}>
      <boxGeometry args={[26, 5.5, 1.6]} />
      <meshStandardMaterial color={C.cliff} roughness={0.95} metalness={0} flatShading />
    </mesh>
    <mesh position={[0, 0.5, -16]}>
      <boxGeometry args={[30, 6, 1.6]} />
      <meshStandardMaterial color={lerpHex(C.cliff, C.skyWarm, 0.35)} roughness={0.95} metalness={0} flatShading />
    </mesh>
    <CanyonWall side={1} />
    <CanyonWall side={-1} />
    <Cloud p={[-5, 3.4, -6]} s={1.2} t={t} seed={5} />
    <Cloud p={[3, 4.0, -8]} s={1.0} t={t} seed={9} />
  </>
);

// ---------- person (standing, shouting toward +X) ----------
const Person: React.FC<{ t: number; x: number; z?: number; s?: number; shout?: boolean; y0?: number }> = ({ t, x, z = 0, s = 1, shout = true, y0 = FLOOR }) => {
  const bob = Math.sin(t * 1.2) * 0.02;
  const chest = shout ? 1 + Math.sin(t * 2.2) * 0.03 : 1;
  return (
    <group position={[x, y0 + bob, z]} scale={[s, s, s]}>
      {/* legs */}
      {[-1, 1].map((sd) => (
        <mesh key={`leg${sd}`} position={[0, 0.45, sd * 0.15]}>
          <cylinderGeometry args={[0.09, 0.11, 0.9, 10]} />
          <meshStandardMaterial color={C.personPants} roughness={0.9} metalness={0} />
        </mesh>
      ))}
      {/* torso */}
      <mesh position={[0, 1.15, 0]} scale={[1, chest, 1]}>
        <cylinderGeometry args={[0.26, 0.3, 0.85, 14]} />
        <meshStandardMaterial color={C.personShirt} roughness={0.8} metalness={0} />
      </mesh>
      {/* head, tilted back while shouting */}
      <group position={[0.05, 1.78, 0]} rotation={[0, 0, shout ? -0.12 : 0]}>
        <mesh>
          <sphereGeometry args={[0.26, 18, 14]} />
          <meshStandardMaterial color={C.personSkin} roughness={0.7} metalness={0} />
        </mesh>
        {/* hair */}
        <mesh position={[-0.08, 0.1, 0]} scale={[1, 0.7, 1]}>
          <sphereGeometry args={[0.24, 14, 10]} />
          <meshStandardMaterial color={C.ink} roughness={0.9} metalness={0} />
        </mesh>
        {/* open mouth */}
        <mesh position={[0.24, -0.05, 0]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
      </group>
      {/* right arm raised, hand cupped at the mouth */}
      <mesh position={[0.22, 1.5, -0.32]} rotation={[0, 0, -1.15]}>
        <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} />
        <meshStandardMaterial color={C.personShirt} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[0.42, 1.72, -0.32]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color={C.personSkin} roughness={0.7} metalness={0} />
      </mesh>
      {/* left arm slightly out */}
      <mesh position={[-0.05, 1.05, 0.38]} rotation={[0, 0, 0.25]}>
        <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} />
        <meshStandardMaterial color={C.personShirt} roughness={0.8} metalness={0} />
      </mesh>
    </group>
  );
};

// Travelling compression wave through air particles (SC-02): a row of
// molecules whose X offset is a sine travelling along +X.
const MoleculeChain: React.FC<{ t: number; y: number; z?: number }> = ({ t, y, z = 0 }) => (
  <>
    {Array.from({ length: 14 }).map((_, i) => {
      const bx = -5.5 + i * 0.85;
      const dx = Math.sin(t * 3.2 - bx * 1.2) * 0.2;
      return (
        <mesh key={i} position={[bx + dx, y + Math.sin(t * 0.8 + i) * 0.05, z]}>
          <sphereGeometry args={[0.11, 10, 8]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.95} />
        </mesh>
      );
    })}
  </>
);

// ---------- curtain (swaying folds, never a flat plane) ----------
const Curtain: React.FC<{ t: number; x: number; y: number; z: number; w?: number; h?: number }> = ({ t, x, y, z, w = 2.2, h = 3.4 }) => {
  const folds = 7;
  return (
    <group position={[x, y, z]}>
      {/* rod */}
      <mesh position={[0, h / 2 + 0.08, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, w + 0.5, 10]} />
        <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0.4} />
      </mesh>
      {Array.from({ length: folds }).map((_, i) => {
        const fx = -w / 2 + (i + 0.5) * (w / folds);
        const sway = Math.sin(t * 1.1 + i * 0.9) * 0.05;
        return (
          <mesh key={i} position={[fx + sway, 0, 0]} rotation={[0, sway * 2, 0]}>
            <cylinderGeometry args={[w / folds / 2.2, w / folds / 2.2, h, 10]} />
            <meshStandardMaterial color={i % 2 ? C.curtain : C.curtainDark} roughness={0.9} metalness={0} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- room (bedroom / bathroom variants) ----------
const Bed: React.FC<{ x: number; z?: number }> = ({ x, z = -2.5 }) => (
  <group position={[x, FLOOR, z]}>
    <mesh position={[0, 0.25, 0]}>
      <boxGeometry args={[2.4, 0.5, 1.5]} />
      <meshStandardMaterial color={C.hallWood} roughness={0.9} metalness={0} />
    </mesh>
    <mesh position={[0, 0.62, 0]}>
      <boxGeometry args={[2.3, 0.3, 1.4]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.85} metalness={0} />
    </mesh>
    <mesh position={[0.7, 0.72, 0]}>
      <boxGeometry args={[1.0, 0.22, 1.3]} />
      <meshStandardMaterial color={C.curtain} roughness={0.9} metalness={0} />
    </mesh>
    <mesh position={[-0.95, 0.85, 0]}>
      <sphereGeometry args={[0.28, 12, 10]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.85} metalness={0} />
    </mesh>
    <mesh position={[-1.25, 0.9, 0]}>
      <boxGeometry args={[0.12, 1.2, 1.5]} />
      <meshStandardMaterial color={C.hallWood} roughness={0.9} metalness={0} />
    </mesh>
  </group>
);

const Room: React.FC<{ t: number; bathroom: boolean }> = ({ t, bathroom }) => (
  <>
    <fog attach="fog" args={[bathroom ? C.bathTileDark : C.roomWall, 16, 50]} />
    <mesh position={[0, FLOOR - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 16]} />
      <meshStandardMaterial color={bathroom ? C.bathTile : C.roomFloor} roughness={0.9} metalness={0} />
    </mesh>
    {/* back wall */}
    <mesh position={[0, 0.5, -4.5]}>
      <boxGeometry args={[18, 8, 0.4]} />
      <meshStandardMaterial color={bathroom ? C.bathTile : C.roomWall} roughness={0.95} metalness={0} />
    </mesh>
    {/* side walls */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 8.5, 0.5, -1]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[10, 8, 0.4]} />
        <meshStandardMaterial color={bathroom ? C.bathTileDark : C.roomWall} roughness={0.95} metalness={0} />
      </mesh>
    ))}
    {bathroom ? (
      <>
        {/* tile grid on the back wall */}
        {Array.from({ length: 48 }).map((_, i) => {
          const col = i % 8;
          const row = Math.floor(i / 8);
          return (
            <mesh key={i} position={[-5.6 + col * 1.6, -2.2 + row * 1.05, -4.28]}>
              <boxGeometry args={[1.5, 0.95, 0.06]} />
              <meshStandardMaterial color={(col + row) % 2 ? C.bathTile : C.bathTileDark} roughness={0.35} metalness={0.05} />
            </mesh>
          );
        })}
        {/* tub */}
        <mesh position={[2.5, FLOOR + 0.35, -3]}>
          <boxGeometry args={[3.2, 0.7, 1.4]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} metalness={0} />
        </mesh>
        <mesh position={[2.5, FLOOR + 0.62, -3]}>
          <boxGeometry args={[2.9, 0.12, 1.1]} />
          <meshStandardMaterial color={C.sea} roughness={0.2} metalness={0.1} />
        </mesh>
        {/* mirror */}
        <mesh position={[-4.5, 0.8, -4.28]}>
          <boxGeometry args={[1.8, 2.2, 0.08]} />
          <meshStandardMaterial color="#D8ECF2" roughness={0.15} metalness={0.4} />
        </mesh>
      </>
    ) : (
      <>
        <Bed x={-4.2} />
        <Curtain t={t} x={4.6} y={0.2} z={-4.2} w={2.6} />
        {/* window behind the curtain (mostly covered: the curtain swallows) */}
        <mesh position={[4.6, 0.6, -4.3]}>
          <boxGeometry args={[2.0, 2.4, 0.06]} />
          <meshBasicMaterial color={C.skyTealLight} />
        </mesh>
        {/* rug: thin box with real thickness */}
        <mesh position={[0.5, FLOOR + 0.04, -0.5]}>
          <boxGeometry args={[3.4, 0.08, 2.2]} />
          <meshStandardMaterial color={C.curtain} roughness={1} metalness={0} />
        </mesh>
        {/* wardrobe on the right wall */}
        <mesh position={[6.8, FLOOR + 1.3, -2.5]}>
          <boxGeometry args={[1.0, 2.6, 1.8]} />
          <meshStandardMaterial color={C.hallWood} roughness={0.9} metalness={0} />
        </mesh>
        <mesh position={[6.25, FLOOR + 1.3, -2.5]}>
          <boxGeometry args={[0.06, 2.2, 1.5]} />
          <meshStandardMaterial color={C.roomWall} roughness={0.9} metalness={0} />
        </mesh>
        {/* bookshelf on the left wall */}
        <group position={[-7.8, FLOOR + 1.1, -1]}>
          <mesh>
            <boxGeometry args={[0.5, 2.2, 2.0]} />
            <meshStandardMaterial color={C.hallWood} roughness={0.9} metalness={0} />
          </mesh>
          {[-0.5, 0.1, 0.7].map((sy, i) => (
            <mesh key={i} position={[0.28, sy, 0]}>
              <boxGeometry args={[0.08, 0.5, 1.7]} />
              <meshStandardMaterial color={i % 2 ? C.curtain : C.amber} roughness={0.9} metalness={0} />
            </mesh>
          ))}
        </group>
        {/* framed picture on the back wall */}
        <mesh position={[-0.5, 1.2, -4.28]}>
          <boxGeometry args={[1.4, 1.0, 0.08]} />
          <meshStandardMaterial color={C.skyTeal} roughness={0.7} metalness={0} />
        </mesh>
        <mesh position={[-0.5, 1.2, -4.23]}>
          <boxGeometry args={[1.2, 0.8, 0.04]} />
          <meshStandardMaterial color={C.skyTealLight} roughness={0.7} metalness={0} />
        </mesh>
      </>
    )}
  </>
);

// ---------- measuring tape (SC-05) ----------
const Tape: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const grow = interpolate(t, [a.bab4_w, a.seventeen_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const orange = t >= a.far34_w;
  const len = 10.5;
  const x0 = -4.1;
  return (
    <group>
      <mesh position={[x0 + (len * grow) / 2, -2.55, 0.6]} scale={[Math.max(0.001, grow), 1, 1]}>
        <boxGeometry args={[len, 0.14, 0.06]} />
        <meshStandardMaterial color={orange ? C.sunOrange : C.amber} roughness={0.5} metalness={0.1} />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => {
        const tx = x0 + (i / 17) * len;
        const shown = grow * len >= (tx - x0) + 0.05;
        return (
          <mesh key={i} position={[tx, -2.45, 0.6]} visible={shown}>
            <boxGeometry args={[0.05, i % 5 === 0 ? 0.3 : 0.18, 0.07]} />
            <meshBasicMaterial color={C.ink} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- city street (SC-05 end) ----------
const City: React.FC<{ t: number }> = ({ t }) => {
  const heights = [3.2, 5.0, 4.1, 6.0, 3.8, 4.6];
  return (
    <>
      <SkyDome top={C.skyDusk} horizon={C.skyWarm} />
      <fog attach="fog" args={[C.skyDusk, 18, 60]} />
      <mesh position={[0, FLOOR - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 20]} />
        <meshStandardMaterial color="#5A5A60" roughness={1} metalness={0} />
      </mesh>
      {heights.map((h, i) => (
        <group key={i} position={[-6.5 + i * 2.6, FLOOR + h / 2, -3.5 - (i % 2) * 1.2]}>
          <mesh>
            <boxGeometry args={[2.2, h, 2.2]} />
            <meshStandardMaterial color={i % 2 ? "#3A4552" : "#2E3844"} roughness={0.9} metalness={0.1} />
          </mesh>
          {/* lit windows: small emissive boxes, a few per building */}
          {Array.from({ length: Math.floor(h) }).map((_, j) => (
            <mesh key={j} position={[(j % 2 ? -0.5 : 0.5), -h / 2 + 0.8 + j * 0.9, 1.12]}>
              <boxGeometry args={[0.5, 0.6, 0.05]} />
              <meshBasicMaterial color={rnd(i * 10 + j) > 0.5 ? C.amber : "#2A3440"} />
            </mesh>
          ))}
        </group>
      ))}
      <Person t={t} x={-4.5} z={1.5} s={0.9} />
    </>
  );
};

// ---------- concert hall (SC-06) ----------
const Hall: React.FC<{ t: number }> = ({ t }) => (
  <>
    <fog attach="fog" args={[C.hallWall, 16, 50]} />
    <mesh position={[0, FLOOR - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 18]} />
      <meshStandardMaterial color={C.hallWood} roughness={0.95} metalness={0} />
    </mesh>
    <mesh position={[0, 0.5, -5]}>
      <boxGeometry args={[20, 8, 0.4]} />
      <meshStandardMaterial color={C.hallWall} roughness={0.95} metalness={0} />
    </mesh>
    {/* ceiling */}
    <mesh position={[0, 3.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[24, 14]} />
      <meshStandardMaterial color="#5A4632" roughness={1} metalness={0} />
    </mesh>
    {/* stage */}
    <mesh position={[0, FLOOR + 0.4, -3]}>
      <boxGeometry args={[7, 0.8, 3]} />
      <meshStandardMaterial color={C.hallWood} roughness={0.85} metalness={0} />
    </mesh>
    {/* lighter stage top + warm light over the performer */}
    <mesh position={[0, FLOOR + 0.82, -3]}>
      <boxGeometry args={[6.8, 0.06, 2.8]} />
      <meshStandardMaterial color="#8A6A45" roughness={0.85} metalness={0} />
    </mesh>
    <pointLight position={[0, 2.5, -2]} intensity={1.4} distance={14} color="#FFE0B0" />
    <Person t={t} x={-1} z={-3} s={0.85} y0={FLOOR + 0.85} />
    {/* seat rows */}
    {Array.from({ length: 28 }).map((_, i) => {
      const row = Math.floor(i / 7);
      const col = i % 7;
      return (
        <mesh key={i} position={[-4.8 + col * 1.6, FLOOR + 0.35, 0.2 + row * 1.3]}>
          <boxGeometry args={[1.1, 0.7, 0.9]} />
          <meshStandardMaterial color={C.seat} roughness={0.9} metalness={0} />
        </mesh>
      );
    })}
  </>
);

// ---------- ship + sonar (SC-07a) ----------
const Ship: React.FC<{ t: number }> = ({ t }) => {
  const bob = Math.sin(t * 0.8) * 0.08;
  const roll = Math.sin(t * 0.6) * 0.02;
  return (
    <group position={[-3.0, -0.6 + bob, 0]} rotation={[0, 0, roll]}>
      {/* hull: elongated rounded cylinder, NOT a box */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.72, 1]}>
        <cylinderGeometry args={[0.62, 0.62, 5.2, 24]} />
        <meshStandardMaterial color={C.shipWhite} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* bow cone */}
      <mesh position={[3.0, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.62, 1.4, 24]} />
        <meshStandardMaterial color={C.shipWhite} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* red waterline stripe */}
      <mesh position={[0, -0.28, 0.6]}>
        <boxGeometry args={[5.0, 0.18, 0.04]} />
        <meshStandardMaterial color={C.shipRed} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* deck */}
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[4.6, 0.12, 1.0]} />
        <meshStandardMaterial color={C.hallWood} roughness={0.8} metalness={0} />
      </mesh>
      {/* funnel: reads as a ship, not a submarine */}
      <mesh position={[-2.2, 0.95, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 0.9, 14]} />
        <meshStandardMaterial color={C.shipRed} roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[-2.2, 1.42, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.12, 14]} />
        <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[-1.2, 0.75, 0]}>
        <boxGeometry args={[1.4, 0.9, 1.2]} />
        <meshStandardMaterial color={C.shipWhite} roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[-0.48, 0.85, 0]}>
        <boxGeometry args={[0.06, 0.4, 1.1]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
      {/* mast + rotating radar */}
      <mesh position={[0.6, 1.1, 0]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 1.6, 8]} />
        <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.6, 1.95, 0]} rotation={[0, t * 0.6, 0]}>
        <boxGeometry args={[0.7, 0.08, 0.18]} />
        <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0.4} />
      </mesh>
      {/* sonar dome under the hull */}
      <mesh position={[0.8, -0.62, 0]}>
        <sphereGeometry args={[0.3, 14, 10]} />
        <meshStandardMaterial color={C.shipRed} roughness={0.4} metalness={0.2} />
      </mesh>
    </group>
  );
};

// ---------- bat (SC-07b) ----------
const Bat: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const x = -2.5 + Math.sin((t - t0) * 0.28) * 3;
  const y = 0.6 + Math.sin(t * 1.3) * 0.35;
  const flap = Math.sin(t * 9) * 0.55;
  // Yawed toward the camera so the wings (which extend sideways from the
  // body) show broadside instead of edge-on.
  return (
    <group position={[x, y, 0]} rotation={[0, 0.7, 0]} scale={[1.3, 1.3, 1.3]}>
      <mesh scale={[1.4, 0.8, 0.7]}>
        <sphereGeometry args={[0.28, 14, 10]} />
        <meshStandardMaterial color={C.batDark} roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0.32, 0.12, 0]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color={C.batDark} roughness={0.9} metalness={0} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`e${s}`} position={[0.32, 0.3, s * 0.09]} rotation={[0, 0, s * 0.3]}>
          <coneGeometry args={[0.06, 0.22, 8]} />
          <meshStandardMaterial color={C.batDark} roughness={0.9} metalness={0} />
        </mesh>
      ))}
      {/* flapping wings: flattened tapered boxes, bigger so they read */}
      {[-1, 1].map((s) => (
        <mesh key={`w${s}`} position={[0, 0.05, s * 0.7]} rotation={[s * flap, 0, s * 0.25]} scale={[1, 0.06, 1]}>
          <boxGeometry args={[1.0, 0.12, 1.5]} />
          <meshStandardMaterial color={C.batDark} roughness={0.9} metalness={0} side={2} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- clinic room (SC-07c backdrop, not a bedroom) ----------
const Clinic: React.FC = () => (
  <>
    <fog attach="fog" args={["#D8E8EC", 16, 50]} />
    <mesh position={[0, FLOOR - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 16]} />
      <meshStandardMaterial color="#C8D8DC" roughness={0.9} metalness={0} />
    </mesh>
    <mesh position={[0, 0.5, -4.5]}>
      <boxGeometry args={[18, 8, 0.4]} />
      <meshStandardMaterial color="#E8F0F2" roughness={0.95} metalness={0} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 8.5, 0.5, -1]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[10, 8, 0.4]} />
        <meshStandardMaterial color="#D8E4E8" roughness={0.95} metalness={0} />
      </mesh>
    ))}
    {/* ceiling: pale, so no blue page background shows above the wall */}
    <mesh position={[0, 3.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[24, 14]} />
      <meshStandardMaterial color="#E8F0F2" roughness={1} metalness={0} />
    </mesh>
  </>
);

// ---------- ultrasound scanner (SC-07c) ----------
// Patient lying on the exam table, probe on the belly, screen on a desk
// showing the organ. The pulse rings go from the probe INTO the body.
const Scanner: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* exam table + sheet */}
    <mesh position={[-2.0, FLOOR + 0.4, 0.3]}>
      <boxGeometry args={[3.4, 0.35, 1.3]} />
      <meshStandardMaterial color="#8A9AA0" roughness={0.8} metalness={0} />
    </mesh>
    <mesh position={[-2.0, FLOOR + 0.62, 0.3]}>
      <boxGeometry args={[3.2, 0.12, 1.15]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.85} metalness={0} />
    </mesh>
    {/* patient: head + body mound under the sheet */}
    <mesh position={[-3.4, FLOOR + 0.85, 0.3]}>
      <sphereGeometry args={[0.28, 16, 12]} />
      <meshStandardMaterial color={C.personSkin} roughness={0.7} metalness={0} />
    </mesh>
    <mesh position={[-1.9, FLOOR + 0.72, 0.3]} scale={[1.6, 0.45, 0.8]}>
      <sphereGeometry args={[0.55, 18, 14]} />
      <meshStandardMaterial color="#E8F0F2" roughness={0.85} metalness={0} />
    </mesh>
    {/* probe standing on the belly */}
    <mesh position={[-1.6, FLOOR + 1.05, 0.3]} rotation={[0.25, 0, 0.15]}>
      <cylinderGeometry args={[0.13, 0.17, 0.7, 12]} />
      <meshStandardMaterial color={C.shipWhite} roughness={0.4} metalness={0.2} />
    </mesh>
    {/* desk + screen */}
    <mesh position={[2.4, FLOOR + 0.45, -0.5]}>
      <boxGeometry args={[2.6, 0.9, 1.0]} />
      <meshStandardMaterial color={C.hallWood} roughness={0.85} metalness={0} />
    </mesh>
    <mesh position={[2.4, FLOOR + 1.65, -0.5]}>
      <boxGeometry args={[2.6, 1.9, 0.18]} />
      <meshStandardMaterial color={C.ink} roughness={0.4} metalness={0.3} />
    </mesh>
    <mesh position={[2.4, FLOOR + 1.65, -0.38]}>
      <boxGeometry args={[2.3, 1.6, 0.04]} />
      <meshBasicMaterial color="#9FD8C8" />
    </mesh>
    {/* organ blob on the screen, gently pulsing */}
    <mesh position={[2.4, FLOOR + 1.65, -0.33]} scale={[1, 0.75 + Math.sin(t * 1.6) * 0.05, 0.4]}>
      <sphereGeometry args={[0.55, 18, 14]} />
      <meshStandardMaterial color="#E88A8A" roughness={0.6} metalness={0} />
    </mesh>
  </group>
);

// ---------- scenes ----------
const Scene: React.FC<{ t: number; a: Record<string, number>; frame: number }> = ({ t, a, frame }) => {
  const sc = t < a.bab1_w ? 1 : t < a.bab2_w ? 2 : t < a.bab3_w ? 3 : t < a.bab4_w ? 4 : t < a.bab5_w ? 5 : t < a.bab6_w ? 6 : t < a.bab7_w ? 7 : 8;
  if (sc === 1) {
    // SC-01: the valley, person shouts, rings travel out and come back.
    return (
      <>
        <Canyon t={t} />
        <Person t={t} x={-4.5} />
        <RingTrain t={t} t0={0} t1={a.bab1_w} x0={-4.1} x1={6.4} y={FLOOR + 1.65} period={1.2} speed={5.25} />
        <MoleculeField count={24} seed={21} area={[14, 0, 5]} yRange={[-2, 3]} t={t} />
      </>
    );
  }
  if (sc === 2) {
    // SC-02: sound close-up - compression wave through air particles.
    // A floor + the shouting person ground the scene (no void).
    const dark = interpolate(t, [a.noair_w, a.vacuum_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <fog attach="fog" args={[lerpHex(C.skyTeal, C.night, dark), 18, 60]} />
        <SkyDome top={lerpHex(C.skyTeal, C.night, dark)} horizon={lerpHex(C.skyWarm, C.nightSky, dark)} />
        <Stars count={Math.round(20 + dark * 140)} seed={41} minY={-1} />
        <mesh position={[0, FLOOR - 0.05, -2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[50, 24]} />
          <meshStandardMaterial color={lerpHex(C.ground, C.night, dark)} roughness={1} metalness={0} />
        </mesh>
        <Person t={t} x={-5.5} />
        <MoleculeField count={Math.round(42 - dark * 30)} seed={51} area={[14, 0, 6]} yRange={[-2.5, 3]} t={t} />
        <MoleculeChain t={t} y={-1.2} />
        <MoleculeChain t={t} y={0.2} z={-1.5} />
        <RingTrain t={t} t0={a.bab1_w} t1={a.bab2_w} x0={-5.1} x1={6} y={-1.2} period={1.6} speed={6} color={C.ringTeal} maxR={1.8} />
        <RingTrain t={t} t0={a.bab1_w} t1={a.bab2_w} x0={-5.1} x1={6} y={0.2} z={-1.5} period={1.6} speed={6} color={C.ringTeal} maxR={1.8} baseOp={0.6} />
      </>
    );
  }
  if (sc === 3) {
    // SC-03: cliff returns rings, curtain swallows them; slanted ring at angle_w.
    const slant = t >= a.angle_w && t < a.why_w ? (t - a.angle_w) / 2.5 : -1;
    const slantX = slant >= 0 && slant < 0.5 ? -4.1 + slant * 2 * 10.5 : slant >= 0.5 && slant <= 1 ? 6.4 - (slant - 0.5) * 2 * 10.5 : 0;
    const slantY = slant >= 0 && slant < 0.5 ? FLOOR + 1.65 + slant * 2 * 1.6 : slant >= 0.5 && slant <= 1 ? FLOOR + 3.25 - (slant - 0.5) * 2 * 1.6 : 0;
    return (
      <>
        <Canyon t={t} />
        <Person t={t} x={-4.5} />
        {/* toward the cliff: returns */}
        <RingTrain t={t} t0={a.bab2_w} t1={a.bab3_w} x0={-4.1} x1={6.4} y={FLOOR + 1.65} period={1.4} speed={5.25} />
        {/* toward the curtain on the left wall: swallowed, no return */}
        <RingTrain t={t} t0={a.soft_w} t1={a.bab3_w} x0={-4.1} x1={-6.9} y={FLOOR + 1.65} z={-1.2} period={1.4} speed={3.5} color={C.ringTeal} returns={false} maxR={1.4} baseOp={0.7} />
        <Curtain t={t} x={-7.0} y={0.2} z={-1.2} w={2.0} h={3.2} />
        {slant >= 0 && slant <= 1 && (
          <Ring x={slantX} y={slantY} z={0} r={0.5 + slant * 1.8} op={0.9} color={C.amber} />
        )}
      </>
    );
  }
  if (sc === 4) {
    // SC-04: the room. Bathroom [bathroom_w, bedroom_w), bedroom otherwise.
    // Fast small rings bouncing wall to wall = gaung; in the bedroom they
    // are dimmer and do not return (swallowed by curtain + bed).
    const bath = t >= a.bathroom_w && t < a.bedroom_w;
    return (
      <>
        <Room t={t} bathroom={bath} />
        <Person t={t} x={-1.5} z={0.5} s={0.9} />
        <RingTrain t={t} t0={a.bab3_w} t1={a.bab4_w} x0={-5.5} x1={5.5} y={FLOOR + 1.6} z={0.5} period={0.45} speed={22} color={bath ? C.ringGold : C.ringTeal} returns={bath} maxR={0.8} baseOp={bath ? 0.75 : 0.55} />
        <RingTrain t={t} t0={a.bab3_w} t1={a.bab4_w} x0={-5.5} x1={5.5} y={FLOOR + 0.9} z={-1.5} period={0.55} speed={20} color={bath ? C.ringGold : C.ringTeal} returns={bath} maxR={0.7} baseOp={bath ? 0.6 : 0.45} />
      </>
    );
  }
  if (sc === 5) {
    // SC-05: the 17 m rule - canyon + tape, then the city.
    if (t >= a.city_w) {
      return <City t={t} />;
    }
    return (
      <>
        <Canyon t={t} />
        <Person t={t} x={-4.5} />
        <RingTrain t={t} t0={a.bab4_w} t1={a.city_w} x0={-4.1} x1={6.4} y={FLOOR + 1.65} period={2.2} speed={5.25} />
        <Tape t={t} a={a} />
      </>
    );
  }
  if (sc === 6) {
    // SC-06: valley = ONE clean return ring; hall = MANY overlapping rings.
    if (t >= a.hall_w) {
      return (
        <>
          <Hall t={t} />
          <RingTrain t={t} t0={a.hall_w} t1={a.bab6_w} x0={-1} x1={5.5} y={FLOOR + 1.8} z={-3} period={0.5} speed={6} color={C.ringGold} maxR={1.2} baseOp={0.5} />
          <RingTrain t={t} t0={a.hall_w} t1={a.bab6_w} x0={-1} x1={-5.5} y={FLOOR + 1.4} z={-1} period={0.65} speed={5} color={C.ringTeal} maxR={1.1} baseOp={0.45} />
          <RingTrain t={t} t0={a.hall_w} t1={a.bab6_w} x0={-1} x1={3.5} y={FLOOR + 2.4} z={-2} period={0.8} speed={4.5} color={C.ringGold} maxR={1.0} baseOp={0.4} />
        </>
      );
    }
    return (
      <>
        <Canyon t={t} />
        <Person t={t} x={-4.5} />
        <RingTrain t={t} t0={a.bab5_w} t1={a.hall_w} x0={-4.1} x1={6.4} y={FLOOR + 1.65} period={2.4} speed={5.25} />
      </>
    );
  }
  if (sc === 7) {
    // SC-07: ship/sonar -> bat at night -> ultrasound scanner.
    if (t >= a.doctor_w) {
      return (
        <>
          <Clinic />
          <Scanner t={t} />
          {/* ultrasound pulses: probe tip -> into the body -> back */}
          <RingTrain t={t} t0={a.doctor_w} t1={a.bab7_w} x0={FLOOR + 0.85} x1={FLOOR + 0.45} y={0} z={0.3} period={0.9} speed={1.2} color={C.ringTeal} maxR={0.55} baseOp={0.85} vertical vx={-1.6} />
        </>
      );
    }
    if (t >= a.bat_w) {
      return (
        <>
          <fog attach="fog" args={[C.night, 20, 70]} />
          <SkyDome top={C.night} horizon={C.nightSky} />
          <Stars count={200} seed={111} minY={-1} />
          <mesh position={[5, 3.8, -14]}>
            <sphereGeometry args={[0.9, 24, 18]} />
            <meshBasicMaterial color={C.moon} />
          </mesh>
          {/* cave mouth: dark rock with a black opening */}
          <mesh position={[6.5, -0.5, -3]}>
            <boxGeometry args={[3, 6, 2]} />
            <meshStandardMaterial color={C.rockDark} roughness={1} metalness={0} flatShading />
          </mesh>
          <mesh position={[5.2, -0.5, -1.95]} rotation={[0, 0, 0]}>
            <circleGeometry args={[1.1, 24]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          <mesh position={[0, FLOOR - 0.05, -2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[40, 20]} />
            <meshStandardMaterial color={C.groundDark} roughness={1} metalness={0} />
          </mesh>
          <Bat t={t} t0={a.bat_w} />
          <RingTrain t={t} t0={a.bat_w} t1={a.doctor_w} x0={-2.5} x1={5.2} y={0.6} period={0.9} speed={4} color={C.ringTeal} maxR={1.0} baseOp={0.8} />
        </>
      );
    }
    return (
      <>
        <fog attach="fog" args={[C.skyTeal, 18, 60]} />
        <SkyDome top={C.skyTeal} horizon={C.skyWarm} />
        <mesh position={[0, -1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[50, 16]} />
          {/* translucent cutaway: the sonar rings + seabed below stay visible */}
          <meshStandardMaterial color={C.sea} roughness={0.35} metalness={0.1} transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, -4.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[50, 16]} />
          <meshStandardMaterial color={C.seaBed} roughness={1} metalness={0} />
        </mesh>
        {/* seabed rocks */}
        {[-4, -1, 3].map((rx, i) => (
          <mesh key={i} position={[rx, -4.0, -1]} rotation={[0, rnd(i + 3) * 3, 0]}>
            <coneGeometry args={[0.8 + rnd(i) * 0.5, 0.9, 6]} />
            <meshStandardMaterial color={C.rockDark} roughness={1} metalness={0} flatShading />
          </mesh>
        ))}
        <Cloud p={[-5, 3.6, -6]} s={1.1} t={t} seed={15} />
        <Cloud p={[4, 4.2, -8]} s={0.9} t={t} seed={25} />
        <Ship t={t} />
        {/* sonar pulses down to the seabed and back (vertical mode:
            x0 = start height at the dome, x1 = seabed, vx = dome x) */}
        <RingTrain t={t} t0={a.bab6_w} t1={a.bat_w} x0={-1.05} x1={-4.2} y={0} period={1.4} speed={2.2} color={C.ringTeal} maxR={2.2} baseOp={0.85} vertical vx={-2.2} />
      </>
    );
  }
  // SC-08: back home, same canyon as the hook; three pills at the end.
  return (
    <>
      <Canyon t={t} />
      <Person t={t} x={-4.5} />
      <RingTrain t={t} t0={a.bab7_w} t1={a.end_last} x0={-4.1} x1={6.4} y={FLOOR + 1.65} period={1.2} speed={5.25} />
      <MoleculeField count={24} seed={21} area={[14, 0, 5]} yRange={[-2, 3]} t={t} />
    </>
  );
};

const Rig: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const camera = useThree((s) => s.camera);
  const keys = [0, a.bab1_w, a.bab2_w, a.bab3_w, a.bab4_w, a.bab5_w, a.bab6_w, a.bab7_w, a.recap_w, a.end_last];
  const angle = interpolate(t, keys, [0, 0.3, -0.25, 0.25, -0.2, 0.3, -0.25, 0.2, 0.1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dist = interpolate(t, keys, [13, 12.5, 13.5, 12.5, 13, 13.5, 13, 12.5, 13, 13], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(t, keys, [0.2, 0.4, 0.3, 0.5, 0.3, 0.4, 0.5, 0.3, 0.2, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, 0.4, 0);
  return null;
};

const CameraRig: React.FC<{ t: number; a: Record<string, number>; children: React.ReactNode }> = ({ t, a, children }) => (
  <ThreeCanvas width={1920} height={1080} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 80, position: [0, 0.2, 13] }}>
    <ambientLight intensity={0.55} />
    <directionalLight position={[6, 8, 5]} intensity={1.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#BFD8FF" />
    <directionalLight position={[0, 2, 8]} intensity={0.5} color="#FFE0B0" />
    <Rig t={t} a={a} />
    {children}
  </ThreeCanvas>
);

// ---------- HTML overlay labels (NOT in the 3D canvas) ----------
const labelStyle = (op: number, size = 40, color = C.ink, bg = C.pillWhite, top = 660, left = 960): React.CSSProperties => ({
  position: "absolute", top, left, transform: "translate(-50%, 0)", opacity: op,
  background: bg, color, fontSize: size, fontWeight: 800, fontFamily: FONT_S,
  padding: "16px 34px", borderRadius: 52, whiteSpace: "nowrap", letterSpacing: 0.5,
  boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
});
const titleStyle = (op: number, top = 470, size = 118): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color: C.pillWhite, fontSize: size, fontWeight: 900, fontFamily: FONT_S,
  letterSpacing: 1, textShadow: "0 4px 24px rgba(0,0,0,0.55)", whiteSpace: "nowrap",
});
const bigStyle = (op: number, top = 560, color: string = C.amber, size = 92): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color, fontSize: size, fontWeight: 900, fontFamily: FONT_S, letterSpacing: 1,
  textShadow: "0 4px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap",
});
const subStyle = (op: number, top = 760, size = 34): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color: C.pillWhite, fontSize: size, fontWeight: 700, fontFamily: FONT_S,
  textShadow: "0 2px 12px rgba(0,0,0,0.6)", whiteSpace: "nowrap",
});

const Labels: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const L = (t0: number, t1: number, text: string, style: (op: number) => React.CSSProperties) => (
    <div style={style(win(t, t0, t1))}>{text}</div>
  );
  // Distance readout: shown ONLY once the tape has reached a stated value.
  // (Panel run 1: at t=210.5s the badge read "JARAK 12 m" mid-count while
  // the narration said 34,3 m round trip - a frozen frame mismatches.
  // The tape still grows 0-17 m visibly, but no intermediate number is
  // displayed. The 17->34 step has no tape growth behind it, so it steps.)
  const dist = t < a.far34_w ? 17 : 34;
  const distOp = win(t, a.seventeen_w, a.city_w);
  // Timer: 0 -> 0,10 s across the 17 m echo, then 0,10 -> 0,20 s for 34 m.
  const tm = t < a.seventeen_w ? 0 : t < a.far34_w ? interpolate(t, [a.seventeen_w, a.far34_w], [0, 0.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : t < a.city_w ? interpolate(t, [a.far34_w, a.city_w], [0.1, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0.2;
  const tmTxt = tm.toFixed(2).replace(".", ",");
  const tmOp = win(t, a.seventeen_w, a.city_w);
  // Sonar depth: 0 -> 1.500 m across the echo timing.
  const dep = Math.round(interpolate(t, [a.depth_w, a.sonar_w], [0, 1500], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const depOp = win(t, a.depth_w, a.sonar_w + 1.5);
  // Hearing bar: human range 20 Hz - 20.000 Hz on a log-ish bar.
  const hearOp = win(t, a.hearing_w, a.bab2_w);
  return (
    <>
      {/* distance readout, top-right, SC-05 */}
      <div style={{ position: "absolute", top: 70, left: 1560, opacity: distOp, background: "rgba(16,32,46,0.72)", color: C.pillWhite, fontSize: 32, fontWeight: 800, fontFamily: FONT_S, padding: "12px 24px", borderRadius: 40, whiteSpace: "nowrap" }}>
        JARAK {Math.round(dist)} m
      </div>
      {/* echo timer, centre-top, SC-05 */}
      <div style={{ position: "absolute", top: 150, left: 960, transform: "translate(-50%, 0)", opacity: tmOp, color: C.amber, fontSize: 64, fontWeight: 900, fontFamily: FONT_S, textShadow: "0 4px 20px rgba(0,0,0,0.7)", whiteSpace: "nowrap" }}>
        {tmTxt} dtk
      </div>
      {/* sonar depth, centre-top, SC-07 */}
      <div style={{ position: "absolute", top: 150, left: 960, transform: "translate(-50%, 0)", opacity: depOp, color: C.ringTeal, fontSize: 64, fontWeight: 900, fontFamily: FONT_S, textShadow: "0 4px 20px rgba(0,0,0,0.7)", whiteSpace: "nowrap" }}>
        {dep.toLocaleString("id-ID")} m
      </div>
      {/* hearing range bar, SC-02 */}
      <div style={{ position: "absolute", top: 300, left: 140, opacity: hearOp, fontFamily: FONT_S }}>
        <div style={{ color: C.pillWhite, fontSize: 28, fontWeight: 800, textShadow: "0 2px 10px rgba(0,0,0,0.6)", marginBottom: 10 }}>TELINGA MANUSIA</div>
        <div style={{ width: 420, height: 28, background: "rgba(255,255,255,0.25)", borderRadius: 14, overflow: "hidden", position: "relative" }}>
          <div style={{ width: 300, height: 28, background: C.amber, position: "absolute", left: 60 }} />
        </div>
        <div style={{ color: C.pillWhite, fontSize: 26, fontWeight: 700, marginTop: 10, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>20 Hz — 20.000 Hz</div>
      </div>
      {/* hook: the title window starts 0.15s BEFORE t=0 so the fade-in is
          already complete at frame n=0 (panel 8.c: frame 0 must show the
          headline; win() with t0=0.02 left it invisible at n=0). */}
      {L(-0.15, a.return_w, "SUARAMU KEMBALI", (op) => titleStyle(op))}
      {L(a.return_w, a.hook_end, "KAMAR HILANG, LEMBAH MENJAWAB", (op) => labelStyle(op, 44))}
      {/* BAB 1: what sound is */}
      {L(a.shake_w, a.ripple_w, "BUNYI = GUNCANGAN", (op) => labelStyle(op))}
      {L(a.ripple_w, a.speed343_w, "RIAK MENJALAR LEWAT UDARA", (op) => labelStyle(op, 36))}
      {L(a.speed343_w, a.noair_w, "343 m/s", (op) => bigStyle(op))}
      {L(a.noair_w, a.vacuum_w, "BUTUH UDARA", (op) => labelStyle(op, 44))}
      {L(a.vacuum_w, a.hearing_w, "RUANG HAMPA: SUNYI TOTAL", (op) => labelStyle(op, 36))}
      {L(a.hearing_w, a.below_w, "TELINGA: 20 Hz – 20.000 Hz", (op) => labelStyle(op, 36))}
      {L(a.below_w, a.bab2_w, "DI LUAR ITU: TAK TERDENGAR", (op) => labelStyle(op, 36))}
      {/* BAB 2: reflection */}
      {L(a.reflect_w, a.hard_w, "MEMANTUL, BUKAN TEMBUS", (op) => labelStyle(op))}
      {L(a.hard_w, a.soft_w, "PADAT + LICIN: MEMANTUL", (op) => labelStyle(op, 40))}
      {L(a.soft_w, a.angle_w, "LUNAK + BERPORI: MENELAN", (op) => labelStyle(op, 40))}
      {L(a.angle_w, a.cliff_w, "DATANG MIRING, PANTUL MIRING", (op) => labelStyle(op, 36))}
      {L(a.cliff_w, a.curtain_w, "TEBING MENGEMBALIKAN", (op) => labelStyle(op, 40))}
      {L(a.curtain_w, a.why_w, "GORDEN MENELAN", (op) => labelStyle(op, 44))}
      {L(a.why_w, a.stiff_w, "NASIB BUNYI = YANG DITABRAK", (op) => labelStyle(op, 36))}
      {L(a.stiff_w, a.loose_w, "TEBING: KAKU, TAK IKUT BERGETAR", (op) => labelStyle(op, 32))}
      {L(a.loose_w, a.bab3_w, "GORDEN: SERAT IKUT BERGETAR", (op) => labelStyle(op, 36))}
      {/* BAB 3: why no echo in the room */}
      {L(a.room02_w, a.merge_w, "DINDING 3–4 METER", (op) => labelStyle(op, 40))}
      {L(a.merge_w, a.bathroom_w, "0,02 DETIK: MENYATU", (op) => bigStyle(op))}
      {L(a.bathroom_w, a.bedroom_w, "KAMAR MANDI: GAUNG JELAS", (op) => labelStyle(op, 36))}
      {L(a.bedroom_w, a.bab4_w, "KAMAR TIDUR: GAUNG HILANG", (op) => labelStyle(op, 36))}
      {/* BAB 4: the 0,1 s / 17 m rule */}
      {L(a.persist_w, a.speed343b_w, "OTAK MENYIMPAN 0,1 DETIK", (op) => labelStyle(op, 36))}
      {L(a.speed343b_w, a.calc_w, "343 m/s", (op) => bigStyle(op))}
      {L(a.calc_w, a.seventeen_w, "d = v × t / 2", (op) => bigStyle(op, 560, C.pillWhite, 72))}
      {L(a.seventeen_w, a.far34_w, "17 METER", (op) => bigStyle(op))}
      {L(a.far34_w, a.city_w, "34 m — 0,2 DETIK", (op) => bigStyle(op, 560, C.pillWhite, 80))}
      {L(a.city_w, a.buildings_w, "DI KOTA: TAK ADA GEMA", (op) => labelStyle(op, 40))}
      {L(a.buildings_w, a.citygaung_w, "GEDUNG TERLALU RAPAT", (op) => labelStyle(op, 40))}
      {L(a.citygaung_w, a.bab5_w, "KOTA CUMA PUNYA GAUNG", (op) => labelStyle(op, 40))}
      {/* BAB 5: echo vs reverb */}
      {L(a.cousin_w, a.echo1_w, "SEPUPU, BUKAN KEMBAR", (op) => labelStyle(op, 40))}
      {L(a.echo1_w, a.reverb1_w, "GEMA: SATU PANTULAN TELAT", (op) => labelStyle(op, 36))}
      {L(a.reverb1_w, a.hall_w, "GAUNG: BANYAK PANTULAN KECIL", (op) => labelStyle(op, 36))}
      {L(a.hall_w, a.key_w, "AULA KOSONG: GAUNG LAMA", (op) => labelStyle(op, 40))}
      {L(a.key_w, a.concert_w, "KUNCI: RENTANG + JEDA", (op) => labelStyle(op, 40))}
      {L(a.concert_w, a.shortreverb_w, "AULA KONSER: GAUNG PAS", (op) => labelStyle(op, 40))}
      {L(a.shortreverb_w, a.bab6_w, "TERLALU LAMA: KATA SAMAR", (op) => labelStyle(op, 40))}
      {/* BAB 6: sonar + bat + doctor */}
      {L(a.sea1500_w, a.depth_w, "BUNYI DI LAUT: 1.500 m/s", (op) => labelStyle(op, 36))}
      {L(a.depth_w, a.sonar_w, "DASAR LAUT: 1.500 m", (op) => labelStyle(op, 40))}
      {L(a.sonar_w, a.bat_w, "ITULAH SONAR", (op) => bigStyle(op, 560, C.pillWhite, 84))}
      {L(a.bat_w, a.doctor_w, "KELELAWAR: GEMA PENUNTUN", (op) => labelStyle(op, 36))}
      {L(a.doctor_w, a.dolphin_w, "DOKTER: GEMA MENGGAMBAR ORGAN", (op) => labelStyle(op, 32))}
      {L(a.dolphin_w, a.bab7_w, "LUMBA-LUMBA: KLIK DI LAUT KERUH", (op) => labelStyle(op, 32))}
      {/* BAB 7: closing loop */}
      {L(a.shoutback_w, a.recap_w, "TERIAK — KEMBALI — UTUH", (op) => labelStyle(op, 40))}
      {L(a.recap_w, a.threevals_w, "INGAT TIGA NILAI INI", (op) => labelStyle(op, 44))}
      {L(a.threevals_w, a.sub_w, "343 m/s  •  0,1 dtk  •  17 m", (op) => bigStyle(op, 560, C.amber, 64))}
      {L(a.sub_w, a.cta_w, "SUBSCRIBE: MISTERI BARU BESOK", (op) => labelStyle(op, 34))}
      {L(a.cta_w, a.tease_w, "KOMEN: GEMA ATAU GAUNG?", (op) => labelStyle(op, 36))}
      {L(a.tease_w, a.end_last, "BESOK: BUNYI SIRENE BERUBAH NADA", (op) => labelStyle(op, 34))}
    </>
  );
};

export const LF04: React.FC<LF04Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  for (const k of REQUIRED) if (!(k in tl.anchors)) throw new Error(`timeline.json is missing anchor "${k}"`);
  const a = guard(tl.anchors);
  const sc = t < a.bab1_w ? 1 : t < a.bab2_w ? 2 : t < a.bab3_w ? 3 : t < a.bab4_w ? 4 : t < a.bab5_w ? 5 : t < a.bab6_w ? 6 : t < a.bab7_w ? 7 : 8;
  const bg = sc === 1 ? C.skyTeal : sc === 2 ? C.skyTeal : sc === 3 ? C.skyTeal : sc === 4 ? C.roomWall : sc === 5 ? C.skyTeal : sc === 6 ? C.hallWall : sc === 7 ? C.sea : C.skyTeal;
  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT_S }}>
      <CameraRig t={t} a={a}>
        <Scene t={t} a={a} frame={frame} />
      </CameraRig>
      <Labels t={t} a={a} />
    </AbsoluteFill>
  );
};
