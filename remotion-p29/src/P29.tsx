// Part 29 — FULL 3D: the same sheet of paper, thrown together — a folded
// paper plane glides far, a crumpled ball drops straight down.
// 1080x1920, 24fps, 22.5s (540 frames, take 34 final). All motion
// driven by useCurrentFrame + words.json anchors (timeline.json). Camera
// via declarative CameraRig (no useFrame), per @remotion/three. Config
// keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A room: dusty-plum plaster wall (#7A5A7E) + skirting + wood floor
//   boards running into the distance + a wooden table at the left edge
//   (the launch point) + a warm window upper-left.
// - PAPER PLANE (hero): classic folded dart from reference-paper-plane.jpg
//   (Wikimedia Commons, Dietmar Rabich, "Papierflieger -- 2021 -- 7215",
//   CC BY-SA 4.0): long triangle in plan, sharp nose, raised centre keel,
//   two broad wings angled down ~33 deg from the keel — NOT a flat
//   triangle and NOT a jet with a fuselage. Built from 3 triangles
//   (2 wings + keel fin) + crease lines along the folds.
// - CRUMPLED BALL: from reference-crumpled-ball.jpg (Wikimedia Commons,
//   "Paperball 2.jpeg"): irregular lumpy sphere — icosphere with vertex
//   noise displacement + vertex-colour crease shading + protruding paper
//   flaps — NOT a smooth white sphere.
// - HANDS: two stylised hands at the table edge that release plane + ball
//   together (hook), retrieve the ball for the second drop, and return
//   both papers to the table for the micro-loop ending.
// - AIR-FLOW LINES: dashes streaming over/under the wings (lift beat) —
//   they MOVE (position cycles with t). LIFT ARROWS rise from the wings.
// - TAPE MEASURE: yellow tape unrolling along the floor during the number
//   beat, ticks appearing as it unrolls, "98,43 m" at the end.
//
// RULE 13 FIDELITY: the plane must read as a FOLDED PAPER DART (nose +
// keel + angled wings), the ball as CRUMPLED PAPER (lumps + creases).
// Verified in local stills (full-res + ~360 px, all camera angles incl.
// broadside) before the full render (see package §D).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27 (do not regress):
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (paper is dielectric: metalness 0).
// - Sprites (THREE.Sprite) always face the camera — used for the window glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P29Props, type Timeline } from "./timeline";
import { glowTexture, plasterTexture, setupEnv, skinTexture, woodTexture } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const easeInQuad = (x: number) => {
  const c = clamp01(x);
  return c * c;
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26/P27 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Layout (world units; floor y=0, wall at z=-1.35) ----
const TABLE = { x0: -4.5, x1: -2.0, z0: -0.6, z1: 2.6, topY: 1.8 };
const PLANE_START_X = -2.0; // plane hand, above the table (loop #2: -2.3 clipped the tail off-frame)
const PLANE_Z = 0.3;
const BALL_X = 0.1; // ball hand, right of the plane's nose (loop #3: at -0.9 the
// nearer ball occluded the plane's nose at the hook — nose is at -0.65)
const BALL_Z = 1.5;
const BALL_R = 0.5;
const HOLD_Y = 3.3; // hands hold plane + ball at this height
// Launch time comes from the timeline anchor 'launch' ('dilempar' start,
// take 34 = 1.48 s) — never a hardcoded literal (take 9 had 1.28 here).
const PLANE_END_X = 2.9; // far end of the outbound glide
const PLANE_END_Y = 1.9;
const TAPE = { x0: -2.0, x1: 2.9, z: 1.9 }; // tape runs along the floor

// ---- Plane flight path (shared by the scene and the camera) ----
const planePos = (t: number, A: Record<string, number>): { x: number; y: number; z: number; yaw: number; roll: number } => {
  // Outbound glide: launch -> number_end. Return glide: trans_w -> trans_end+0.8.
  // Hand lifts the plane at the very end (trans_end+0.8 -> end_last).
  const out = sstep((t - A.launch) / (A.number_end - A.launch));
  const ret = sstep((t - A.trans_w) / 1.6);
  const lift = sstep((t - (A.trans_end + 0.8)) / 0.8);
  let x: number, y: number;
  if (ret <= 0) {
    x = PLANE_START_X + (PLANE_END_X - PLANE_START_X) * out;
    y = HOLD_Y + (PLANE_END_Y - HOLD_Y) * out;
  } else if (lift <= 0) {
    x = PLANE_END_X + (-2.6 - PLANE_END_X) * ret;
    y = PLANE_END_Y + (2.25 - PLANE_END_Y) * ret;
  } else {
    x = -2.6;
    y = 2.25 + (2.9 - 2.25) * lift;
  }
  // gentle bob while gliding + banking: base bank 0.45 rad toward the
  // camera (loop #2: with roll 0 the dart reads as a thin sliver from the
  // front-side camera — the bank turns the wing top toward the lens) +
  // wobble 0.12. Flying covers the outbound AND the return glide.
  const flying = (t > A.launch ? 1 : 0) * (1 - lift);
  y += 0.06 * Math.sin(t * 2.4) * flying;
  const yaw = Math.PI * ret;
  const roll = (0.45 + 0.12 * Math.sin(t * 2.2)) * flying;
  return { x, y, z: PLANE_Z, yaw, roll };
};

// ---- Ball path ----
// Drop 1: release payoff_w (2.66) -> land payoff_end (5.44). Held in hand
// until then. Pickup: hand descends ball_w (10.82) -> grabs ~ball_pickup
// (12.16, end of 'padat,'), rises to HOLD_Y by ball beat 'jadi' (14.16).
// Drop 2: ball_drop2 (14.16) -> land ball_end (15.34). Trans: hand
// carries the ball to the table (trans_w 19.46 -> placed by 21.06).
const ballPos = (t: number, A: Record<string, number>): { x: number; y: number; z: number } => {
  const drop1 = easeInQuad((t - A.payoff_w) / (A.payoff_end - A.payoff_w));
  const up2 = sstep((t - A.ball_pickup) / (A.ball_drop2 - A.ball_pickup));
  const drop2 = easeInQuad((t - A.ball_drop2) / (A.ball_end - A.ball_drop2));
  let x = BALL_X;
  let y: number;
  if (t < A.payoff_w) {
    y = HOLD_Y;
  } else if (t < A.ball_w) {
    // drop 1 + rest on the floor (tiny bounce after landing)
    y = HOLD_Y - (HOLD_Y - BALL_R) * drop1;
    const b = t - A.payoff_end;
    if (b > 0 && b < 0.5) y += 0.12 * Math.sin((b / 0.5) * Math.PI) * (1 - b / 0.5);
  } else if (t < A.ball_drop2) {
    // pickup: ball stays on the floor until the hand grabs it (~ball_pickup),
    // then rises with the hand back to HOLD_Y
    y = BALL_R + (HOLD_Y - BALL_R) * up2;
  } else if (t < A.trans_w) {
    // drop 2 + rest on the floor (tiny bounce after landing)
    y = HOLD_Y - (HOLD_Y - BALL_R) * drop2;
    const b = t - A.ball_end;
    if (b > 0 && b < 0.5) y += 0.1 * Math.sin((b / 0.5) * Math.PI) * (1 - b / 0.5);
  } else {
    // carried to the table by the hand (grab at trans_w+0.8, placed by +1.6)
    const carry2 = sstep((t - (A.trans_w + 0.8)) / 0.8);
    x = BALL_X + (-3.0 - BALL_X) * carry2;
    y = BALL_R + (TABLE.topY + BALL_R - BALL_R) * carry2;
  }
  return { x, y, z: BALL_Z };
};

// ---- Paper plane geometry (from reference-paper-plane.jpg) ----
// Classic folded dart: nose N, tail centre T, tail corners L/R, keel
// bottom K. Wings are flat triangles N-T-L and N-R-T; the keel fin is
// the vertical triangle N-K-T under the ridge. Wing drop: keel y 0.08
// at the tail centre -> outer corner y -0.42 over z 0.85 = ~31 deg.
function buildPlaneGeometry(): THREE.BufferGeometry {
  const N: [number, number, number] = [1.35, 0.3, 0];
  const T: [number, number, number] = [-1.25, 0.08, 0];
  const L: [number, number, number] = [-1.25, -0.42, -0.85];
  const R: [number, number, number] = [-1.25, -0.42, 0.85];
  const K: [number, number, number] = [-1.25, -0.38, 0];
  const tris: [number, number, number][][] = [
    [N, T, L], // left wing
    [N, R, T], // right wing
    [N, K, T], // keel fin (vertical, under the ridge)
  ];
  const pos: number[] = [];
  for (const tri of tris) for (const v of tri) pos.push(...v);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// Crease lines on the wings: thin dark strips from the nose to the
// mid-trailing-edge of each wing, laid 0.012 above the wing surface.
const Crease: React.FC<{ from: [number, number, number]; to: [number, number, number] }> = ({ from, to }) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const mid: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(dx / len, dy / len, dz / len).normalize(),
  );
  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[0.012, 0.012, len, 6]} />
      <meshStandardMaterial color={C.paperCrease} roughness={0.9} metalness={0} transparent opacity={0.55} />
    </mesh>
  );
};

