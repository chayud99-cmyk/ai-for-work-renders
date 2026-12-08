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
// - NO HANDS (v3, 8 Dec 2026 — the Bos rejected the v2 hands: "tangannya
//   makin jadi sampah"; procedural hands failed twice: v1 mannequin dangle,
//   v2 uncanny puppet). Both papers rest on the table at frame 0 and launch
//   off the table edge together at 'launch' (POV throw: fast ramp + camera
//   push + whoosh + launch streaks sell the throw impulse). The 2nd ball
//   drop is a SECOND SETUP: at ball_w the ball is back on the table edge
//   (the beat change + camera move mask the reset). At the end the plane
//   glides back and SETTLES on the table — no hand lifts it.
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
import { glowTexture, plasterTexture, setupEnv, woodTexture } from "./textures";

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
const PLANE_START_X = -2.0; // glide origin (the plane is already airborne here)
const PLANE_Z = 0.3;
const BALL_X = 0.35; // ball drop point (v3 loop-2: at 0.1 the falling ball
// grazed the plane's nose at t~4.0; 0.35 clears it. Loop #3 note from v2:
// at -0.9 the nearer ball occluded the plane's nose — nose is at -0.65)
const BALL_Z = 1.5;
const BALL_R = 0.5;
const BALL_TOSS_Y = 4.1; // ball hang height at the top of the toss (v3 loop-2:
// the ball must LOB HIGH over the plane — with HOLD_Y 3.3 it sat on the
// plane's nose at t~2.0. 4.1 clears the banked wing (top ~3.6) by ~0.3+.)
const HOLD_Y = 3.3; // plane glide start height (v3: no hand holds the ball)
// v3 rest poses (NO HANDS): both papers lie on the table at frame 0.
// Plane centre -1.7: the dart (2.6 long) spans -3.0..-0.4, nose overhanging
// the table edge (-2.0) — perched ready to launch. Ball at -3.7 (spans
// -4.2..-3.2): clear of the plane's tail (-3.0) in X — the two papers must
// not overlap at frame 0 or the dart stops reading (v3 loop-1 defect:
// ball at -2.8 hid the plane). Hook lookX -1.0 keeps the ball in frame.
// Rest y 2.22 = table top (1.8) + wingtip drop (0.42) so wingtips touch wood.
const PLANE_REST = { x: -1.7, y: 2.22, z: PLANE_Z };
const BALL_REST = { x: -3.7, y: TABLE.topY + BALL_R, z: 2.2 }; // ball on the table, left end
const BALL_EDGE = { x: -2.2, y: TABLE.topY + BALL_R, z: 1.5 }; // 2nd setup: ball on the table edge
const BALL_LAND2 = { x: -1.0, y: BALL_R, z: 1.5 }; // drop-2 landing, clear of the tape case
// Launch time comes from the timeline anchor 'launch' ('dilempar' start,
// take 34 = 1.48 s) — never a hardcoded literal (take 9 had 1.28 here).
const PLANE_END_X = 2.9; // far end of the outbound glide
const PLANE_END_Y = 1.9;
const TAPE = { x0: -2.0, x1: 2.9, z: 1.9 }; // tape runs along the floor

