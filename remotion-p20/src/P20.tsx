// Part 20 — FULL 3D: plastic comb rubbed through hair picks up paper bits
// (electrostatics / triboelectric effect + Coulomb's law).
// 1080x1920, 24fps, 20.00s (480 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (Rule 13 fidelity — reference photo: reference-comb.jpg, a
// standard black plastic pocket comb):
// - Comb at x=-0.9: spine is an EXTRUDED SHAPE with an arched top edge
//   (peak +0.16 at centre, tapering to -0.02 at the ends) + 64 THIN
//   TAPERED teeth along the bottom edge (pitch 0.0241, base diameter
//   0.016, tip diameter 0.006, gap 0.008 < tooth width). Black plastic
//   (metalness 0.0): spine 0.12 thick with a bevelled edge, roughness
//   0.38 so the top face picks up a plastic sheen; teeth matte
//   (roughness 0.6) with slight per-tooth length/radius/tilt variation.
//   Cool rim light so it never reads as a black void. ZERO emissive on
//   the comb — the charge state is shown ONLY by the blue halo around
//   the comb + the "-" signs, so the comb reads black in every still
//   including t=14. No raised slab on the spine (loop-2 grey bar defect).
// - Hair bundle at x=+1.2: NO solid dome. ~150 individual curved strand
//   tubes (round 2 rebuild) lying on the table as a lock of hair: strands
//   run lengthwise (+x, the rub direction) with varied lengths, varied
//   arch heights, lateral waviness and loose ends spilling past both
//   ends. The silhouette is the irregular top of the tallest strands,
//   not a smooth dome. Strand radius 0.013-0.019 (round 1's 0.016-0.024
//   read as rope/licorice), per-strand colour (light highlight / deep
//   shadow strands) + roughness 0.6-0.9, self-shadowing, ~8% stray
//   strands at odd angles + 15 ultra-fine flyaways (radius 0.007-0.010)
//   arcing out of the lock. Strands individually visible at 360 px.
// - Paper bits: 12 small white torn scraps (irregular outline, gentle
//   cup toward the camera, 0.012 thick, two-tone: warm off-white face,
//   darker warm-grey torn edge) scattered on the table under the comb's
//   path; they leap to the teeth at 3.50-4.88 (fluttering as they arc up),
//   dangle while the comb lifts, and fall back at the CTA (micro-loop).
//   Stuck bits sit face-on just in front of the tooth plane (z 0.035,
//   back face ~0.029 clear of the tooth fronts) with a tiny soft shadow
//   under each one, so they read as clinging to the teeth. (Round 3:
//   the round-2 two-half V-fold put the back half BEHIND the teeth, and
//   the teeth sliced it into mini-combs — the fold is deleted.)
// - NO hand model (P19 precedent: held objects float with a subtle glow).
//
// MATERIAL LESSONS from the P19 pilot (do not regress):
// - metalness <= 0.7 for metals; here the comb is PLASTIC (metalness 0.0):
//   spine roughness 0.38 for a subtle sheen on the top face (realism
//   loop — a real pocket comb's spine is glossier than its teeth), teeth
//   stay matte at 0.6. Rim light keeps black plastic readable.
// - Charge state via a separate halo mesh only — NEVER via emissive or
//   tint on the comb itself (loop 3: emissive #2244AA read navy at t14).

import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CatmullRomCurve3, ExtrudeGeometry, Shape, TubeGeometry, Vector3 } from "three";
import { C, FPS, H, W, guard, type P20Props, type Timeline } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIn = (x: number) => x * x;
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

// Opacity window with 0.15 s fades (mirrors P18/P19 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

const TABLE_Y = -1.9;
const COMB_X = -0.9;
const HAIR_X = 1.2;
const N_TEETH = 64;
const TOOTH_LEN = 0.35;
// Tooth pitch over the 1.52 usable span: 1.52/63 = 0.0241. Base diameter
// 0.014, gap 0.0101 < tooth width (fresh-eye: gap <= tooth width).

// Deterministic pseudo-random in [0,1) from an integer seed.
const rnd = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---- Paper bits: home (table) + tooth-attach (comb-local) positions ----
// 12 bits, deterministic scatter under the comb's path (x -1.6..-0.2).
const BITS = Array.from({ length: 12 }, (_, i) => {
  const hx = -1.55 + rnd(i) * 1.3;
  const hz = -0.35 + rnd(i + 100) * 0.7;
  const hrot = rnd(i + 200) * Math.PI;
  // Attach along the teeth: spread across the spine, hanging just below
  // the tooth tips (local y -0.30..-0.48), slightly in front (z 0.05).
  const ax = -0.65 + (i / 11) * 1.3 + (rnd(i + 300) - 0.5) * 0.06;
  const ay = -0.3 - rnd(i + 400) * 0.16;
  return { hx, hz, hrot, ax, ay, leapAt: 4.94 + i * 0.08, fallAt: 18.16 + i * 0.05 }; // v3: leapAt = bits_stick 6.28 - 1.34 (SFX pop1 4.94); fallAt = cta_w 18.22 - 0.06
});