const PaperPlane: React.FC<{ pos: { x: number; y: number; z: number; yaw: number; roll: number } }> = ({ pos }) => {
  const geo = useMemo(() => buildPlaneGeometry(), []);
  // crease endpoints (same coords as the geometry, lifted 0.012 along Y
  // — the wing surface is shallow enough that a +Y lift reads on-surface)
  // Nested groups: outer yaws the plane, inner banks it about its own
  // flight axis (local X). A single Euler [0, yaw, roll] would pitch
  // instead of bank (rotation order).
  return (
    <group position={[pos.x, pos.y, pos.z]} rotation={[0, pos.yaw, 0]}>
      <group rotation={[pos.roll, 0, 0]}>
        <mesh geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial color={C.paperWhite} roughness={0.85} metalness={0} side={THREE.DoubleSide} />
        </mesh>
        {/* centre ridge crease (nose -> tail centre, on top of the keel) */}
        <Crease from={[1.35, 0.315, 0]} to={[-1.25, 0.095, 0]} />
        {/* wing fold lines (nose -> mid trailing edge, each wing) */}
        <Crease from={[1.35, 0.315, 0]} to={[-1.25, -0.17, -0.425]} />
        <Crease from={[1.35, 0.315, 0]} to={[-1.25, -0.17, 0.425]} />
      </group>
    </group>
  );
};