// ---- Plane flight path (shared by the scene and the camera) ----
const planePos = (t: number, A: Record<string, number>): { x: number; y: number; z: number; yaw: number; roll: number } => {
  // Outbound glide: launch -> number_end. Return glide: trans_w -> trans_end+0.8.
  // v3 (NO HANDS): the plane RESTS on the table until 'launch', then ramps
  // fast off the table edge (POV throw) onto the glide; at the end it
  // glides back and SETTLES on the table (no hand lifts it).
  const out = sstep((t - A.launch) / (A.number_end - A.launch));
  const ret = sstep((t - A.trans_w) / 1.6);
  const settled = sstep((t - (A.trans_end + 0.8)) / 0.8);
  const gx = PLANE_START_X + (PLANE_END_X - PLANE_START_X) * out;
  const gy = HOLD_Y + (PLANE_END_Y - HOLD_Y) * out;
  let x: number, y: number;
  if (t < A.launch) {
    x = PLANE_REST.x;
    y = PLANE_REST.y;
  } else if (ret <= 0) {
    // launch ramp (launch -> hook_end, 0.9 s): fast ease-out blend from the
    // table rest onto the glide curve — the throw impulse.
    const ramp = clamp01((t - A.launch) / 0.9);
    const e = 1 - (1 - ramp) * (1 - ramp); // easeOutQuad
    x = PLANE_REST.x + (gx - PLANE_REST.x) * e;
    y = PLANE_REST.y + (gy - PLANE_REST.y) * e;
  } else if (settled <= 0) {
    x = PLANE_END_X + (PLANE_REST.x - PLANE_END_X) * ret;
    y = PLANE_END_Y + (PLANE_REST.y - PLANE_END_Y) * ret;
  } else {
    x = PLANE_REST.x;
    y = PLANE_REST.y; // settled on the table — v3: no hand lift at the end
  }
  // gentle bob while gliding + banking: base bank 0.45 rad toward the
  // camera (loop #2: with roll 0 the dart reads as a thin sliver from the
  // front-side camera — the bank turns the wing top toward the lens) +
  // wobble 0.12. Flying covers the outbound AND the return glide.
  const flying = (t > A.launch ? 1 : 0) * (1 - settled);
  y += 0.06 * Math.sin(t * 2.4) * flying;
  const yaw = Math.PI * ret;
  const roll = (0.45 + 0.12 * Math.sin(t * 2.2)) * flying;
  return { x, y, z: PLANE_Z, yaw, roll };
};