// ---- Hair: ~150 individual strand tubes forming a lock of hair lying
// on the table (round 2 rebuild — round 1's 0.016-0.024 radius read as
// rope/licorice sticks; thinner + more strands = hair, not cables).
// Strands run lengthwise (+x, the rub direction), in 4 stacked layers, with
// varied start/end x (loose ends spill past both ends of the lock), varied
// arch height (0.05-0.20), lateral waviness and end fan in z. The visible
// silhouette is the irregular top of the tallest strands — no smooth dome,
// no shell ridges, no sideways points. Strand radius 0.013-0.019: at the
// video camera 1 world unit ≈ 220 px, so a strand is ~3-4 px wide at full
// res and ~1 px at 360 px phone scale — fine grain that reads as hair
// texture instead of separate thick ropes.
// Hair top ≈ TABLE_Y + 0.02 + 3*0.045 + 0.20 = TABLE_Y + 0.355 (-1.545)
// — UNCHANGED: the comb rub pose dips the teeth to -1.59 and depends on it.
type HairStrand = { geo: TubeGeometry; color: string; rough: number; phase: number; stray: boolean };
const N_HAIR = 150;
const HAIR_STRANDS: HairStrand[] =
  Array.from({ length: N_HAIR }, (_, i) => {
    const layer = i % 4;
    // ~8% stray strands: spill out past the lock's z band at odd angles.
    const stray = rnd(i + 900) < 0.08;
    const z0 = stray
      ? (rnd(i + 950) < 0.5 ? -1 : 1) * (0.44 + rnd(i + 960) * 0.13)
      : -0.4 + (i / (N_HAIR - 1)) * 0.8 + (rnd(i + 50) - 0.5) * 0.06;
    const x0 = HAIR_X - 0.78 + rnd(i + 100) * 0.22; // loose start, varied
    const x1 = HAIR_X + 0.42 + rnd(i + 200) * 0.36; // loose end, varied
    const arch = 0.05 + rnd(i + 300) * 0.15; // max 0.20 — hair top stays -1.545
    const yBase = TABLE_Y + 0.02 + layer * 0.045;
    const wob = (rnd(i + 400) - 0.5) * (stray ? 0.22 : 0.09); // lateral waviness
    const zFan = (rnd(i + 500) - 0.5) * (stray ? 0.3 : 0.16); // end fan in z
    const phase = rnd(i + 600) * 2 * Math.PI;
    const pts: Vector3[] = [];
    const NSEG = 6;
    for (let s = 0; s <= NSEG; s++) {
      const u = s / NSEG;
      pts.push(
        new Vector3(
          x0 + (x1 - x0) * u,
          yBase + arch * Math.sin(Math.PI * u),
          z0 + wob * Math.sin(u * Math.PI * 2 + phase) + zFan * u,
        ),
      );
    }
    // Per-strand colour: ~15% light highlight, ~20% deep shadow, rest mid.
    // Per-strand roughness 0.6-0.9: some strands catch specular, some matte.
    const cr = rnd(i + 800);
    const color =
      cr < 0.15 ? C.hairLight : cr < 0.35 ? C.hairDeep : cr < 0.6 ? C.hairStrand : cr < 0.8 ? C.hair : C.hairDark;
    return {
      geo: new TubeGeometry(
        new CatmullRomCurve3(pts),
        24,
        0.013 + rnd(i + 700) * 0.006,
        6,
        false,
      ),
      color,
      rough: 0.6 + rnd(i + 850) * 0.3,
      phase,
      stray,
    };
  });