// ---- Crumpled ball geometry (from reference-crumpled-ball.jpg) ----
// Icosahedron + deterministic vertex-noise displacement + vertex-colour
// crease shading (inward vertices darker) + flat shading for the faceted
// paper look + 6 small protruding paper flaps.
function buildBallGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(BALL_R, 2);
  const rnd = mulberry32(2907);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  const v = new THREE.Vector3();
  // per-vertex pseudo-random displacement (hash on the vertex index so
  // shared vertices stay welded — icosahedron detail 2 is non-indexed
  // in three r187? IcosahedronGeometry IS indexed; displace by position
  // key instead so duplicated positions move together).
  const seen = new Map<string, number>();
  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    let d = seen.get(key);
    if (d === undefined) {
      d = (rnd() - 0.5) * 0.32;
      seen.set(key, d);
    }
    const n = v.clone().normalize();
    v.addScaledVector(n, d);
    posAttr.setXYZ(i, v.x, v.y, v.z);
    // crease shading: pushed-in vertices read as shadowed folds
    const shade = 1 + Math.min(0, d) * 2.2;
    colors.push(0.968 * shade, 0.953 * shade, 0.918 * shade);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const FLAPS: { p: [number, number, number]; q: THREE.Quaternion; s: number }[] = (() => {
  const rnd = mulberry32(2911);
  const dirs: [number, number, number][] = [
    [0.7, 0.7, 0.2], [-0.6, 0.75, -0.3], [0.2, -0.8, 0.55],
    [-0.75, -0.4, 0.5], [0.1, 0.3, -0.95], [-0.3, 0.9, 0.35],
  ];
  return dirs.map((d) => {
    const n = new THREE.Vector3(...d).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    return { p: [n.x * BALL_R * 0.92, n.y * BALL_R * 0.92, n.z * BALL_R * 0.92] as [number, number, number], q, s: 0.8 + rnd() * 0.5 };
  });
})();

const CrumpledBall: React.FC<{ pos: { x: number; y: number; z: number }; t: number; A: Record<string, number> }> = ({ pos, t, A }) => {
  const geo = useMemo(() => buildBallGeometry(), []);
  // slow tumble while falling, still on the floor (a crumpled ball is
  // not perfectly still — it settles; rotation stops once it rests)
  const spin = sstep((t - A.payoff_w) / 0.4) * (1 - sstep((t - A.payoff_end) / 0.3))
    + sstep((t - A.ball_drop2) / 0.4) * (1 - sstep((t - A.ball_end) / 0.3));
  return (
    <group position={[pos.x, pos.y, pos.z]} rotation={[spin * 1.2, spin * 0.8, spin * 0.5]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0} flatShading />
      </mesh>
      {FLAPS.map((f, i) => (
        <mesh key={i} position={f.p} quaternion={f.q} scale={[1, f.s, 1]} castShadow={false}>
          <coneGeometry args={[0.16, 0.34, 4]} />
          <meshStandardMaterial color={C.paperWhite} roughness={0.9} metalness={0} flatShading />
        </mesh>
      ))}
    </group>
  );
};

// ---- Realistic hand (hand-fix loop, 8 Dec 2026 — the Bos rejected the
// v1 hands: "sangat ga real"). Reference: Wikimedia Commons "Pinch-01.jpg"
// + "Hand with Pin.jpg" (CC0) — a real pinch is thumb pad + index
// fingertip meeting, the OTHER fingers folded into the palm, knuckles in a
// row, nails on the back of the fingertips, wrist flowing into a forearm
// that exits the frame (never a stump ending mid-air).
// What was wrong in v1 (verified from the render frames f01/f06/f12/f21):
// only 2 fingers, straight cylinders + ball tips, no joints / curl /
// nails; palm a featureless ball; wrist a short tube ending mid-air; and
// the hands PARKED high in frame (y 5.8-6.4) for seconds, dangling.
// Local frame: origin = grip point, +Y up toward the palm, BACK of the
// hand faces the camera (+Z), fingers point down (-Y) and curl toward -Z
// (under the palm). `open` 0 = pinched (holding), 1 = spread (released).
// `side` +1 = right hand (thumb on -X), -1 = left hand (thumb on +X).
// `reach` rotates the finger assembly about Z so the fingertips reach
// sideways (side grip on the plane keel). `armLen` = sleeve length, long
// enough that the arm always exits the left edge from the worst grip spot.
const SKIN_R = 0.6;

