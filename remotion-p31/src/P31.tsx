// Part 31 — FULL 3D: a yo-yo thrown down sleeps spinning at the bottom
// of its string, then climbs back up on the wind — vs a plain disc
// dropped from the same height, which just falls and stays down.
// 1080x1920, 24fps, 425 frames (17.71 s, take 1 PROVISIONAL — the locked
// take re-times everything via timeline.json; see build_timeline_p31.py).
// All motion driven by useCurrentFrame + words.json anchors. Camera via
// declarative CameraRig (no useFrame), per @remotion/three. Config keeps
// swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A room: muted-forest-green plaster wall (#33543A) + skirting + wood
//   floor boards running into the distance + a warm window upper-left +
//   a wooden table at the left edge (set dressing; NOT the launch point).
// - YO-YO (hero): from reference-yoyo-wooden.jpg (Wikimedia Commons,
//   wooden yo-yo: two painted discs with a visible gap, string loop,
//   axle cap) + reference-yoyo.jpg (side diagram: circle + string):
//   TWO discs (radius 0.55, thickness 0.22, gap 0.28) joined by a short
//   axle (r 0.12), string wound around the axle, painted stripe on each
//   disc face so the spin reads — NOT a flat disc and NOT a ball.
// - PLAIN DISC (piringan): from reference-disc.jpg (Wikimedia Commons,
//   white flying disc: ONE thin flat disc): a single thin cylinder
//   (radius 0.7, height 0.12), wood colour, no axle, no string, no gap.
// - NO HANDS (P29 v3 lesson — procedural hands failed twice): NO hand,
//   arm, sleeve or finger appears in ANY frame. Launch: POV throw — the
//   yo-yo hangs from its string at the top of the frame (the string exits
//   the top of the frame to an implied off-frame anchor) and ramps fast
//   down at 'throw'; the disc hangs beside it at the same height and
//   drops at the same moment. The number beat is a SECOND SETUP: the
//   yo-yo is thrown down again (throw2), masked by the beat change +
//   camera move (same grammar as P29's 2nd ball drop).
// - STRING: a vertical line from the axle up out of frame (always taut);
//   during the climbs, wound wraps (torus rings around the axle) appear
//   as the string winds back — the key visual for "tali menggulung".
// - SPIN ARROWS: curved arrows circling the yo-yo during the sleep +
//   wind beats (they MOVE — Rule 14); the stripe on the disc faces spins
//   with the yo-yo, rate tied to the motion (fast in the sleep, slowing
//   as it climbs — rotation converts to height).
// - STOPWATCH: a round stopwatch face beside the sleeping yo-yo during
//   the number beat, hand sweeping, with a counting HTML readout that
//   lands on "59:46,44".
//
// RULE 13 FIDELITY: the yo-yo must read as TWO DISCS + AXLE + STRING
// (gap visible, string on the axle), the disc as ONE FLAT DISC.
// Verified in local stills (full-res + ~360 px, all camera angles incl.
// broadside) before the full render (see package §D).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27/P29 (do not regress):
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (wood/plastic are dielectric: metalness 0).
// - Sprites (THREE.Sprite) always face the camera — used for the window glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P31Props, type Timeline } from "./timeline";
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
const easeOutQuad = (x: number) => {
  const c = clamp01(x);
  return 1 - (1 - c) * (1 - c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26/P27/P29 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; floor y=0, wall at z=-1.35) ----
const TABLE = { x0: -4.5, x1: -2.0, z0: -0.6, z1: 2.6, topY: 1.8 };
const YOYO = { x: -0.5, z: 0.3, r: 0.55, thick: 0.22, gap: 0.28, axleR: 0.12 };
const YOYO_YAW = 0.5; // turn the discs ~30 deg toward the camera so the
// two-disc gap + axle read from the near-front camera; with yaw 0 the
// yo-yo reads as one flat disc (f000 fix loop #1). The string stays
// OUTSIDE the yaw group so it stays vertical.
const DISC = { x: 1.7, z: 1.2, r: 0.7, thick: 0.12 }; // x 2.0 -> 1.7: at 2.0
// the disc clipped half out of the right frame during the wind beat
// (f168 fix loop #2 — camera lookX -0.6 pushes it right).
const Y_TOP = 5.5; // hang height (string anchor off-frame above)
const Y_BOTTOM = 1.35; // sleep height (axle centre; disc bottom clears the floor)
const DESCEND_S = 1.4; // throw -> bottom (first throw)
const DESCEND2_S = 1.2; // throw2 -> bottom (second throw)
const STOPWATCH = { x: 1.9, y: 2.6, z: 0.6, r: 0.95 };

// ---- Yo-yo path ----
// Hangs at Y_TOP until 'throw' -> descends to Y_BOTTOM -> sleeps until
// 'wind_w' -> climbs to Y_TOP by 'wind_end' -> holds at the top until
// 'number_w' (throw2, SECOND SETUP) -> descends again to Y_BOTTOM ->
// sleeps until 'number_end' -> climbs back to Y_TOP by 'trans_end' and
// settles (bob damped to 0 by end_last + 0.4).
const yoyoPos = (t: number, A: Record<string, number>): { x: number; y: number; z: number; climbP: number } => {
  const d1end = A.throw + DESCEND_S;
  const d2end = A.throw2 + DESCEND2_S;
  let y: number;
  let climbP = 0; // 0 = string fully unwound, 1 = fully wound (at the top)
  if (t < A.throw) {
    y = Y_TOP;
    climbP = 1;
  } else if (t < d1end) {
    const p = easeInQuad((t - A.throw) / DESCEND_S);
    y = Y_TOP + (Y_BOTTOM - Y_TOP) * p;
    climbP = 1 - p;
  } else if (t < A.wind_w) {
    y = Y_BOTTOM;
    climbP = 0;
  } else if (t < A.wind_end) {
    const p = sstep((t - A.wind_w) / (A.wind_end - A.wind_w));
    y = Y_BOTTOM + (Y_TOP - Y_BOTTOM) * p;
    climbP = p;
  } else if (t < A.throw2) {
    y = Y_TOP;
    climbP = 1;
  } else if (t < d2end) {
    const p = easeInQuad((t - A.throw2) / DESCEND2_S);
    y = Y_TOP + (Y_BOTTOM - Y_TOP) * p;
    climbP = 1 - p;
  } else if (t < A.number_end) {
    y = Y_BOTTOM;
    climbP = 0;
  } else if (t < A.trans_end) {
    const p = sstep((t - A.number_end) / (A.trans_end - A.number_end));
    y = Y_BOTTOM + (Y_TOP - Y_BOTTOM) * p;
    climbP = p;
  } else {
    y = Y_TOP;
    climbP = 1;
  }
  // gentle bob while sleeping (the yo-yo is alive, never a still tempelan)
  const sleeping = (t >= d1end && t < A.wind_w) || (t >= d2end && t < A.number_end);
  if (sleeping) y += 0.05 * Math.sin(t * 3.1);
  return { x: YOYO.x, y, z: YOYO.z, climbP };
};

// ---- Spin angle: rate (rad/s) per segment, integrated with continuity.
// The stripe rotation is the spin the eye reads: fast in the sleep,
// slowing as it climbs (rotation converts to height — PhysLink), ~0 at
// the top when it settles.
type Seg = { t0: number; t1: number; r0: number; r1: number };
const spinSegments = (A: Record<string, number>): Seg[] => {
  const d1end = A.throw + DESCEND_S;
  const d2end = A.throw2 + DESCEND2_S;
  return [
    { t0: 0, t1: A.throw, r0: 0, r1: 0 },
    { t0: A.throw, t1: d1end, r0: 8, r1: 25 },
    { t0: d1end, t1: A.wind_w, r0: 18, r1: 15 },
    { t0: A.wind_w, t1: A.wind_end, r0: 15, r1: 3 },
    { t0: A.wind_end, t1: A.throw2, r0: 3, r1: 1 },
    { t0: A.throw2, t1: d2end, r0: 8, r1: 25 },
    { t0: d2end, t1: A.number_end, r0: 18, r1: 15 },
    { t0: A.number_end, t1: A.trans_end, r0: 14, r1: 0 },
    { t0: A.trans_end, t1: DURATION_S, r0: 0, r1: 0 },
  ];
};
const spinAngle = (t: number, A: Record<string, number>): number => {
  let angle = 0;
  for (const s of spinSegments(A)) {
    if (t <= s.t0) break;
    const te = Math.min(t, s.t1);
    const dt = te - s.t0;
    const dur = s.t1 - s.t0;
    if (dur <= 0 || dt <= 0) continue;
    // linear rate ramp r0 -> r1 across the segment; integrate exactly
    const rStart = s.r0;
    const rEnd = s.r0 + (s.r1 - s.r0) * (dt / dur);
    angle += ((rStart + rEnd) / 2) * dt;
  }
  return angle;
};

// ---- Disc path ----
// Hangs at Y_TOP beside the yo-yo until 'throw' -> falls straight down
// (easeInQuad, accelerating) to the floor, tiny bounce, then lies still
// for the rest of the video. No string, no spin — that is the point.
const discPos = (t: number, A: Record<string, number>): { x: number; y: number; z: number } => {
  const landT = A.throw + 1.2;
  const floorY = DISC.thick / 2 + 0.02;
  if (t < A.throw) return { x: DISC.x, y: Y_TOP, z: DISC.z };
  if (t < landT) {
    const p = easeInQuad((t - A.throw) / 1.2);
    return { x: DISC.x, y: Y_TOP + (floorY - Y_TOP) * p, z: DISC.z };
  }
  const b = t - landT;
  let y = floorY;
  if (b > 0 && b < 0.4) y += 0.1 * Math.sin((b / 0.4) * Math.PI) * (1 - b / 0.4);
  return { x: DISC.x, y, z: DISC.z };
};

// ---- Yo-yo geometry (from reference-yoyo-wooden.jpg) ----
// Two discs (flattened cylinders, axis Z so the faces turn to the
// front-side camera) + a short axle + a painted stripe across each face
// (the spin cue) + a small axle cap. The gap between the discs is the
// silhouette that separates a yo-yo from a flat disc.
const YoYo: React.FC<{ pos: { x: number; y: number; z: number; climbP: number }; spin: number }> = ({ pos, spin }) => {
  const dz = YOYO.thick / 2 + YOYO.gap / 2;
  const wraps = Math.round(pos.climbP * 6); // wound string rings (0..6)
  return (
    <group position={[pos.x, pos.y, pos.z]}>
      {/* yaw group: discs + axle + wraps turn toward the camera; the spin
          axis (local Z) turns with them, so the spin stays on the axle. */}
      <group rotation={[0, YOYO_YAW, 0]}>
      {/* the spinning assembly rotates about the axle (local Z) */}
      <group rotation={[0, 0, -spin]}>
        {[-dz, dz].map((z, i) => (
          <group key={i} position={[0, 0, z]}>
            <mesh castShadow receiveShadow rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[YOYO.r, YOYO.r, YOYO.thick, 48]} />
              <meshStandardMaterial color={i === 0 ? C.yoyoRed : C.yoyoGreen} roughness={0.45} metalness={0} />
            </mesh>
            {/* painted stripe across the face (spin cue) — thin box on the
                outer face, offset so it clears the surface */}
            <mesh position={[0, 0, i === 0 ? -YOYO.thick / 2 - 0.005 : YOYO.thick / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
              <boxGeometry args={[YOYO.r * 1.7, 0.012, 0.16]} />
              <meshStandardMaterial color={C.yoyoCream} roughness={0.6} metalness={0} />
            </mesh>
            {/* inner ring paint (matches the wooden reference's rings) */}
            <mesh position={[0, 0, i === 0 ? -YOYO.thick / 2 - 0.006 : YOYO.thick / 2 + 0.006]}>
              <torusGeometry args={[0.3, 0.02, 8, 32]} />
              <meshStandardMaterial color={C.yoyoYellow} roughness={0.5} metalness={0} />
            </mesh>
          </group>
        ))}
        {/* axle (does not spin visually — it is the rotation axis) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[YOYO.axleR, YOYO.axleR, YOYO.gap + YOYO.thick, 20]} />
          <meshStandardMaterial color={C.yoyoCream} roughness={0.5} metalness={0} />
        </mesh>
      </group>
      {/* wound string wraps around the axle — appear as the yo-yo climbs */}
      {Array.from({ length: wraps }, (_, i) => (
        <mesh key={i} position={[0, 0, -0.09 + i * 0.036]}>
          <torusGeometry args={[YOYO.axleR + 0.015, 0.014, 8, 24]} />
          <meshStandardMaterial color={C.stringWhite} roughness={0.8} metalness={0} />
        </mesh>
      ))}
      </group>
      {/* string: taut vertical line from the axle up out of frame */}
      <mesh position={[0, (8 - pos.y) / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 8 - pos.y + 0.2, 6]} />
        <meshStandardMaterial color={C.stringWhite} roughness={0.85} metalness={0} />
      </mesh>
    </group>
  );
};

// ---- Plain disc (from reference-disc.jpg) ----
// ONE thin flat cylinder, wood colour, no axle, no string, no gap.
// Falls flat, lies flat. A disc, not a yo-yo, not a ball.
const PlainDisc: React.FC<{ pos: { x: number; y: number; z: number } }> = ({ pos }) => (
  <group position={[pos.x, pos.y, pos.z]}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={[DISC.r, DISC.r, DISC.thick, 48]} />
      <meshStandardMaterial color={C.discWood} roughness={0.6} metalness={0} />
    </mesh>
    {/* shallow rim ring (a real disc has an edge, not a knife edge) —
        the torus must lie in the HORIZONTAL plane (same as the disc) */}
    <mesh position={[0, DISC.thick / 2 - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[DISC.r - 0.06, 0.02, 8, 48]} />
      <meshStandardMaterial color={C.discShade} roughness={0.6} metalness={0} />
    </mesh>
  </group>
);

// ---- Spin arrows: curved arrows circling the yo-yo (sleep + wind beats).
// They rotate with t so they visibly MOVE (Rule 14).
const SpinArrows: React.FC<{ t: number; yoyo: { x: number; y: number; z: number }; op: number }> = ({ t, yoyo, op }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = t * 2.4 + (i * Math.PI * 2) / 3;
        const x = yoyo.x + Math.cos(a) * 0.95;
        const y = yoyo.y + Math.sin(a) * 0.95;
        return (
          <group key={i} position={[x, y, yoyo.z]} rotation={[0, 0, a + Math.PI / 2]}>
            <mesh position={[0, 0.12, 0]}>
              <coneGeometry args={[0.09, 0.24, 10]} />
              <meshBasicMaterial color={C.spinArrow} transparent opacity={0.85 * op} />
            </mesh>
          </group>
        );
      })}
      {/* dashed spin ring around the yo-yo (rotates with t) */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = t * 2.4 + (i * Math.PI * 2) / 10;
        return (
          <mesh key={i} position={[yoyo.x + Math.cos(a) * 0.85, yoyo.y + Math.sin(a) * 0.85, yoyo.z]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.22, 0.03, 0.03]} />
            <meshBasicMaterial color={C.spinLine} transparent opacity={0.7 * op} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Launch streaks (POV-throw cue): thin speed lines trailing the
// yo-yo during the throw ramp. They sit above the yo-yo (+Y, the throw
// direction is down) and fade with `op`.
const LaunchStreaks: React.FC<{ yoyo: { x: number; y: number; z: number }; op: number }> = ({ yoyo, op }) => {
  if (op <= 0.01) return null;
  const STREAKS = [
    { dx: -0.25, dy: 0.9, dz: -0.2, len: 1.1 },
    { dx: 0.2, dy: 1.2, dz: 0.15, len: 0.9 },
    { dx: -0.05, dy: 0.75, dz: 0.3, len: 0.8 },
    { dx: 0.35, dy: 1.0, dz: -0.3, len: 1.2 },
    { dx: -0.4, dy: 1.1, dz: 0.05, len: 0.7 },
  ];
  return (
    <group>
      {STREAKS.map((s, i) => (
        <mesh key={i} position={[yoyo.x + s.dx, yoyo.y + s.dy, yoyo.z + s.dz]}>
          <boxGeometry args={[0.045, s.len, 0.045]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85 * op} />
        </mesh>
      ))}
    </group>
  );
};

// ---- Stopwatch (number beat): round face + rim + crown + sweeping hand.
// The hand angle follows the count progress (0 -> 59:46,44).
const Stopwatch: React.FC<{ t: number; A: Record<string, number>; op: number }> = ({ t, A, op }) => {
  if (op <= 0.01) return null;
  const p = sstep((t - A.number_w) / (A.number_end - A.number_w - 0.3));
  const handAngle = -p * Math.PI * 2 * 4; // 4 sweeps across the beat
  return (
    <group position={[STOPWATCH.x, STOPWATCH.y, STOPWATCH.z]}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[STOPWATCH.r, STOPWATCH.r, 0.14, 48]} />
        <meshStandardMaterial color={C.stopwatchFace} roughness={0.4} metalness={0} />
      </mesh>
      <mesh>
        <torusGeometry args={[STOPWATCH.r, 0.07, 10, 48]} />
        <meshStandardMaterial color={C.stopwatchRim} roughness={0.35} metalness={0.4} />
      </mesh>
      {/* crown button */}
      <mesh position={[0, STOPWATCH.r + 0.12, 0]}>
        <boxGeometry args={[0.22, 0.22, 0.14]} />
        <meshStandardMaterial color={C.stopwatchRim} roughness={0.4} metalness={0.4} />
      </mesh>
      {/* tick marks around the face */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI * 2) / 12;
        return (
          <mesh key={i} position={[Math.cos(a) * (STOPWATCH.r - 0.12), Math.sin(a) * (STOPWATCH.r - 0.12), 0.09]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.05, 0.16, 0.02]} />
            <meshStandardMaterial color={C.ink} roughness={0.6} metalness={0} />
          </mesh>
        );
      })}
      {/* sweeping hand */}
      <group rotation={[0, 0, handAngle]}>
        <mesh position={[0, 0.32, 0.09]}>
          <boxGeometry args={[0.06, 0.68, 0.02]} />
          <meshStandardMaterial color={C.yoyoRed} roughness={0.5} metalness={0} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.06, 16]} />
        <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0} />
      </mesh>
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-object shot
// through the hook (the paradox, both thrown), favour the yo-yo as it
// sleeps, pull in for the wind-back close-up, favour the stopwatch for
// the number beat, pull back for the transition + CTA, and land on the
// opening pose at the end (micro-loop).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.wind_w, A.wind_end, A.number_w, A.number_end, A.cta_w, A.trans_end, DURATION_S];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.05, -0.05, -0.04, -0.04, -0.03, -0.03, -0.04, -0.04, -0.04, -0.02, -0.04]);
  // POV-throw cue: a small dolly push-in at each throw (peaks ~0.3 s
  // after 'throw' / 'throw2', recovered by the end of the beat).
  // Video orbit only — verification stills (cam override) are unaffected.
  const pulse = (t0: number) => sstep((t - t0) / 0.25) * (1 - sstep((t - (t0 + 0.55)) / 0.55));
  const throwPulse = pulse(A.throw) + pulse(A.throw2);
  const dist = cam
    ? (cam.dist ?? 18.0)
    : interpolate(t, K, [18, 18, 17.5, 17.5, 16, 16, 17, 17, 16, 16.5, 16]) - 0.6 * throwPulse;
  const y = cam
    ? (cam.y ?? 3.6)
    : interpolate(t, K, [3.6, 3.6, 3.6, 3.6, 3.2, 3.2, 3.4, 3.4, 3.6, 3.6, 3.6]);
  const lookY = cam
    ? (cam.lookY ?? 1.6)
    : interpolate(t, K, [2.6, 2.6, 2.2, 1.8, 2.6, 2.6, 2.4, 2.4, 3.2, 3.0, 3.2]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0.4, 0.4, 0.4, 0.4, -0.6, -0.6, 0.6, 0.6, -0.4, 0.2, -0.4]);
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
  const yoyo = yoyoPos(t, A);
  const spin = spinAngle(t, A);
  const disc = discPos(t, A);

  // ---- Launch streaks (POV-throw cue): thin white speed lines above the
  // yo-yo for the 0.9 s after each throw ramp, fading out as the yo-yo
  // settles onto its descent. Without a hand, the ramp + camera push +
  // whoosh + these streaks are what sells "thrown".
  const streakOp =
    (t < A.throw ? 0 : 0.75 * (1 - clamp01((t - A.throw) / 0.9))) +
    (t < A.throw2 ? 0 : 0.75 * (1 - clamp01((t - A.throw2) / 0.9)));

  // ---- Beat opacities ----
  const sleepOp = win(t, A.throw + DESCEND_S, A.wind_w) + win(t, A.throw2 + DESCEND2_S, A.number_end);
  const spinOp = Math.min(1, sleepOp + win(t, A.wind_w, A.wind_end));
  const watchOp = win(t, A.number_w - 0.3, A.number_end + 0.4);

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

      {/* Room: forest-green plaster wall + skirting + wood floor + window */}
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
      {/* wooden table at the left edge (set dressing) */}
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

      {/* The yo-yo + the disc */}
      <YoYo pos={yoyo} spin={spin} />
      <PlainDisc pos={disc} />

      {/* Spin arrows + spin ring (sleep + wind beats) */}
      <SpinArrows t={t} yoyo={yoyo} op={spinOp} />

      {/* Stopwatch (number beat) */}
      <Stopwatch t={t} A={A} op={watchOp} />

      {/* Launch streaks (POV throw cue — see Scene, streakOp) */}
      <LaunchStreaks yoyo={yoyo} op={Math.min(1, streakOp)} />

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
  const midPayoff = (A.payoff_w + A.payoff_end) / 2;
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.payoff_w, id: "labels-hook" },
    { t0: A.payoff_w, t1: midPayoff, id: "pill-payoff" },
    { t0: midPayoff, t1: A.wind_w, id: "pill-disc" },
    { t0: A.wind_w, t1: A.wind_end, id: "pill-wind" },
    { t0: A.number_w, t1: A.number_end, id: "number-5946" },
    { t0: A.cta_w, t1: A.end_last, id: "pill-cta" },
  ];
  const op = (id: string): number => {
    const L = LAYERS.find((l) => l.id === id);
    if (!L) throw new Error(`layer ${id} missing`);
    return win(t, L.t0, L.t1);
  };
  // Stopwatch count-up: 0 -> 59:46,44 across the number beat (illustrative
  // acceleration; the final value is the verified Guinness record).
  const TOTAL_CS = 59 * 60 * 100 + 46 * 100 + 44;
  const cp = sstep((t - A.number_w) / (A.number_end - A.number_w - 0.3));
  const cs = Math.floor(cp * TOTAL_CS);
  const mm = Math.floor(cs / 6000);
  const ss = Math.floor(cs / 100) % 60;
  const cc = cs % 100;
  const countText = `${mm}:${String(ss).padStart(2, "0")},${String(cc).padStart(2, "0")}`;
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
        DILEMPAR, BALIK LAGI
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        YOYO MUTER, PIRINGAN DIAM
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-disc") }}>
        PIRINGAN TAK PUNYA TALI
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-wind") }}>
        TALI MENGGULUNG, YOYO NAIK
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("number-5946"),
          whiteSpace: "nowrap",
        }}
      >
        {countText}
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        YOYO atau PIRINGAN?
      </div>
    </>
  );
};

export const P31: React.FC<P31Props> = ({ tl, cam }) => {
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