// ---- Flyaways: 15 ultra-fine strands (radius 0.007-0.010) arcing out of
// the lock at odd angles — the fine texture that makes the lock read as
// hair instead of a bundle of ropes. Layers 0-2 only with arch <= 0.18,
// so their tops stay at or below -1.61, under the -1.545 hair top. ----
const N_FLY = 15;
const HAIR_FLYAWAYS: HairStrand[] =
  Array.from({ length: N_FLY }, (_, i) => {
    const layer = i % 3;
    const dir = rnd(i + 1100) < 0.5 ? -1 : 1;
    const z0 = dir * (0.3 + rnd(i + 1110) * 0.25);
    const x0 = HAIR_X - 0.85 + rnd(i + 1120) * 0.25;
    const x1 = HAIR_X + 0.5 + rnd(i + 1130) * 0.45;
    const arch = 0.06 + rnd(i + 1140) * 0.12; // max 0.18
    const yBase = TABLE_Y + 0.02 + layer * 0.045;
    const wob = (rnd(i + 1150) - 0.5) * 0.34;
    const zFan = dir * (0.15 + rnd(i + 1160) * 0.25);
    const phase = rnd(i + 1170) * 2 * Math.PI;
    const pts: Vector3[] = [];
    const NSEG = 6;
    for (let s = 0; s <= NSEG; s++) {
      const u = s / NSEG;
      pts.push(
        new Vector3(
          x0 + (x1 - x0) * u,
          yBase + arch * Math.sin(Math.PI * u),
          z0 + wob * Math.sin(u * Math.PI * 2 + phase) + zFan * u,
        ),
      );
    }
    const cr = rnd(i + 1180);
    const color = cr < 0.4 ? C.hairLight : cr < 0.7 ? C.hairStrand : C.hair;
    return {
      geo: new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.007 + rnd(i + 1190) * 0.003, 5, false),
      color,
      rough: 0.5 + rnd(i + 1200) * 0.25,
      phase,
      stray: true,
    };
  });

// ---- Comb spine: extruded shape, arched top edge + tapered ends ----
// Bottom edge straight at y=-0.14 (teeth root line); top edge arches to
// +0.16 at the centre and tapers to -0.02 at the ends; end corners rounded.
const SPINE_SHAPE = (() => {
  const s = new Shape();
  s.moveTo(-0.8, -0.14);
  s.lineTo(0.8, -0.14);
  s.quadraticCurveTo(0.84, -0.12, 0.82, -0.02);
  s.quadraticCurveTo(0.45, 0.17, 0, 0.16);
  s.quadraticCurveTo(-0.45, 0.17, -0.82, -0.02);
  s.quadraticCurveTo(-0.84, -0.12, -0.8, -0.14);
  return s;
})();
const SPINE_GEO = new ExtrudeGeometry(SPINE_SHAPE, {
  depth: 0.09,
  bevelEnabled: true, // realism loop: bevelled edge catches the rim/key light
  bevelThickness: 0.015,
  bevelSize: 0.01, // expands the outline by 0.01 (0.6% of the 1.6 width) — negligible for labels/poses
  bevelSegments: 2,
});
SPINE_GEO.translate(0, 0, -0.045); // total z thickness 0.09 + 2*0.015 = 0.12 (was 0.06 flat)

// ---- Comb pose: keyframed state machine driven by the anchors ----
// hover (above paper) -> approach hair -> 3 rub strokes -> return ->
// lower to paper -> lift with bits -> hold (charge beat) -> CTA hover.
type CombPose = { x: number; y: number; rot: number };
const combPose = (A: Record<string, number>, t: number): CombPose => {
  const HOVER: CombPose = { x: COMB_X, y: -0.9, rot: 0 };
  // Rub pose y=-1.10 (loop 3): hair top is now -1.545 (strand lock, no
  // dome), so the teeth tips (-1.10-0.14-0.35 = -1.59) dip into the top
  // strand layer instead of hovering above it.
  const HAIR: CombPose = { x: HAIR_X, y: -1.1, rot: 0 };
  const LOW: CombPose = { x: COMB_X, y: -1.42, rot: 0 };
  const LIFT: CombPose = { x: COMB_X, y: -0.55, rot: 0 };
  const lerp = (a: CombPose, b: CombPose, p: number): CombPose => ({
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    rot: a.rot + (b.rot - a.rot) * p,
  });
  if (t < A.rub_w) {
    // Hook: gentle bob above the paper bits.
    return { ...HOVER, y: HOVER.y + 0.04 * Math.sin(t * 1.6) };
  }
  if (t < A.rub_start) return lerp(HOVER, HAIR, easeInOut((t - A.rub_w) / (A.rub_start - A.rub_w)));
  if (t < A.rub_end) {
    // 3 rub strokes: drag back and forth through the hair (2.08-2.98, v3 anchors).
    const p = (t - A.rub_start) / (A.rub_end - A.rub_start);
    const stroke = Math.sin(p * Math.PI * 3); // 3 half-cycles = 3 strokes
    return { x: HAIR.x + stroke * 0.32, y: HAIR.y - 0.04 * Math.abs(stroke), rot: stroke * 0.1 };
  }
  if (t < A.bits_stick - 1.34) return lerp(HAIR, HOVER, easeInOut((t - A.rub_end) / (A.bits_stick - 1.34 - A.rub_end)));
  if (t < A.bits_stick) return lerp(HOVER, LOW, easeIn((t - (A.bits_stick - 1.34)) / 1.34));
  if (t < A.lift_w) return LOW;
  if (t < A.lift_end) return lerp(LOW, LIFT, easeOut((t - A.lift_w) / (A.lift_end - A.lift_w)));
  if (t < A.cta_w) {
    // Hold: tiny sway so no second is dead (bits wobble below), plus a
    // small anticipatory wiggle across the transition (trans_w-trans_end).
    const tw =
      t >= A.trans_w && t <= A.trans_end
        ? 0.06 * Math.sin(((t - A.trans_w) / (A.trans_end - A.trans_w)) * Math.PI)
        : 0;
    return { ...LIFT, y: LIFT.y + 0.03 * Math.sin(t * 1.4), rot: 0.02 * Math.sin(t * 0.9) + tw };
  }
  // CTA: comb settles back to the opening hover pose (micro-loop).
  return lerp(LIFT, HOVER, easeOut((t - A.cta_w) / (A.end_last - A.cta_w)));
};