const SkinMat: React.FC<{ skin: THREE.CanvasTexture }> = ({ skin }) => (
  <meshStandardMaterial map={skin} color="#FFFFFF" roughness={SKIN_R} metalness={0} />
);

// One articulated finger: 3 segments with knuckle spheres, tapering radii,
// progressive curl (proximal < middle < distal). `curl` 0..1 multiplies
// the base joint angles. Nail on the back (+Z) of the fingertip.
const Finger: React.FC<{
  base: [number, number, number];
  splay: number;
  scale: number;
  curl: number;
  skin: THREE.CanvasTexture;
}> = ({ base, splay, scale, curl, skin }) => {
  const L = [0.27, 0.21, 0.17].map((v) => v * scale);
  const R = [0.082, 0.072, 0.06].map((v) => v * scale);
  const A = [0.32, 0.48, 0.38].map((v) => v * curl);
  return (
    <group position={base} rotation={[0, 0, splay]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[R[0], 12, 12]} />
        <SkinMat skin={skin} />
      </mesh>
      <mesh position={[0, -L[0] / 2, 0]}>
        <cylinderGeometry args={[R[1], R[0], L[0], 12]} />
        <SkinMat skin={skin} />
      </mesh>
      <group position={[0, -L[0], 0]} rotation={[A[0], 0, 0]}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[R[1], 12, 12]} />
          <SkinMat skin={skin} />
        </mesh>
        <mesh position={[0, -L[1] / 2, 0]}>
          <cylinderGeometry args={[R[2], R[1], L[1], 12]} />
          <SkinMat skin={skin} />
        </mesh>
        <group position={[0, -L[1], 0]} rotation={[A[1], 0, 0]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[R[2], 12, 12]} />
            <SkinMat skin={skin} />
          </mesh>
          <mesh position={[0, -L[2] / 2, 0]}>
            <cylinderGeometry args={[R[2] * 0.92, R[2], L[2], 12]} />
            <SkinMat skin={skin} />
          </mesh>
          <group position={[0, -L[2], 0]} rotation={[A[2], 0, 0]}>
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[R[2] * 0.95, 12, 12]} />
              <SkinMat skin={skin} />
            </mesh>
            {/* nail: flattened ellipsoid on the back of the fingertip */}
            <mesh position={[0, 0.01, R[2] * 0.55]} rotation={[0.35, 0, 0]} scale={[1, 1.25, 0.45]}>
              <sphereGeometry args={[R[2] * 0.95, 12, 12]} />
              <meshStandardMaterial color={C.nail} roughness={0.35} metalness={0} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};