// ---- Ball path (v3, NO HANDS) ----
// Rest on the table until 'launch' -> TOSSED with the plane (short arc to
// the drop point, hang at the top) -> drop 1 (payoff_w -> payoff_end) ->
// rest on the floor. The 2nd drop is a SECOND SETUP: at ball_w the ball is
// back on the table edge (the beat change + camera move mask the reset —
// standard explainer grammar, no hand to motivate it) -> rolls off the
// edge and drops straight down (ball_drop2 -> ball_end) -> rests on the
// floor for the rest of the video (no hand carries it back to the table).
const ballPos = (t: number, A: Record<string, number>): { x: number; y: number; z: number } => {
  const TOSS_END = 2.3; // end of the toss arc (before payoff_w 2.66)
  let x: number, y: number, z: number;
  if (t < A.launch) {
    x = BALL_REST.x;
    y = BALL_REST.y;
    z = BALL_REST.z;
  } else if (t < TOSS_END) {
    // Toss arc: the ball RISES before it travels — x follows easeInQuad
    // (slow start: the ball lingers left of the plane's tail while it
    // climbs) while y follows easeOutQuad + a lob bump, so the ball is
    // already high (bottom ~3.6) by the time its x crosses the plane's
    // span. v3 loop-2: with a shared easeOutQuad the ball sat on the
    // plane's nose at t~2.0. It peaks above BALL_TOSS_Y mid-arc.
    const p = (t - A.launch) / (TOSS_END - A.launch);
    const ex = p * p; // easeInQuad
    const ey = 1 - (1 - p) * (1 - p); // easeOutQuad
    x = BALL_REST.x + (BALL_X - BALL_REST.x) * ex;
    y = BALL_REST.y + (BALL_TOSS_Y - BALL_REST.y) * ey + 0.6 * Math.sin(Math.PI * p);
    z = BALL_REST.z + (BALL_Z - BALL_REST.z) * ex;
  } else if (t < A.payoff_w) {
    x = BALL_X;
    y = BALL_TOSS_Y; // hang at the top of the toss
    z = BALL_Z;
  } else if (t < A.ball_w) {
    // drop 1 + rest on the floor (tiny bounce after landing)
    const drop1 = easeInQuad((t - A.payoff_w) / (A.payoff_end - A.payoff_w));
    x = BALL_X;
    y = BALL_TOSS_Y - (BALL_TOSS_Y - BALL_R) * drop1;
    const b = t - A.payoff_end;
    if (b > 0 && b < 0.5) y += 0.12 * Math.sin((b / 0.5) * Math.PI) * (1 - b / 0.5);
    z = BALL_Z;
  } else if (t < A.ball_drop2) {
    // 2nd setup: resting on the table edge, about to roll off
    x = BALL_EDGE.x;
    y = BALL_EDGE.y;
    z = BALL_EDGE.z;
  } else if (t < A.ball_end) {
    // drop 2: rolls off the edge, falls straight down (tiny bounce)
    const drop2 = easeInQuad((t - A.ball_drop2) / (A.ball_end - A.ball_drop2));
    x = BALL_EDGE.x + (BALL_LAND2.x - BALL_EDGE.x) * drop2;
    y = BALL_EDGE.y - (BALL_EDGE.y - BALL_R) * drop2;
    const b = t - A.ball_end;
    if (b > 0 && b < 0.5) y += 0.1 * Math.sin((b / 0.5) * Math.PI) * (1 - b / 0.5);
    z = BALL_EDGE.z;
  } else {
    // rest on the floor (no hand carries it back to the table)
    x = BALL_LAND2.x;
    y = BALL_R;
    z = BALL_LAND2.z;
  }
  return { x, y, z };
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

// ---- Launch streaks (v3 POV-throw cue): thin speed lines trailing the
// plane during the 0.9 s launch ramp. They sit behind the plane (-X) and
// fade with `op`; positioned relative to the plane so they move with it.
const LaunchStreaks: React.FC<{ plane: { x: number; y: number; z: number }; op: number }> = ({ plane, op }) => {
  if (op <= 0.01) return null;
  const STREAKS = [
    { dx: -0.9, dy: 0.18, dz: -0.3, len: 1.1 },
    { dx: -1.2, dy: -0.05, dz: 0.25, len: 0.9 },
    { dx: -0.7, dy: 0.35, dz: 0.1, len: 0.8 },
    { dx: -1.5, dy: 0.05, dz: -0.55, len: 1.2 },
    { dx: -1.0, dy: -0.28, dz: -0.1, len: 0.7 },
  ];
  return (
    <group>
      {STREAKS.map((s, i) => (
        <mesh key={i} position={[plane.x + s.dx, plane.y + s.dy, plane.z + s.dz]}>
          <boxGeometry args={[s.len, 0.045, 0.045]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85 * op} />
        </mesh>
      ))}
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
  // v3 POV-throw cue: a small dolly push-in at the launch (peaks ~0.3 s
  // after 'launch', recovered by the end of the hook). Video orbit only —
  // verification stills (cam override) are unaffected.
  const launchPulse = sstep((t - A.launch) / 0.25) * (1 - sstep((t - (A.launch + 0.55)) / 0.55));
  const dist = cam
    ? (cam.dist ?? 18.0)
    : interpolate(t, K, [18, 18, 17.5, 17.5, 16.5, 16.5, 17.5, 17.5, 16.5, 16.5, 16, 16, 15.5, 15.5]) - 0.6 * launchPulse;
  const y = cam
    ? (cam.y ?? 3.6)
    : interpolate(t, K, [3.6, 3.6, 3.6, 3.6, 3.4, 3.4, 3.6, 3.6, 3.2, 3.2, 3.6, 3.6, 3.6, 3.6]);
  const lookY = cam
    ? (cam.lookY ?? 1.6)
    : interpolate(t, K, [1.6, 1.6, 1.7, 1.7, 1.9, 1.9, 1.4, 1.4, 1.2, 1.2, 1.8, 1.8, 1.8, 1.8]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [-1.0, -1.0, 0.1, 0.3, 0.4, 0.5, 0.1, 0.1, 0.5, 0.6, -0.8, -1.3, -1.3, -1.3]);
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

  // ---- Launch streaks (v3, NO HANDS): the POV-throw cue. Thin white
  // speed lines trailing the plane for the 0.9 s launch ramp, fading out
  // as the plane settles onto its glide. Without a hand, the ramp +
  // camera push + whoosh + these streaks are what sells "thrown".
  const streakOp = t < A.launch ? 0 : 0.75 * (1 - clamp01((t - A.launch) / 0.9));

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

      {/* Launch streaks (POV throw cue — see Scene, streakOp) */}
      <LaunchStreaks plane={plane} op={streakOp} />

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