// ---- Paper bits: torn scraps, not folded boxes (realism round 3). ----
// Round 2's two-box V-fold is DELETED: the fold's back half sat behind
// the tooth plane, so the black teeth sliced the bright back face into
// regular white segments — the "tiny white comb" defect (proven by
// experiment: z 0.01 -> 0.05 removed the slicing, teeth-hidden removed
// the last top-edge bumps). Each bit is now ONE thin sheet with an
// IRREGULAR torn outline (per-bit radial jitter on a rounded-rect base,
// no periodic feature anywhere), gently cupped toward the camera, two
// tone (warm off-white face, darker warm-grey torn edge), presented
// FACE-ON to the camera while stuck (rotX ~0.12) so the whole face sits
// in front of the tooth plane (back face z ~0.029 > tooth front +0.006)
// and the teeth are occluded where they meet the bit — a scrap clinging
// flat to the teeth, which is what static cling actually does. On the
// table the sheet lies flat (rotX ~1.45, face up). Geometry is per-bit
// (12 variants), built once at module level.
const BIT_GEOS: { geo: ExtrudeGeometry; rx: number; ry: number }[] =
  Array.from({ length: 12 }, (_, i) => {
    const rx = 0.055 + rnd(i + 500) * 0.017; // half-length 0.055-0.072
    const ry = 0.034 + rnd(i + 550) * 0.014; // half-height 0.034-0.048
    const cup = 0.01 + rnd(i + 600) * 0.012; // cup toward camera 0.010-0.022
    const cupY = 0.006 + rnd(i + 650) * 0.008;
    const n = 13 + Math.floor(rnd(i + 700) * 5); // 13-17 outline points
    const shape = new Shape();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      // Rounded-rect base (exponent 0.75) + irregular radial jitter
      // (+-16%, per-vertex, non-periodic) + one torn corner pulled out.
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const bx = rx * Math.sign(ca) * Math.pow(Math.abs(ca), 0.75);
      const by = ry * Math.sign(sa) * Math.pow(Math.abs(sa), 0.75);
      let r = 1 + (rnd(i * 31 + k * 7 + 800) - 0.5) * 0.32;
      if (k === 3 + Math.floor(rnd(i + 850) * 3)) r *= 1.22; // torn corner
      const x = bx * r;
      const y = by * r;
      if (k === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new ExtrudeGeometry(shape, {
      depth: 0.012, // paper thickness
      bevelEnabled: false,
    });
    geo.translate(0, 0, -0.006); // centre the thickness on z=0
    // Gentle cup toward +z (camera): the ends/edges lift off the tooth
    // plane, the centre stays back — silhouette curl, no crease, no
    // ridge. Original normals kept (no computeVertexNormals: the cap
    // triangulation is coarse, flat normals would facet the curl).
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      const y = pos.getY(v);
      pos.setZ(
        v,
        pos.getZ(v) + cup * (x / rx) * (x / rx) + cupY * (y / ry) * (y / ry),
      );
    }
    pos.needsUpdate = true;
    return { geo, rx, ry };
  });