// Thumb: 2 segments, base on the palm side (thenar), angled across the
// palm so its tip meets the index fingertip at the grip point when
// pinched. `curl` 0..1 like Finger.
const Thumb: React.FC<{
  base: [number, number, number];
  side: number;
  curl: number;
  skin: THREE.CanvasTexture;
}> = ({ base, side, curl, skin }) => {
  const L = [0.24, 0.2];
  const R = [0.088, 0.072];
  const A = [0.4, 0.5].map((v) => v * curl);
  return (
    <group position={base} rotation={[0.15, 0, side * 0.7]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[R[0], 12, 12]} />
        <SkinMat skin={skin} />
      </mesh>
      <mesh position={[0, -L[0] / 2, 0]}>
        <cylinderGeometry args={[R[1], R[0], L[0], 12]} />
        <SkinMat skin={skin} />
      </mesh>
      <group position={[0, -L[0], 0]} rotation={[A[0], 0, 0]}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[R[1], 12, 12]} />
          <SkinMat skin={skin} />
        </mesh>
        <mesh position={[0, -L[1] / 2, 0]}>
          <cylinderGeometry args={[R[1] * 0.92, R[1], L[1], 12]} />
          <SkinMat skin={skin} />
        </mesh>
        <group position={[0, -L[1], 0]} rotation={[A[1], 0, 0]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[R[1] * 0.95, 12, 12]} />
            <SkinMat skin={skin} />
          </mesh>
          <mesh position={[0, 0.01, R[1] * 0.55]} rotation={[0.35, 0, 0]} scale={[1, 1.25, 0.45]}>
            <sphereGeometry args={[R[1] * 1.1, 12, 12]} />
            <meshStandardMaterial color={C.nail} roughness={0.35} metalness={0} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

const Hand: React.FC<{
  x: number;
  y: number;
  z: number;
  open: number;
  tilt?: number;
  side?: number;
  reach?: number;
  armLen?: number;
  skin: THREE.CanvasTexture;
}> = ({ x, y, z, open, tilt = 0, side = 1, reach = 0, armLen = 4, skin }) => {
  const pinch = 1 - open; // 1 = pinched (holding), 0 = open (released)
  // Per-finger curl factors: index + thumb meet at the grip; the other
  // fingers stay folded into the palm (a real pinch — see Pinch-01.jpg).
  // Relaxed open fingers are never straight (curl >= 0.15).
  const curls = {
    index: 0.15 + 0.45 * pinch,
    middle: 0.45 + 0.45 * pinch,
    ring: 0.45 + 0.45 * pinch,
    pinky: 0.5 + 0.45 * pinch,
    thumb: 0.2 + 0.4 * pinch,
  };
  // Finger bases along the palm's lower edge (right-hand layout; the
  // thumb side is mirrored by `side`, fingers are near-symmetric).
  const fingerBaseY = 0.34;
  const fingerBaseZ = 0.1;
  const thumbX = -side * 0.3;
  return (
    <group position={[x, y, z]} rotation={[0, 0, tilt]}>
      {/* palm: broad + flat, NOT a ball (v2 loop-1 palm read as an egg) */}
      <mesh position={[0, 0.52, 0]} scale={[1.25, 0.42, 1.0]}>
        <sphereGeometry args={[0.3, 20, 20]} />
        <SkinMat skin={skin} />
      </mesh>
      {/* thenar eminence (thumb mound) */}
      <mesh position={[thumbX * 0.85, 0.42, 0.12]} scale={[1, 0.7, 1.0]}>
        <sphereGeometry args={[0.12, 14, 14]} />
        <SkinMat skin={skin} />
      </mesh>
      {/* fingers + thumb (reach rotates the whole grip sideways) */}
      <group rotation={[0, 0, reach]}>
        <Finger base={[-0.26, fingerBaseY, fingerBaseZ]} splay={0.3} scale={0.95} curl={curls.index} skin={skin} />
        <Finger base={[-0.09, fingerBaseY, fingerBaseZ]} splay={0.1} scale={1.0} curl={curls.middle} skin={skin} />
        <Finger base={[0.09, fingerBaseY, fingerBaseZ]} splay={-0.1} scale={0.95} curl={curls.ring} skin={skin} />
        <Finger base={[0.25, fingerBaseY, fingerBaseZ]} splay={-0.3} scale={0.72} curl={curls.pinky} skin={skin} />
        <Thumb base={[thumbX, 0.44, 0.12]} side={side} curl={curls.thumb} skin={skin} />
      </group>
      {/* wrist + forearm: skin for a short stretch, then a sleeve with a
          slight elbow bend — a straight uniform tube reads as a pipe,
          not an arm (loop-1 defect). Lean 1.1 rad: the arm enters from
          the LEFT and exits the left edge from the worst grip spot,
          never through the top. */}
      <group position={[0, 0.78, -0.05]} rotation={[0, 0, 1.1]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.2, 0.23, 1.0, 14]} />
          <SkinMat skin={skin} />
        </mesh>
        <group position={[0, 1.0, 0]} rotation={[0, 0, -0.35]}>
          {/* cuff ring where the sleeve meets the wrist */}
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.23, 0.23, 0.14, 14]} />
            <meshStandardMaterial color={C.sleeve} roughness={0.9} metalness={0} />
          </mesh>
          <mesh position={[0, 0.14 + armLen / 2, 0]}>
            <cylinderGeometry args={[0.21, 0.19, armLen, 14]} />
            <meshStandardMaterial color={C.sleeve} roughness={0.9} metalness={0} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ---- Air-flow dashes (lift beat): thin dashes streaming past the wings.
// Position cycles with t (modulo wrap) so they visibly MOVE (Rule 14).
const FLOW_DASHES = (() => {
  const out: { y: number; z: number; phase: number; len: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const above = i % 2 === 0;
    out.push({
      y: above ? 0.55 + (i % 4) * 0.14 : -0.55 - (i % 4) * 0.12,
      z: (i % 3 - 1) * 0.45,
      phase: i * 0.41,
      len: 0.5 + (i % 3) * 0.12,
    });
  }
  return out;
})();