// ---- Paper-bit world position: table -> leap to teeth -> dangle -> fall ----
// rotX is the bit's pitch. Round 3: the sheet is built face-on (x-y
// plane), so HOME is rotX ~1.45 (lying flat on the table, face up) and
// STUCK is rotX ~0.12 (face toward the camera, clinging flat to the
// tooth plane — the leap rotates the sheet up as it arcs to the comb).
// During the leap/fall the bit flutters (rotX/rotZ oscillate), calm at
// both ends (fl = 0 at p = 0 and p = 1).
const ROTX_HOME = 1.45;
const ROTX_STUCK = 0.12;
const bitPos = (
  A: Record<string, number>,
  t: number,
  b: (typeof BITS)[number],
  i: number,
  pose: CombPose,
): { x: number; y: number; z: number; rot: number; rotX: number } => {
  const home = { x: b.hx, y: TABLE_Y + 0.02, z: b.hz, rot: b.hrot };
  // Stuck: ride the comb (local attach offset, rotated by comb rot).
  // z 0.035 (round 3): the sheet's back face sits at ~0.029, clear of
  // the tooth fronts (+0.006) with margin even at the rotX tilt — the
  // teeth are occluded where they meet the bit, never slicing it (the
  // round-2 z 0.01 put the fold's back half BEHIND the teeth, which is
  // what chopped the bits into mini-combs). The bit still reads as
  // clinging to the teeth, not floating: it is 0.035 in front of the
  // tooth plane (round 1's 0.06 was the "pasted over" distance).
  const cos = Math.cos(pose.rot);
  const sin = Math.sin(pose.rot);
  const stuck = {
    x: pose.x + b.ax * cos - b.ay * sin,
    y: pose.y + b.ax * sin + b.ay * cos,
    z: 0.035,
    rot: b.hrot * 0.3 + 0.25 * Math.sin(t * 3 + i * 1.3), // dangle wobble
  };
  if (t < b.leapAt) return { ...home, rotX: ROTX_HOME };
  if (t < A.bits_stick) {
    // Leap: arc up from the table to the tooth (staggered per bit).
    const p = clamp01((t - b.leapAt) / 0.5);
    const arc = Math.sin(p * Math.PI) * 0.55;
    // Flutter: one-and-a-bit tumbles while airborne, ramping in/out with
    // the arc so the bit is calm at both ends of the leap.
    const fl = Math.sin(p * Math.PI) * Math.sin(p * Math.PI * 2.2 + i * 1.1) * 0.55;
    return {
      x: home.x + (stuck.x - home.x) * easeOut(p),
      y: home.y + (stuck.y - home.y) * easeOut(p) + arc,
      z: home.z + (stuck.z - home.z) * p,
      rot: home.rot + (stuck.rot - home.rot) * p + fl * 0.7,
      rotX: ROTX_HOME + (ROTX_STUCK - ROTX_HOME) * easeOut(p) + fl,
    };
  }
  if (t < b.fallAt) return { ...stuck, rotX: ROTX_STUCK };
  // Fall: drop back to the table for the micro-loop (mild flutter).
  const p = clamp01((t - b.fallAt) / 0.6);
  const fl = Math.sin(p * Math.PI) * Math.sin(p * Math.PI * 2 + i * 1.1) * 0.25;
  return {
    x: stuck.x + (home.x - stuck.x) * easeIn(p),
    y: stuck.y + (home.y - stuck.y) * easeIn(p),
    z: stuck.z + (home.z - stuck.z) * p,
    rot: stuck.rot + (home.rot - stuck.rot) * p + fl * 0.7,
    rotX: ROTX_STUCK + (ROTX_HOME - ROTX_STUCK) * easeIn(p) + fl,
  };
};

// Charge shimmer on the comb: 0 outside the charge window, pulsing inside.
const chargeGlow = (A: Record<string, number>, t: number): number => {
  if (t < A.charge_w || t > A.dense_end) return 0;
  return 0.5 + 0.5 * Math.sin(t * 6);
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
export type CamOverride = { angle: number; dist?: number; y?: number };
const CameraRig: React.FC<{ t: number; cam?: CamOverride }> = ({ t, cam }) => {
  const camera = useThree((s) => s.camera);
  const angle = cam
    ? cam.angle
    : interpolate(t, [0, 8, 13, 17, 20.25], [-0.14, -0.08, -0.02, 0.0, 0.03]);
  const dist = cam
    ? (cam.dist ?? 12)
    : interpolate(t, [0, 5, 8, 13, 17, 20.25], [12.6, 12.2, 11.8, 11.8, 11.9, 12.0]);
  const y = cam ? (cam.y ?? 0.3) : interpolate(t, [0, 20.25], [0.6, 0.1]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, -0.7, 0);
  return null;
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const pose = combPose(A, t);
  const glow = chargeGlow(A, t);
  const arrowsOn = t >= A.number_end && t <= A.dense_end;

  return (
    <>
      <fog attach="fog" args={["#2A1E12", 14, 26]} />
      <ambientLight intensity={0.55} />
      {/* Key light — round 3: re-aimed near top-down [1.2, 8, 2.5]
          (was [4.5, 7, 5]). The old low raking angle threw the comb's
          real shadow ~1.5-2x the comb's width to the LEFT as a long thin
          hard streak, and the contact blob was too faint to anchor
          against it — the comb read as floating over a lone smear. From
          near-overhead the real shadow lands almost directly under the
          comb (offset ~0.2 left at lift height) and merges with the
          contact blob into one grounded shadow mass. */}
      <directionalLight
        position={[1.2, 8, 2.5]}
        intensity={2.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.95} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.5} color="#FFE8C0" />

      {/* Tabletop */}
      <mesh position={[0, TABLE_Y - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color={C.table} roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Dark floor below the table edge (keeps the frame bottom from going void) */}
      <mesh position={[0, TABLE_Y - 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color={C.floor} roughness={0.95} metalness={0.0} />
      </mesh>
      {/* Soft contact shadow under the hair lock (realism loop): 3 nested
          flat ellipses, darkest at the centre — approximates the soft
          falloff a single hard-edged mesh cannot give. The strands also
          cast real shadows now; this grounds the lock on the table. */}
      {[
        { s: 1.25, o: 0.1 },
        { s: 0.85, o: 0.16 },
        { s: 0.5, o: 0.22 },
      ].map((e, k) => (
        <mesh key={k} position={[HAIR_X, TABLE_Y + 0.002 + k * 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[e.s, 0.45 * e.s, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color="#140D06" transparent opacity={e.o} depthWrite={false} />
        </mesh>
      ))}
      {/* Soft contact shadow under the COMB (realism round 2, strengthened
          round 3): a soft dark ellipse on the table that TRACKS the comb's
          x (same technique as the hair contact shadow) grounds it at every
          pose. Opacity/scale follow the comb's height above the table:
          strongest + tightest when low, weaker + wider when high. Round 3
          raises the opacities (0.13/0.22 -> 0.20/0.32) and the high-pose
          floor (0.65 -> 0.80) — the round-2 blob was too faint to register
          against the key light's streak — widens the ellipse in z
          (0.18 -> 0.26, a real shadow pool has depth, not a hairline) and
          grows it more with height (0.25 -> 0.40: larger, softer, fainter
          when high, never a thin hard streak). Together with the re-aimed
          key light (real shadow now lands under the comb, not far left),
          the two read as one grounded shadow mass. */}
      {[
        { s: 1.0, o: 0.2 },
        { s: 0.62, o: 0.32 },
      ].map((e, k) => {
        const hAbove = pose.y - TABLE_Y; // 0.48 (LOW) .. 1.35 (LIFT)
        const hF = clamp01((1.35 - hAbove) / (1.35 - 0.48)); // 1 low, 0 high
        const op = e.o * (0.8 + 0.2 * hF);
        const sc = e.s * (1 + 0.4 * (1 - hF));
        return (
          <mesh
            key={k}
            position={[pose.x, TABLE_Y + 0.0035 + k * 0.0004, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[sc, 0.26 * sc, 1]}
          >
            <circleGeometry args={[1, 32]} />
            <meshBasicMaterial color="#140D06" transparent opacity={op} depthWrite={false} />
          </mesh>
        );
      })}

      {/* Hair lock: ~150 individual strand tubes + 15 flyaways, NO solid dome (loop 3).
          The mass IS the strands — irregular silhouette, loose ends.
          Round 2: radius 0.013-0.019 (was 0.016-0.024 — read as rope),
          150 strands (was 100) + 15 ultra-fine flyaways, per-strand colour
          (light highlight / deep shadow strands) + roughness 0.6-0.9,
          castShadow + receiveShadow for self-shadowing between strands,
          and a small flex while the comb rubs through (rub_start-rub_end, v3 anchors, physically
          driven by the rub window — strands dip and shiver as teeth pass). */}
      {[...HAIR_STRANDS, ...HAIR_FLYAWAYS].map((s, i) => {
        const rub = clamp01((t - A.rub_start) / 0.15) * clamp01((A.rub_end - t) / 0.15);
        const dy = -0.015 * rub * (0.5 + 0.5 * Math.sin(t * 13 + s.phase * 2));
        const dz = 0.012 * rub * Math.sin(t * 11 + s.phase);
        return (
          <mesh key={i} geometry={s.geo} position={[0, dy, dz]} castShadow receiveShadow>
            <meshStandardMaterial color={s.color} roughness={s.rough} metalness={0.0} />
          </mesh>
        );
      })}

      {/* The comb: arched extruded spine + 64 thin tapered teeth (Rule 13:
          a real pocket comb, NOT a rectangle with bumps). Matte black
          plastic, rim-lit, ZERO emissive — charged state is shown only by
          the blue halo below + the "-" signs, never by tinting the comb. */}
      <group position={[pose.x, pose.y, 0]} rotation={[0, 0, pose.rot]}>
        {/* Spine: extruded arched shape, no raised slab on top. Realism
            loop: 0.12 thick with a bevelled edge (was 0.06 flat, no
            bevel) + lower roughness 0.38 (was 0.55) so the top face picks
            up a subtle plastic sheen from the key/rim lights. */}
        <mesh geometry={SPINE_GEO} castShadow>
          <meshStandardMaterial color={C.comb} roughness={0.38} metalness={0.0} />
        </mesh>
        {/* Teeth: tapered 6-sided prisms, pitch 0.0241, base dia 0.016,
            tip dia 0.006 (was 0.014/0.007 — stronger taper contrast).
            Real combs are not perfect: per-tooth length ±4%, radius
            ±10%, tilt ±0.015 rad. Tips point down (-y). Teeth stay matte
            (roughness 0.6) against the sheened spine. */}
        {Array.from({ length: N_TEETH }, (_, i) => {
          const x = -0.76 + (i / (N_TEETH - 1)) * 1.52;
          const len = TOOTH_LEN * (0.96 + rnd(i + 50) * 0.08);
          const rs = 0.9 + rnd(i + 60) * 0.2;
          const tilt = (rnd(i + 70) - 0.5) * 0.03;
          return (
            <mesh
              key={i}
              position={[x, -0.14 - len / 2, 0]}
              rotation={[0, 0, tilt]}
              scale={[rs, 1, 0.8]}
              castShadow
            >
              <cylinderGeometry args={[0.008, 0.003, len, 6]} />
              <meshStandardMaterial color={C.comb} roughness={0.6} metalness={0.0} />
            </mesh>
          );
        })}
      </group>

      {/* Charge halo: blue glow around the comb during the charge window
          (8.54-14.8 s). This + the "-" signs are the ONLY charge cues —
          the comb itself is never tinted. */}
      <mesh position={[pose.x, pose.y, 0]} rotation={[0, 0, pose.rot]} scale={[1.25, 0.85, 1]}>
        <torusGeometry args={[0.95, 0.03, 12, 48]} />
        <meshStandardMaterial
          color="#66AAFF"
          roughness={0.3}
          metalness={0}
          transparent
          opacity={0.5 * glow}
          emissive="#2266FF"
          emissiveIntensity={0.8 * glow}
        />
      </mesh>

      {/* Hook glow halo around the comb: draws the eye to the paradox
          object in frame 1, visible only during the hook window. */}
      <mesh position={[pose.x, pose.y, 0]} rotation={[0, 0, pose.rot]} scale={[1.25, 0.85, 1]}>
        <torusGeometry args={[0.95, 0.03, 12, 48]} />
        <meshStandardMaterial
          color="#FFD76A"
          roughness={0.3}
          metalness={0}
          transparent
          opacity={0.85 * win(t, A.hook_start, A.hook_end)}
          emissive="#FFB020"
          emissiveIntensity={0.6 * win(t, A.hook_start, A.hook_end)}
        />
      </mesh>

      {/* Paper bits: leap / stick / dangle / fall (see bitPos). Round 3:
          each bit is ONE thin torn sheet (irregular outline, gentle cup,
          no fold, no crease) — a curled scrap, not a flat white box —
          with a two-tone read (warm off-white face, darker warm-grey
          torn edge) and a unique outline per bit, and it flutters
          (rotX/rotZ) while airborne during the leap/fall. Stuck bits sit
          face-on just in front of the tooth plane (z 0.035) with a tiny
          soft shadow ellipse just below each one, so they read as
          clinging to the teeth. */}
      {BITS.map((b, i) => {
        const p = bitPos(A, t, b, i, pose);
        const g = BIT_GEOS[i];
        const stuckNow = t >= A.bits_stick && t < b.fallAt;
        return (
          <group key={i} position={[p.x, p.y, p.z]} rotation={[p.rotX, 0, p.rot]}>
            {/* ExtrudeGeometry material groups: 0 = caps (front/back
                faces), 1 = side walls (the torn edge). */}
            <mesh geometry={g.geo} castShadow>
              <meshStandardMaterial attach="material-0" color={C.paperTop} roughness={0.7} metalness={0.0} />
              <meshStandardMaterial attach="material-1" color={C.paperShade} roughness={0.8} metalness={0.0} />
            </mesh>
            {/* Tiny soft shadow under a stuck bit: a dark ellipse just
                below the bit, on the tooth row behind it — the contact cue
                that stops the bit reading as pasted on. Only while stuck. */}
            {stuckNow && (
              <mesh position={[0, -0.055, -0.012]} scale={[1, 0.32, 1]}>
                <circleGeometry args={[0.055, 24]} />
                <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Coulomb beat: electric-pull arrow (amber, long, up) beats the
          gravity arrow (grey, short, down) on a dangling bit. */}
      {arrowsOn && (
        <group position={[0.15, -0.85, 0.35]}>
          {/* electric pull, up */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.4, 12]} />
            <meshStandardMaterial color={C.amber} roughness={0.4} metalness={0.1} emissive={C.amber} emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <coneGeometry args={[0.06, 0.14, 12]} />
            <meshStandardMaterial color={C.amber} roughness={0.4} metalness={0.1} emissive={C.amber} emissiveIntensity={0.5} />
          </mesh>
          {/* gravity, down (shorter) */}
          <mesh position={[0.3, -0.12, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.2, 12]} />
            <meshStandardMaterial color="#8A8F99" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0.3, -0.28, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.1, 12]} />
            <meshStandardMaterial color="#8A8F99" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      )}

      <CameraRig t={t} cam={cam} />
    </>
  );
};

const Labels: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  // On-screen text layers (HTML overlay, NOT in the 3D canvas).
  // Every layer is a {t0, t1} segment so check_anchors_layers.py validates it.
  // All text inside x=150-930, y<=1350 (20:9 crop rule).
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.lift_end, id: "labels-comb-paper" },
    { t0: A.lift_w, t1: A.lift_end, id: "pill-electron" },
    { t0: A.charge_w, t1: A.number_end, id: "pill-negative" },
    { t0: A.big_w, t1: A.number_end, id: "big-coulomb" },
    { t0: A.number_end, t1: A.trans_end, id: "pill-coulomb" },
    { t0: A.charge_w, t1: A.dense_end, id: "charge-symbols" },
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
  const tag: React.CSSProperties = {
    position: "absolute",
    top: 170,
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 40,
    color: "#FFFFFF",
    textShadow: "0 2px 10px rgba(0,0,0,0.8), 0 0 2px #000",
    whiteSpace: "nowrap",
  };
  // Charge symbols sit near the lifted comb (-) and the hair bundle (+)
  // in the explanation window; the comb holds still then, so fixed
  // overlay positions track it.
  const sym: React.CSSProperties = {
    position: "absolute",
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 64,
    textShadow: "0 2px 10px rgba(0,0,0,0.8)",
    whiteSpace: "nowrap",
  };
  return (
    <>
      <div style={{ ...tag, left: 170, opacity: op("labels-comb-paper") }}>SISIR PLASTIK</div>
      <div style={{ ...tag, left: 540, opacity: op("labels-comb-paper") }}>POTONGAN KERTAS</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-electron") }}>
        ELEKTRON PINDAH KE SISIR
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-negative") }}>
        MUATAN NEGATIF −
      </div>
      <div
        style={{
          position: "absolute", left: "50%", top: 560, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-coulomb"),
        }}
      >
        8,99×10⁹
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-coulomb") }}>
        TETAPAN COULOMB 8,99×10⁹ N·m²/C²
      </div>

      <div style={{ ...sym, left: 300, top: 700, color: C.chargeBlue, opacity: op("charge-symbols") }}>− − −</div>
      <div style={{ ...sym, left: 700, top: 700, color: C.chargePlus, opacity: op("charge-symbols") }}>+ + +</div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        NEMPEL atau JATUH?
      </div>
    </>
  );
};

export const P20: React.FC<P20Props & { cam?: CamOverride }> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0.6, 12.6] }}
        style={{ backgroundColor: C.bg }}
      >
        <Scene tl={tl} cam={cam} />
      </ThreeCanvas>
      <Labels tl={tl} />
    </AbsoluteFill>
  );
};