const AirFlow: React.FC<{ t: number; plane: { x: number; y: number; z: number }; op: number }> = ({ t, plane, op }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {FLOW_DASHES.map((d, i) => {
        // stream from 1.6 behind the nose to 1.6 past the tail, wrapping
        const lx = (((d.phase + t * 2.2) % 3.2) + 3.2) % 3.2 - 1.6;
        // slight arc over the wing for the above-wing lines
        const arc = d.y > 0 ? 0.18 * Math.max(0, 1 - Math.abs(lx) / 1.4) : 0;
        return (
          <mesh key={i} position={[plane.x + lx, plane.y + d.y + arc, plane.z + d.z]} rotation={[0, 0, 0]}>
            <boxGeometry args={[d.len, 0.035, 0.035]} />
            <meshBasicMaterial color={C.airflow} transparent opacity={0.85 * op} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Lift arrows: two soft arrows rising from the wings (lift beat) ----
const LiftArrows: React.FC<{ t: number; plane: { x: number; y: number; z: number }; op: number }> = ({ t, plane, op }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {[0, 1].map((i) => {
        const cyc = ((t * 0.7 + i * 0.6) % 1.2) / 1.2;
        const y = plane.y + 0.55 + cyc * 0.75;
        const fade = cyc > 0.75 ? (1 - cyc) / 0.25 : 1;
        return (
          <group key={i} position={[plane.x + (i === 0 ? -0.5 : 0.5), y, plane.z + (i === 0 ? -0.4 : 0.4)]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.42, 10]} />
              <meshBasicMaterial color={C.liftArrow} transparent opacity={0.8 * op * fade} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <coneGeometry args={[0.13, 0.3, 12]} />
              <meshBasicMaterial color={C.liftArrow} transparent opacity={0.8 * op * fade} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---- Drag arrows (ball beat): tiny up-arrows above the falling ball ----
const DragArrows: React.FC<{ t: number; ball: { x: number; y: number; z: number }; op: number }> = ({ t, ball, op }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {[0, 1].map((i) => {
        const cyc = ((t * 0.9 + i * 0.5) % 1.0);
        return (
          <mesh key={i} position={[ball.x + (i === 0 ? -0.25 : 0.25), ball.y + 0.75 + cyc * 0.35, ball.z]}>
            <coneGeometry args={[0.09, 0.22, 10]} />
            <meshBasicMaterial color={C.airflow} transparent opacity={0.7 * op * (1 - cyc)} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Tape measure (number beat): yellow tape unrolling along the floor ----
const TAPE_TICKS = Array.from({ length: 15 }, (_, i) => (i + 1) * 0.3);
const TapeMeasure: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const p = sstep((t - A.number_w) / 1.4); // unroll 0 -> 1 across the beat
  const len = p * (TAPE.x1 - TAPE.x0);
  const op = win(t, A.number_w - 0.3, A.number_end + 0.4);
  if (op <= 0.01) return null;
  return (
    <group position={[0, 0, TAPE.z]}>
      {/* tape case at the start */}
      <mesh position={[TAPE.x0 - 0.1, 0.16, 0]} castShadow>
        <boxGeometry args={[0.55, 0.32, 0.3]} />
        <meshStandardMaterial color={C.tapeYellow} roughness={0.45} metalness={0} />
      </mesh>
      <mesh position={[TAPE.x0 - 0.1, 0.34, 0]}>
        <boxGeometry args={[0.16, 0.06, 0.12]} />
        <meshStandardMaterial color={C.tapeRed} roughness={0.5} metalness={0} />
      </mesh>
      {/* unrolling strip (grows in +X) */}
      {len > 0.02 && (
        <mesh position={[TAPE.x0 + len / 2, 0.035, 0]} receiveShadow>
          <boxGeometry args={[len, 0.03, 0.42]} />
          <meshStandardMaterial color={C.tapeYellow} roughness={0.45} metalness={0} />
        </mesh>
      )}
      {/* tick marks appear as the tape passes them */}
      {TAPE_TICKS.map((tx, i) => {
        if (tx > len) return null;
        return (
          <mesh key={i} position={[TAPE.x0 + tx, 0.055, 0]}>
            <boxGeometry args={[0.03, 0.012, i % 5 === 4 ? 0.4 : 0.22]} />
            <meshStandardMaterial color={C.ink} roughness={0.6} metalness={0} />
          </mesh>
        );
      })}
      {/* red end tab at the tape tip */}
      {len > 0.02 && (
        <mesh position={[TAPE.x0 + len, 0.06, 0]}>
          <boxGeometry args={[0.1, 0.07, 0.44]} />
          <meshStandardMaterial color={C.tapeRed} roughness={0.5} metalness={0} />
        </mesh>
      )}
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-object shot
// through the hook (the paradox, both thrown), favour the plane as it
// glides, pull in for the lift close-up, follow the ball drop, favour the
// tape for the number beat, pull back for the transition + CTA, and land
// on the opening pose at 22.5 s (micro-loop).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.lift_w, A.lift_end, A.ball_w, A.ball_end, A.number_w, A.number_end, A.trans_w, A.trans_end, A.cta_w, DURATION_S];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.05, -0.05, -0.04, -0.04, -0.03, -0.03, -0.04, -0.04, -0.02, -0.02, -0.04, -0.04, -0.05, -0.05]);
  const dist = cam
    ? (cam.dist ?? 18.0)
    : interpolate(t, K, [18, 18, 17.5, 17.5, 16.5, 16.5, 17.5, 17.5, 16.5, 16.5, 16, 16, 15.5, 15.5]);
  const y = cam
    ? (cam.y ?? 3.6)
    : interpolate(t, K, [3.6, 3.6, 3.6, 3.6, 3.4, 3.4, 3.6, 3.6, 3.2, 3.2, 3.6, 3.6, 3.6, 3.6]);
  const lookY = cam
    ? (cam.lookY ?? 1.6)
    : interpolate(t, K, [1.6, 1.6, 1.7, 1.7, 1.9, 1.9, 1.4, 1.4, 1.2, 1.2, 1.8, 1.8, 1.8, 1.8]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0, 0, 0.1, 0.3, 0.4, 0.5, 0.1, 0.1, 0.5, 0.6, -0.8, -1.3, -1.3, -1.3]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(lookX, lookY, 0);
  return null;
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);

  const wood = woodTexture();
  const plaster = plasterTexture();
  const glow = glowTexture();
  // Floor boards run INTO the distance (along z): rotate the wood texture
  // 90 deg on a clone so the table keeps its horizontal planks.
  const floorWood = useMemo(() => {
    const f = wood.clone();
    f.center.set(0.5, 0.5);
    f.rotation = Math.PI / 2;
    f.needsUpdate = true;
    return f;
  }, [wood]);
  const plane = planePos(t, A);
  const ball = ballPos(t, A);

  const skin = skinTexture();

  // ---- Hands (grip-point based: the Hand origin IS the pinch point) ----
  // HAND-FIX loop (8 Dec 2026): v1 parked the hands HIGH in frame
  // (y 5.8-6.4, dangling like mannequins) and the return hand landed
  // ON TOP of the plane, occluding it. New staging: hands never park
  // in frame — they withdraw OFF-FRAME LEFT at grip height (x -5.4)
  // and only enter for a real grip. Hand A returns from the left at
  // plane height and grips the keel from the SIDE (palm left of the
  // plane, fingers reaching right with `reach`), so the plane stays
  // fully visible. Hand B enters from the left at floor level for the
  // pickup and the carry — no top-left entry, no high park.
  const handAOpen = sstep((t - A.launch) / 0.25) * (1 - sstep((t - (A.trans_end + 0.8)) / 0.3));
  const handAWithdraw = sstep((t - A.launch) / 0.6);
  const handAReturn = sstep((t - (A.trans_end + 0.4)) / 0.6);
  const gripAF = Math.max(1 - handAWithdraw, handAReturn);
  // Side grip: palm 0.55 left of the keel, fingers reach right onto it
  // (reach 0.9); grip Y sits at keel height, not above the plane.
  const gripAX = (-5.4) + (plane.x - 0.55 - -5.4) * gripAF;
  const gripAY = 3.6 + (plane.y + 0.28 - 3.6) * gripAF;
  const gripAZ = -0.3 + (PLANE_Z - -0.3) * gripAF;
  const gripAReach = 0.9 * gripAF;
  // Hand B (ball): grips the ball top; keyframed through hold / withdraw /
  // pickup / rise / release / withdraw / carry-to-table. Grip Y = ball
  // top (ball.y + 0.5): hold 3.8, floor 1.0, table 2.8. Off-frame park
  // is x -5.4 at grip height — never a high park.
  const handBOpen = sstep((t - A.payoff_w) / 0.25) * (1 - sstep((t - A.ball_pickup) / 0.3))
    + sstep((t - A.ball_drop2) / 0.25) * (1 - sstep((t - A.trans_w) / 0.3));
  const gripBX = interpolate(t,
    [0, A.payoff_w, A.payoff_w + 0.5, A.ball_pickup, A.ball_drop2, A.ball_end, A.trans_w + 0.8, A.trans_w + 1.6, DURATION_S],
    [BALL_X, BALL_X, -5.4, BALL_X, BALL_X, -5.4, BALL_X, -3.0, -3.0]);
  const gripBY = interpolate(t,
    [0, A.payoff_w, A.payoff_w + 0.5, A.ball_w + 0.6, A.ball_pickup, A.ball_drop2, A.ball_end, A.trans_w + 0.8, A.trans_w + 1.6, DURATION_S],
    [3.8, 3.8, 3.6, 3.6, 1.0, 3.8, 3.6, 1.0, 2.8, 2.8]);

  // ---- Beat opacities ----
  const liftOp = win(t, A.lift_w, A.lift_end);
  const dragOp = (t > A.ball_drop2 && t < A.ball_end) ? win(t, A.ball_drop2, A.ball_end) : 0;

  return (
    <>
      <fog attach="fog" args={[C.bg, 20, 38]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={2.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#B9C8E8" />
      <directionalLight position={[-2, 1, 6]} intensity={0.4} color="#FFE8C0" />
      <pointLight position={[0, 3, 7]} intensity={3} color="#FFE8C0" distance={14} decay={2} />

      {/* Room: dusty-plum plaster wall + skirting + wood floor + window */}
      <mesh position={[0, 4, -1.35]} receiveShadow>
        <boxGeometry args={[30, 10, 0.3]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* skirting board where wall meets floor */}
      <mesh position={[0, 0.18, -1.18]} receiveShadow>
        <boxGeometry args={[30, 0.36, 0.08]} />
        <meshStandardMaterial color={C.skirting} roughness={0.6} metalness={0} />
      </mesh>
      {/* window: bright warm pane + glow (upper left) */}
      <mesh position={[-2.8, 5.2, -1.10]} receiveShadow={false}>
        <boxGeometry args={[2.6, 3.0, 0.08]} />
        <meshBasicMaterial color={C.windowWarm} />
      </mesh>
      <mesh position={[-2.8, 5.2, -1.16]} receiveShadow={false}>
        <boxGeometry args={[2.9, 3.3, 0.04]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      <sprite position={[-2.8, 5.2, -0.85]} scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={glow} color={C.windowWarm} transparent opacity={0.28} depthWrite={false} />
      </sprite>
      {/* wood floor (boards running into the distance) */}
      <mesh position={[0, -0.06, 5]} receiveShadow>
        <boxGeometry args={[16, 0.12, 14]} />
        <meshStandardMaterial map={floorWood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* wooden table at the left edge (the launch point) */}
      <mesh position={[(TABLE.x0 + TABLE.x1) / 2, TABLE.topY - 0.06, (TABLE.z0 + TABLE.z1) / 2]} receiveShadow>
        <boxGeometry args={[TABLE.x1 - TABLE.x0, 0.12, TABLE.z1 - TABLE.z0]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[(TABLE.x0 + TABLE.x1) / 2, TABLE.topY / 2 - 0.12, (TABLE.z0 + TABLE.z1) / 2]} receiveShadow>
        <boxGeometry args={[TABLE.x1 - TABLE.x0, TABLE.topY - 0.12, TABLE.z1 - TABLE.z0]} />
        <meshStandardMaterial color="#6B4A2F" roughness={0.6} metalness={0} envMapIntensity={0.3} />
      </mesh>
      <ContactShadows
        position={[0, 0.02, 1.0]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* The plane + the ball */}
      <PaperPlane pos={plane} />
      <CrumpledBall pos={ball} t={t} A={A} />

      {/* Air-flow lines + lift arrows (lift beat) */}
      <AirFlow t={t} plane={plane} op={liftOp} />
      <LiftArrows t={t} plane={plane} op={liftOp} />
      {/* Drag arrows (ball beat, while the ball falls the 2nd time) */}
      <DragArrows t={t} ball={ball} op={dragOp} />

      {/* Tape measure (number beat) */}
      <TapeMeasure t={t} A={A} />

      {/* Hands (tilt opens with the fingers so a withdrawn hand angles
          away instead of dangling straight down like legs) */}
      <Hand x={gripAX} y={gripAY} z={gripAZ} open={clamp01(handAOpen)} tilt={0.1 + clamp01(handAOpen) * 0.4} side={1} reach={gripAReach} armLen={3.6} skin={skin} />
      <Hand x={gripBX} y={gripBY} z={BALL_Z} open={clamp01(handBOpen)} tilt={-0.1 - clamp01(handBOpen) * 0.4} side={-1} reach={0} armLen={6.0} skin={skin} />

      <CameraRig t={t} A={A} cam={cam} />
    </>
  );
};

const Labels: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  // On-screen text layers (HTML overlay, NOT in the 3D canvas).
  // All text inside x=150-930, y<=1350 (20:9 crop rule).
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.payoff_w, id: "labels-hook" },
    { t0: A.payoff_w, t1: A.lift_w, id: "pill-payoff" },
    { t0: A.lift_w, t1: A.lift_end, id: "pill-lift" },
    { t0: A.ball_w, t1: A.ball_end, id: "pill-ball" },
    { t0: A.number_w, t1: A.number_end, id: "number-9843" },
    { t0: A.cta_w, t1: A.end_last, id: "pill-cta" },
  ];
  const op = (id: string): number => {
    const L = LAYERS.find((l) => l.id === id);
    if (!L) throw new Error(`layer ${id} missing`);
    return win(t, L.t0, L.t1);
  };
  const pill: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    transform: "translateX(-50%)",
    backgroundColor: C.pillWhite,
    color: C.ink,
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    borderRadius: 44,
    padding: "14px 30px",
    whiteSpace: "nowrap",
    boxShadow: "0 4px 18px rgba(0,0,0,0.35)",
  };
  return (
    <>
      <div
        style={{
          position: "absolute", left: "50%", top: 170, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 54, color: "#FFFFFF",
          textShadow: "0 2px 10px rgba(0,0,0,0.8), 0 0 2px #000",
          opacity: op("labels-hook"),
          whiteSpace: "nowrap",
        }}
      >
        KERTAS SAMA, NASIB BEDA
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        PESAWAT MELAYANG, BOLA JATUH
      </div>

      <div style={{ ...pill, top: 300, fontSize: 40, opacity: op("pill-lift") }}>
        SAYAP BELOKKAN UDARA
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-ball") }}>
        BOLA KECIL, UDARA TAK MENAHAN
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("number-9843"),
          whiteSpace: "nowrap",
        }}
      >
        98,43 m
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        PESAWAT atau BOLA?
      </div>
    </>
  );
};

export const P29: React.FC<P29Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 3.6, 18.0] }}
        style={{ backgroundColor: C.bg }}
        onCreated={setupEnv}
      >
        <Scene tl={tl} cam={cam} />
      </ThreeCanvas>
      {/* photographic vignette (CSS gradient, not an image) — same as the
          realism sample; adds depth without touching the scene palette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(0,0,0,0.25) 100%)",
          pointerEvents: "none",
        }}
      />
      <Labels tl={tl} />
    </AbsoluteFill>
  );
};
