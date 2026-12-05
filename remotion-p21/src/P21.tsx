// Part 21 — FULL 3D: microwave heats the food, not the plate (2.45 GHz).
// 1080x1920, 24fps, 20.00s (480 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - Countertop microwave oven (reference: Farberware 0.7 cu ft, white —
//   reference-microwave.jpg): white enamel body W 4.1 x H 2.265 x D 2.7
//   (W:H 1.81, matches the reference front), left-hinged door (BLACK glass
//   face + inset perforated mesh window you can partly see through, like
//   the real door screen), right control panel (black, small dark display
//   with green digits + labelled button grid + muted STOP/START), side vents
//   both sides, feet. Fix loop #3 (FINAL): the coordinator pixel-measured
//   the reference AND the loop-#2 model (measure_front_face.py) and the
//   loop-#2 targets were WRONG (they matched the model's own values).
//   True reference: door face 79.2% of body width x 75.4% of body height,
//   top band 9.8%, bottom base 14.8%, panel 15.1% wide, divider seam 1.1%,
//   mesh ~63% of face width x ~50% of face height, brand FARBERWARE below
//   the mesh. Loop #2 had door 54.8% x 67.4%, panel 27.8%, divider 8.6%,
//   base 25.7%, mesh 69% of face height. This loop rebuilds the whole
//   front-face layout to the measured reference numbers. The body is built
//   from PANELS, not a solid box — the door opens onto a real cavity (dark
//   liner + glass turntable + warm interior light), so the open door never
//   reveals a solid face.
// - White ceramic plate (r 0.9) + food mound (warm orange-brown, roughness
//   0.9). RESTAGE (5 Dec): the plate STAYS INSIDE the oven on the
//   turntable for the whole video — the old slide-out made the payoff read
//   as a steaming empty box + a cold plate on the counter. Water molecules
//   = red/white dipole pairs:
//   8 on the food surface (spin fast when the waves hit), 4 inside the food
//   (revealed when the mound fades), 3 dim ones inside the plate slab
//   (revealed by the plate x-ray, NEVER spin — the plate has almost no water).
// - Waves = amber rings sweeping from the back of the cavity forward
//   through the food and out the open door (visible ripples for the eye —
//   real microwaves are invisible).
// - Steam = soft white gradient planes rising from the food mound inside
//   the open oven (white-only, no blue halo, peak opacity ~0.55/puff).
//
// RULE 13 FIDELITY: a microwave IS a box — the details are what make it read
// as a microwave, not a plain box: BLACK door face + inset mesh window +
// control panel + small display with digits + turntable + vents both sides
// + the W:H 1.81:1 front. Verified against the reference photo in local
// stills before the full render (see package §3).
//
// MATERIAL LESSONS from the P19 pilot (do not regress):
// - metalness <= 0.7, roughness ~0.3-0.4, bright base colour, ambient >= 0.55,
//   key >= 1.9 — metalness 1.0 with no env map renders BLACK.
// - White enamel: roughness 0.4, key 1.9 — P20 lesson: white blows out to
//   pure white if the key is too hot or roughness too low.
// - Door window must NOT read as a black hole: semi-transparent mesh texture
//   over a lit cavity (interior light + visible turntable/food through it).
// - Steam: small sprites, low opacity, rising — never grey blobs.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { CanvasTexture, SphereGeometry } from "three";
import { C, FPS, H, W, guard, type CamOverride, type P21Props, type Timeline } from "./timeline";
import {
  backsplashTexture,
  cavityTexture,
  foodTexture,
  marbleTextures,
  setupEnv,
  steamWispTexture,
  turntableTexture,
  wallGradientTexture,
} from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIn = (x: number) => x * x;
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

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

// ---- Oven layout (world units; counter top y=-1.46, oven y -1.1825..1.0825) ----
// Body W 4.1 x H 2.265 -> W:H 1.81 (reference front). D1/D4 fix loop #1.
// (First pass used W 4.3: the body went full-bleed, ~2 px margins in the
// front still and ~1 px at video frame 0 — shrunk to 4.1 for ~25 px margins.)
const OVEN_X0 = -2.05; // left edge
const OVEN_X1 = 2.05; // right edge
// Loop #3: door face right edge at 1.2956 (81.6% of body width —
// coordinator pixel measurement of the reference; loop #2 used 0.9).
const DOOR_X1 = 1.2956; // door right edge (thin seam, then the panel)
const HINGE: [number, number, number] = [OVEN_X0, -0.05, 1.35];
const CAVITY_X = -0.5; // turntable / plate-inside centre x
const CAVITY_Z = 0.05;
const PLATE_R = 0.9;
const PLATE_IN: [number, number, number] = [CAVITY_X, -0.9275, CAVITY_Z];

// Door open angle (rad, ~80 deg). Hinge on the LEFT edge; the free edge
// swings out toward the camera (+z) and left.
const DOOR_OPEN = -1.4;

// Door swing 0..1 — RESTAGE (5 Dec, final attempt): the door opens after
// door_w and STAYS open until 18.3 s, then closes so the last frame
// matches frame 0 (oven closed, plate inside). The old cycle closed the
// door while the plate sat out on the counter — steam rising from the
// out-plate overlapped the closed dark door in screen space and read as
// steam passing THROUGH the closed door mesh (f192/f336), and at the
// payoff it read as steam from the empty cavity (f418). With the plate
// staying inside, there is no reason to close the door mid-video.
const doorOpen01 = (A: Record<string, number>, t: number): number => {
  if (t < A.door_w) return 0;
  if (t < A.door_w + 1.14) return easeOut((t - A.door_w) / 1.14);
  if (t < 18.3) return 1;
  if (t < A.end_last) return 1 - easeInOut((t - 18.3) / (A.end_last - 18.3));
  return 0;
};
const easeInOut = (x: number) => {
  const c = clamp01(x);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

// Plate pose — RESTAGE (5 Dec, final attempt): the plate NEVER leaves the
// microwave (PLATE_OUT and plateSlide are deleted — git keeps the old
// staging). The old slide-out put the food on the counter while the steam
// stayed behind in screen space — the payoff read as "a cold plate on the
// counter and a steaming empty box" (f418). The payoff is now: door opens,
// steaming food revealed INSIDE on the turntable; the plate's coolness is
// proven in the same frame (mound steams, plate does not). A.plate_lift /
// A.cta_w are still referenced by Labels (hook labels end at plate_lift;
// CTA pill starts at cta_w), so the anchor gate is unaffected.
const platePose = (_A: Record<string, number>, _t: number): [number, number, number] => {
  return PLATE_IN;
};

// Steam level: faint through the mesh at the hook, thickens slightly as
// the hook sentence ends, burst when the door opens, settles while the
// explanation beats run (waves / plate x-ray — steam is present but not
// the subject), then STRONG again for the micro-loop + payoff + CTA
// (0.7: the steam IS the proof the food is hot when we ask "panas atau
// dingin?"). RESTAGE note: the old payoff leg was 0.45, which at peak
// 0.55 measured invisible at f418 (+29 delta, reads as wall texture);
// 0.7 was validated at the burst (f84 reads as a wispy column at 0.75).
// The trans_w ramp is 1 s so the level never pops between frames.
const steamLevel = (A: Record<string, number>, t: number): number => {
  if (t < A.hook_end) return 0.3;
  if (t < A.door_w) return 0.3 + 0.1 * ((t - A.hook_end) / (A.door_w - A.hook_end));
  if (t < 3.0) return 0.4 + 0.35 * ((t - A.door_w) / (3.0 - A.door_w));
  if (t < 5.0) return 0.75;
  if (t < 5.2) return 0.75 - 0.35 * ((t - 5.0) / 0.2);
  if (t < A.trans_w) return 0.4;
  if (t < A.trans_w + 1.0) return 0.4 + 0.3 * ((t - A.trans_w) / 1.0);
  if (t < A.cta_w) return 0.7;
  return 0.7 + 0.05 * clamp01((t - A.cta_w) / (A.end_last - A.cta_w));
};

// Molecule spin phase (rad): analytic integral of the speed profile —
// 0 before the waves, ramp 0->7 rad/s over 1.3 s, hold to number_end,
// decay 7->1.5 over 1.1 s, hold to trans_w, decay 1.5->0.5 over 1.52 s,
// hold 0.5 to the end. Continuous by construction (checked numerically).
const spinPhase = (A: Record<string, number>, t: number): number => {
  const w0 = A.waves_w;
  const w1 = w0 + 1.3; // ramp end (speed 7)
  const n0 = A.number_end;
  const n1 = n0 + 1.1; // decay end (speed 1.5)
  const r0 = A.trans_w;
  const r1 = r0 + 1.52; // decay end (speed 0.5)
  if (t < w0) return 0;
  if (t < w1) return (7 / (2 * 1.3)) * (t - w0) * (t - w0);
  const p1 = (7 / (2 * 1.3)) * 1.3 * 1.3; // 4.55 at w1
  if (t < n0) return p1 + 7 * (t - w1);
  const p2 = p1 + 7 * (n0 - w1); // 35.35 at n0
  if (t < n1) {
    const d = t - n0;
    return p2 + 7 * d - (5.5 / (2 * 1.1)) * d * d;
  }
  const p3 = p2 + 7 * 1.1 - (5.5 / (2 * 1.1)) * 1.1 * 1.1; // 40.025 at n1
  if (t < r0) return p3 + 1.5 * (t - n1);
  const p4 = p3 + 1.5 * (r0 - n1); // 45.875 at r0
  if (t < r1) {
    const d = t - r0;
    return p4 + 1.5 * d - (1.0 / (2 * 1.52)) * d * d;
  }
  const p5 = p4 + 1.5 * 1.52 - (1.0 / (2 * 1.52)) * 1.52 * 1.52; // 47.395 at r1
  return p5 + 0.5 * (t - r1);
};

// Cutaway fade 0..1 during the plate beat (plate_w..plate_end): the food
// mound goes translucent, the plate goes x-ray, the hidden dipoles appear.
const cutaway = (A: Record<string, number>, t: number): number => {
  if (t < A.plate_w) return 0;
  if (t < A.plate_w + 0.3) return (t - A.plate_w) / 0.3;
  if (t < A.plate_end - 0.3) return 1;
  if (t < A.plate_end) return (A.plate_end - t) / 0.3;
  return 0;
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; cam?: CamOverride }> = ({ t, cam }) => {
  const camera = useThree((s) => s.camera);
  const angle = cam
    ? cam.angle
    : interpolate(t, [0, 5, 8, 11, 15, 20], [-0.1, -0.06, -0.02, 0.0, 0.0, -0.06]);
  const dist = cam
    ? (cam.dist ?? 12)
    : interpolate(t, [0, 2, 5, 8, 11, 15, 20], [12.4, 13.0, 13.0, 11.8, 11.8, 12.2, 12.4]);
  const y = cam
    ? (cam.y ?? 0.6)
    : interpolate(t, [0, 5, 8, 11, 15, 20], [1.0, 1.0, 0.6, -0.35, 0.3, 1.0]);
  const lookY = cam
    ? (cam.lookY ?? -0.1)
    : interpolate(t, [0, 5, 8, 11, 15, 20], [-0.4, -0.4, -0.6, -0.9, -0.6, -0.4]);
  // RESTAGE: the food stays inside (z ~ 0.05) for the whole video, so the
  // camera looks at z = 0, not at the old out-on-the-counter plate (z 3.0).
  const lookZ = cam ? (cam.lookZ ?? 0) : 0;
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, lookY, lookZ);
  return null;
};

// One water dipole: red O + white H pair (a water molecule, H2O, drawn as a
// dipole pair so the spin reads). `spin` rotates it around its own centre.
const Dipole: React.FC<{
  pos: [number, number, number];
  spin: number;
  axis: "y" | "x";
  dim?: boolean;
  opacity?: number;
  scale?: number;
}> = ({ pos, spin, axis, dim, opacity = 1, scale = 1 }) => (
  <group
    position={pos}
    scale={scale}
    rotation={axis === "y" ? [0.3, spin, 0] : [spin, 0, 0.4]}
  >
    <mesh position={[0.1, 0, 0]} castShadow={false}>
      {/* Fix pass #3 (judge fail #1): radii 0.075/0.058 -> 0.052/0.040 and
          roughness 0.3 -> 0.95 with envMapIntensity 0.25 — the dipoles were
          perfect glossy balls that read as toy pom-poms ON the food. Matte
          + smaller + half-buried (see placement below) so they read as a
          small detail ON food, never the first thing the eye sees. */}
      <sphereGeometry args={[0.052, 12, 12]} />
      <meshStandardMaterial
        color={dim ? "#7A93A6" : C.moleculeRed}
        roughness={0.95}
        metalness={0}
        envMapIntensity={0.25}
        transparent
        opacity={opacity}
      />
    </mesh>
    <mesh position={[-0.1, 0, 0]} castShadow={false}>
      <sphereGeometry args={[0.04, 12, 12]} />
      <meshStandardMaterial
        color={dim ? "#93A8B8" : C.moleculeWhite}
        roughness={0.95}
        metalness={0}
        envMapIntensity={0.25}
        transparent
        opacity={opacity}
      />
    </mesh>
  </group>
);

// Surface dipoles on the food mound (upper-front hemisphere, so they read
// from every camera angle in the video). [theta from +y, phi around y]
// Fix pass #3: 8 -> 5 dipoles — the judge counted ~15 glossy spheres
// dominating every close frame. Five small matte dipoles is enough to keep
// the water-molecule concept while the mound reads as food first.
const SURFACE_DIPOLES: [number, number][] = [
  [0.6, -0.9], [0.55, 0.35], [0.8, 0.9],
  [1.1, 0.1], [1.25, -0.15],
];
// Interior dipoles (inside the mound — hidden until the cutaway fade).
const INNER_DIPOLES: [number, number, number][] = [
  [0.25, 0.15, 0.1], [-0.3, 0.2, -0.05], [0.05, 0.05, 0.3], [-0.15, 0.25, -0.25],
];
// Plate dipoles (inside the ceramic slab — almost no water in the plate).
const PLATE_DIPOLES: [number, number, number][] = [
  [-0.4, 0, 0.15], [0.05, 0, -0.12], [0.42, 0, 0.08],
];

// Fix pass #4 (judge fail — steam 2/10, the ONLY failing item): the
// pass-3 wisp was USELESS as a heat cue. Root cause, measured in the
// fix-3 stills: (1) the 7 puffs were up to 1.8 world units wide, spread
// over x -0.28..0.26, tinted mid-grey #8E9AA2 — in front of the closed
// door (f192/f336) they merged into a WIDE FOG BANK that washed out the
// mesh and read as smoke; (2) in the payoff (f418/f444) the same wide
// grey column projected onto the cavity in screen space and read as lamp
// glow / cavity haze, while the air directly above the mound was EMPTY —
// the base floated 0.2 above the mound top and the grey vanished against
// the white counter. Fix: ONE narrow column (6 puffs, total width ~0.45),
// white core, base planted ON the mound top (local y 0.42 — the mound
// top is 0.1 + 0.65*0.55 = 0.46), rising in front of the mound's front
// face (z +0.12..+0.24 toward the camera, so the column sits between the
// food and the cavity plane), growing only slightly as it rises. Six
// RESTAGE steam (5 Dec, final attempt): the pass-#4 wisps failed fresh-eye
// judge #4 at 3/10 — white cores at peak opacity 0.9 plus the deliberate
// cool blue-grey halo (140,165,185) read as a stack of hard-edged glowing
// white ovals with a blue halo, not a wispy column. The halo existed to
// read against the WHITE counter (plate out); the restage puts the steam
// back INSIDE the mid-grey cavity, so the halo is deleted with it.
// New discipline (soda-probe lessons): white-only radial gradient, NO
// coloured halo, NO emissive, peak opacity ~0.55 per puff so overlapping
// puffs accumulate into one soft continuous column instead of bright
// pearls; 7 puffs, tighter x spread, base planted ON the mound top
// (local y 0.42, mound top ~0.46 — puff bottoms are occluded by the mound
// via depth test, so the column visibly grows out of the food).
// OPACITY NOTE: 0.32 was tried first and MEASURED invisible at the payoff
// (f418: column +13 luminance vs the wall, reads as wall texture) —
// 0.55 targets a +45..55 delta with the soft gradient falloff. The
// pass-#4 "oval" failure was texture (hard white core 0.9 at 0.35 radius)
// + opacity 0.9 + the blue halo, not the opacity number alone.
const STEAM_PUFFS = [
  { x: -0.05, z: 0.18, ph: 0.0 },
  { x: 0.04, z: 0.22, ph: 0.14 },
  { x: -0.02, z: 0.14, ph: 0.29 },
  { x: 0.06, z: 0.2, ph: 0.43 },
  { x: -0.03, z: 0.16, ph: 0.57 },
  { x: 0.02, z: 0.24, ph: 0.71 },
  { x: -0.01, z: 0.19, ph: 0.86 },
];

const Steam: React.FC<{ t: number; level: number; camAngle: number }> = ({ t, level, camAngle }) => {
  if (level <= 0.01) return null;
  const tex = steamWispTexture();
  return (
    <>
      {STEAM_PUFFS.map((p, i) => {
        const cycle = ((t * 0.45 + p.ph * 1.4) % 1.4) / 1.4;
        const y = 0.42 + cycle * 1.15;
        const o = level * 0.55 * Math.sin(Math.PI * cycle);
        if (o <= 0.01) return null;
        const s = 0.26 + cycle * 0.2;
        const x = p.x + 0.05 * Math.sin(Math.PI * cycle + p.ph * 6.28) + 0.05 * cycle;
        const z = p.z + 0.05 * cycle;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, camAngle, 0]} castShadow={false} renderOrder={2}>
            <planeGeometry args={[s, s * 1.8]} />
            <meshBasicMaterial map={tex} color="#FFFFFF" transparent opacity={o} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

// Wave rings sweeping from the oven across the food (and through the plate).
// Loop-2 fix: the v1 rings were GIANT hoops (r up to 1.85) that wrapped the
// whole oven and crossed the pills. Now capped at r 1.2, centred at food
// level (y -0.8), so they wash over the plate instead of the whole frame.
const WaveRings: React.FC<{ t: number; on: boolean }> = ({ t, on }) => {
  if (!on) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const cycle = (((t - 5.2 + i * 0.45) % 1.35) + 1.35) % 1.35 / 1.35;
        // RESTAGE: the food stays inside, so the hoops sweep from the back
        // of the cavity (z -1.0) forward through the food (z 0.05) and out
        // the open door (z 1.2) — centred on the cavity/food (x -0.5), not
        // on the old out-on-the-counter plate.
        const z = -1.0 + cycle * 2.2;
        const r = 0.3 + cycle * 0.9;
        const o = 0.5 * (1 - cycle);
        return (
          <mesh key={i} position={[CAVITY_X, -0.8, z]} castShadow={false}>
            <torusGeometry args={[r, 0.035, 10, 48]} />
            <meshStandardMaterial
              color={C.waveAmber}
              roughness={0.3}
              metalness={0}
              transparent
              opacity={o}
              emissive={C.waveAmber}
              emissiveIntensity={0.5 * (1 - cycle)}
            />
          </mesh>
        );
      })}
    </>
  );
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const doorA = DOOR_OPEN * doorOpen01(A, t);
  const [px, py, pz] = platePose(A, t);
  const steam = steamLevel(A, t);
  const phase = spinPhase(A, t);
  const cut = cutaway(A, t);
  const wavesOn = t >= A.waves_w && t <= A.plate_end;
  const turntableRot = 0.3 * Math.min(t, A.door_w);
  // Fix pass #2: before the waves hit (t < waves_w = 8.04 s) the molecules
  // are a DETAIL on the food, not the subject — 0.55x scale, 0.6 opacity.
  // They ramp to full size/opacity over 1 s once the waves hit.
  // Fix pass #3: 0.55 -> 0.45 scale, 0.6 -> 0.45 opacity pre-wave (f0
  // showed red blobs through the mesh), and in the payoff / CTA beat
  // (t >= trans_w: f418/f425/f444) they dim again (0.65x opacity, 0.8x
  // scale) — hot food in the oven must read as FOOD, the molecules
  // are a small detail there, never the subject.
  const payoffK = t >= A.trans_w ? 0.65 : 1;
  const molK =
    (t < A.waves_w ? 0.45 : 0.45 + 0.55 * sstep((t - A.waves_w) / 1.0)) *
    (t >= A.trans_w ? 0.8 : 1);
  const molO =
    (t < A.waves_w ? 0.45 : 0.45 + 0.55 * sstep((t - A.waves_w) / 1.0)) * payoffK;
  // RESTAGE: steamBoost is DELETED — it existed to make the wisp read
  // against the WHITE counter once the plate had come out. The plate never
  // leaves now, so the steam lives inside the mid-grey cavity and needs no
  // boost (and the boost's opacity lift is part of what made the column
  // read as glowing ovals).

  // Camera azimuth (same table as CameraRig) — the steam planes yaw with
  // it so they stay face-on through the video's small orbit.
  const camAngle = interpolate(t, [0, 5, 8, 11, 15, 20], [-0.1, -0.06, -0.02, 0.0, 0.0, -0.06]);

  const marble = marbleTextures();
  const backsplash = backsplashTexture();
  const wallGradient = wallGradientTexture();
  const cavity = cavityTexture();
  const turntableTex = turntableTexture();
  const foodTex = foodTexture();

  // Fix pass #2: the food mound must read as FOOD, not a smooth dome.
  // Displaced sphere — deterministic low-frequency lumps (±12% radius) so
  // the silhouette is irregular like a real sauced/mashed mound. The
  // displacement is a continuous function of direction, so the UV seam
  // stays welded.
  const moundGeo = useMemo(() => {
    // thetaLength 1.99 cuts the sphere below the equator: the mound's
    // underside ends at plate-bottom level (local y -0.046) instead of
    // poking 0.2 BELOW the plate as a visible orange bulge (fix-2 still
    // f84). The cut edge (r 0.59) sits inside the plate disc (r 0.9),
    // so it is occluded from every video camera angle.
    const g = new SphereGeometry(0.65, 48, 32, 0, Math.PI * 2, 0, 1.99);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.sqrt(x * x + y * y + z * z);
      if (r < 1e-6) continue;
      const th = Math.acos(y / r);
      const ph = Math.atan2(z, x);
      const n =
        0.055 * Math.sin(3 * th + 1.7) * Math.sin(2 * ph + 0.6) +
        0.04 * Math.sin(5 * th + 0.3) * Math.sin(3 * ph + 2.1) +
        0.028 * Math.sin(8 * th + 2.9) * Math.sin(6 * ph + 0.8);
      const s = 1 + n;
      pos.setXYZ(i, x * s, y * s, z * s);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  // Door mesh window: fine perforated-screen dots, like the real door
  // (holes ~1-2 mm, much smaller than the 12.2 cm wavelength — the mesh
  // keeps the waves in while you can still see through it).
  const meshTex = useMemo(() => {
    const cv = document.createElement("canvas");
    // Loop #3: canvas 512x214 matches the mesh plane aspect (2.0457 x
    // 0.8539) so the perforation dots stay round; the old 256x256 square
    // texture would stretch 2.4x wide on the wider mesh.
    cv.width = 512;
    cv.height = 214;
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#0E0E10";
    ctx.fillRect(0, 0, 512, 214);
    ctx.fillStyle = "#4A4A4A";
    for (let y = 4; y < 214; y += 8) {
      for (let x = 4; x < 512; x += 8) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new CanvasTexture(cv);
    return tex;
  }, []);

  // Control-panel display: small dark window with green digits ("11:00",
  // like the reference). D3 fix loop #1 — the v1 display was a blank
  // light-green slab with no digits.
  // Fix loop #5 (Panel run #1 defect 2): the clock is a continuity
  // device — it reads 11:00 until the door opens (door_w 2.06 s, the
  // "dua menit kemudian" beat) and 11:02 after it. A static 11:00 during
  // a two-minute jump is a real defect. Two textures, swapped per frame;
  // the mesh below picks by t, so both stills and the matrix render see it.
  const makeDisplayTex = (label: string) => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 96;
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#2BFF7A";
    ctx.font = "bold 62px 'DejaVu Sans Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 52);
    return new CanvasTexture(cv);
  };
  const displayTex1100 = useMemo(() => makeDisplayTex("11:00"), []);
  const displayTex1102 = useMemo(() => makeDisplayTex("11:02"), []);
  const displayTex = t >= A.door_w ? displayTex1102 : displayTex1100;

  // Brand text on the door face (G6 fix loop #3): the reference has
  // "FARBERWARE" in small silver-grey letters centred below the mesh
  // window. One canvas texture on a transparent plane, slight emissive
  // lift so the letters read on the black glass.
  const brandTex = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 64;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, 512, 64);
    ctx.fillStyle = "#C9CED4";
    ctx.font = "bold 44px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    (ctx as unknown as { letterSpacing?: string }).letterSpacing = "10px";
    ctx.fillText("FARBERWARE", 256, 34);
    return new CanvasTexture(cv);
  }, []);

  // Control-panel button grid (F4 fix loop #2): the v1 grid was 12 large
  // BLANK light-grey buttons in 4 rows + saturated bright STOP/START at
  // ~35% of panel width. The reference has ~20 small LABELLED dark
  // buttons in 7 rows + small muted STOP/START at ~21% of panel width.
  // Loop #3: canvas 270x660 re-fit to the narrowed grid plane
  // (0.54x1.32 on the 15%-wide panel) — same 21 labelled buttons in 7
  // rows (4 function rows + 3 number rows) + STOP / 0 / START row.
  // Button 72x50 px = 0.10 world tall (~25 px in the front still).
  const buttonGridTex = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 270;
    cv.height = 660;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, 270, 660);
    // D2 fix (fix loop #4): the v3 labels OVERFLOWED their buttons (fresh-eye
    // judge measurement) — single-line 9-char labels ("Time Cook", "Door Open")
    // at 13px bold are ~70px wide in a 72px button. Now: 11px font, wider
    // buttons (78px), tighter gaps, and any label longer than 7 chars splits
    // to two lines, so every label sits fully inside its button.
    const bw = 78;
    const bh = 50;
    const gapX = 6;
    const x0 = 8;
    const drawBtn = (x: number, y: number, label: string, fill: string) => {
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + bw, y, x + bw, y + bh, r);
      ctx.arcTo(x + bw, y + bh, x, y + bh, r);
      ctx.arcTo(x, y + bh, x, y, r);
      ctx.arcTo(x, y, x + bw, y, r);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = "#5A616B";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 11px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const splitLabel = (s: string): string[] => {
        const bySpace = s.split(" ");
        if (bySpace.length > 1) return bySpace;
        if (s.includes("/")) {
          const p = s.split("/");
          return [p[0] + "/", p[1]];
        }
        return [s];
      };
      const lines = label.length > 7 ? splitLabel(label) : [label];
      if (lines.length > 1) {
        ctx.fillText(lines[0], x + bw / 2, y + bh / 2 - 9);
        ctx.fillText(lines.slice(1).join(" "), x + bw / 2, y + bh / 2 + 9);
      } else {
        ctx.fillText(label, x + bw / 2, y + bh / 2 + 1);
      }
    };
    const rows: string[][] = [
      ["Time Cook", "Time Defrost", "Weight Defrost"],
      ["Power", "Door Open", "Timer/Clock"],
      ["Popcorn", "Potato", "Pizza"],
      ["Frozen Veg", "Beverage", "Dinner Plate"],
      ["1", "2", "3"],
      ["4", "5", "6"],
      ["7", "8", "9"],
    ];
    const rowY = [16, 96, 176, 256, 340, 420, 500];
    rows.forEach((row, ri) => {
      row.forEach((label, ci) => {
        drawBtn(x0 + ci * (bw + gapX), rowY[ri], label, "#2E3237");
      });
    });
    ctx.fillStyle = "#9AA3AD";
    ctx.font = "bold 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXPRESS COOK", 135, 325);
    drawBtn(x0, 580, "STOP", "#7B2D26");
    drawBtn(x0 + (bw + gapX), 580, "0", "#2E3237");
    drawBtn(x0 + 2 * (bw + gapX), 580, "START", "#1F6B43");
    return new CanvasTexture(cv);
  }, []);

  return (
    <>
      <fog attach="fog" args={["#12291F", 14, 26]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.5} color="#FFE8C0" />
      <pointLight position={[0, 2.5, 2.5]} intensity={0.7} color="#7CC4FF" distance={12} />
      {/* Warm interior light: the cavity (and the food through the mesh) must
          never read as a black hole. Fix pass #2 (judge fail): the v1 light
          (intensity 2.0, no fixture, flat #3F454B liner) left the cavity a
          uniform unlit grey box. Now there is a real LAMP — a warm emissive
          fixture on the cavity's right wall (where real microwaves put it),
          clearly visible when the door opens — plus a 3x stronger point
          light at the lamp so the walls show genuine falloff (bright near
          the lamp, darker toward the floor/corners), and a brushed-texture
          liner (cavityTexture) instead of flat grey. */}
      <pointLight position={[0.65, 0.5, 0.3]} intensity={6} color="#FFE8C0" distance={5} decay={2} />
      {/* lamp fixture: warm emissive cover on the right cavity wall */}
      <mesh position={[0.86, 0.45, 0.3]}>
        <boxGeometry args={[0.05, 0.5, 0.26]} />
        <meshStandardMaterial
          color="#FFF2DC"
          roughness={0.4}
          metalness={0}
          emissive="#FFE8C0"
          emissiveIntensity={2.2}
        />
      </mesh>

      {/* Kitchen context (Bos rule 5 Dec 10:38 — educational content must
          NEVER sit on a plain black/dark void; every frame needs real
          context). Countertop: light marble slab (procedural map +
          roughnessMap + bumpMap, top face via attach="material-2") matching
          the reference interior photo's white marble counter. Backsplash:
          sage-green subway tiles on a vertical gradient (darker toward the
          top, fading into the #12291F palette) — the wall fills the whole
          top region of the frame so no part of any frame is empty void.
          ContactShadows grounds the oven with a real contact shadow. */}
      <mesh position={[0, 3.5, -5]} receiveShadow={false}>
        <planeGeometry args={[30, 12]} />
        <meshStandardMaterial map={backsplash} roughness={0.9} metalness={0} />
      </mesh>
      {/* Smooth vertical gradient over the wall (dark #12291F at the top,
          fading to transparent): a single non-repeating overlay, so the
          top of the frame fades into the palette without the banding a
          gradient baked into the tiled texture caused. */}
      <mesh position={[0, 3.5, -4.98]}>
        <planeGeometry args={[30, 12]} />
        <meshBasicMaterial map={wallGradient} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, -1.71, 1]} receiveShadow>
        <boxGeometry args={[20, 0.5, 18]} />
        <meshStandardMaterial attach="material-0" color="#8A877E" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-1" color="#8A877E" roughness={0.85} metalness={0} />
        <meshStandardMaterial
          attach="material-2"
          map={marble.map}
          roughnessMap={marble.roughnessMap}
          roughness={1}
          bumpMap={marble.map}
          bumpScale={0.015}
          metalness={0}
          envMapIntensity={0.4}
        />
        <meshStandardMaterial attach="material-3" color="#6E6B63" roughness={0.9} metalness={0} />
        <meshStandardMaterial attach="material-4" color="#8A877E" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-5" color="#8A877E" roughness={0.85} metalness={0} />
      </mesh>
      <ContactShadows
        position={[0, -1.458, 0.3]}
        opacity={0.75}
        scale={9}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* Oven body — PANELS, not a solid box (the door opens onto a real
          cavity). Enamel white, roughness 0.4 so it never blows out.
          W 4.1 x H 2.265 (W:H 1.81, D4 fix loop #1). */}
      <mesh position={[0, 1.0075, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.1, 0.15, 2.7]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      {/* Fix pass #2: thin white front lip closing the slot above the door.
          The door-top shortening (item 4) left a 0.05 horizontal slot
          between the door top (world 0.8825) and the top-band bottom
          (0.9325), and the LIT cavity + lamp shone through it as a grey
          band above the closed door in stills f0/f192/f336. This lip
          (y 0.8605..0.9325, only 0.02 deep, flush with the body front
          plane) closes the slot with white enamel. It is deliberately a
          shallow front lip, NOT a taller top band: a taller band would
          protrude into the cavity and cover the ceiling liner. */}
      <mesh position={[0, 0.8965, 1.34]} castShadow>
        <boxGeometry args={[4.1, 0.072, 0.02]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[0, -1.1075, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.1, 0.15, 2.7]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[-1.975, -0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.15, 1.965, 2.7]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[1.975, -0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.15, 1.965, 2.7]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[0, -0.05, -1.275]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 1.965, 0.15]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      {/* Divider between the cavity and the control-panel bay. */}
      <mesh position={[0.96, -0.05, 0]} castShadow>
        <boxGeometry args={[0.12, 1.965, 2.7]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>

      {/* Cavity liner (faces inward). F5 fix loop #2: every liner
          plane was COPLANAR with a body-panel face (floor y=-1.0325 ==
          bottom-panel top, ceiling == top-panel bottom, walls == side
          panel / divider faces) — the z-fighting read as a jagged black
          zigzag on the cavity floor in still-f84/f418. Each plane is now
          offset 0.005 inward so no two faces share a plane.
          Fix pass #2: flat #3F454B -> brushed-steel cavityTexture + the
          lamp above, so the cavity reads as a LIT metal box with visible
          wall detail and light falloff, not an empty grey box. */}
      <mesh position={[-0.5, -1.0275, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 2.55]} />
        <meshStandardMaterial map={cavity} color="#FFFFFF" roughness={0.85} metalness={0.1} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[-0.5, 0.9275, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 2.55]} />
        <meshStandardMaterial map={cavity} color="#FFFFFF" roughness={0.85} metalness={0.1} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[-0.5, -0.05, -1.19]}>
        <planeGeometry args={[2.8, 1.965]} />
        <meshStandardMaterial map={cavity} color="#FFFFFF" roughness={0.85} metalness={0.1} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[-1.895, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 1.965]} />
        <meshStandardMaterial map={cavity} color="#FFFFFF" roughness={0.85} metalness={0.1} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[0.895, -0.05, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.55, 1.965]} />
        <meshStandardMaterial map={cavity} color="#FFFFFF" roughness={0.85} metalness={0.1} envMapIntensity={0.4} />
      </mesh>

      {/* Glass turntable inside the cavity (visible at the plate's rim when
          the door is open — the plate sits on it for the whole video now).
          Rotates only while the door is closed at the
          start (the "heating" beat). Fix pass #2: the v1 disc was a flat
          semi-transparent grey pancake. Now it has concentric-ridge glass
          texture, a raised glossy rim band that catches the lamp, and a
          centre hub — a glass platter, not a grey disc. */}
      <group position={[CAVITY_X, -1.0025, CAVITY_Z]} rotation={[0, turntableRot, 0]}>
        <mesh castShadow={false}>
          <cylinderGeometry args={[1.0, 1.0, 0.05, 48]} />
          <meshStandardMaterial
            map={turntableTex}
            color="#FFFFFF"
            roughness={0.12}
            metalness={0}
            transparent
            opacity={0.62}
            envMapIntensity={1.2}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
          <torusGeometry args={[0.97, 0.035, 12, 64]} />
          <meshStandardMaterial
            color="#E8F2F8"
            roughness={0.08}
            metalness={0}
            transparent
            opacity={0.85}
            envMapIntensity={1.4}
          />
        </mesh>
        <mesh position={[0, 0.035, 0]} castShadow={false}>
          <cylinderGeometry args={[0.16, 0.2, 0.05, 24]} />
          <meshStandardMaterial
            color="#B9CBD8"
            roughness={0.25}
            metalness={0}
            transparent
            opacity={0.8}
            envMapIntensity={1.0}
          />
        </mesh>
      </group>

      {/* Ventilation slots: BOTH sides (D5 fix loop #1 — the v1 right side
          was plain grey in the side still).
          D1 fix (fix loop #4): the TOP vents are DELETED — their boxes
          (y 1.1, top 1.12) protruded 0.0375 above the roofline (roof top
          1.0825) and read as a black bar sticking up from the roof in the
          hook frame. The reference microwave has a plain white roof; the
          side vents stay. */}
      {[-0.7, -0.4, -0.1, 0.2, 0.5].map((y) => (
        <mesh key={y} position={[-2.07, y, 0]}>
          <boxGeometry args={[0.04, 0.07, 1.6]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {[-0.7, -0.4, -0.1, 0.2, 0.5].map((y) => (
        <mesh key={`r${y}`} position={[2.07, y, 0]}>
          <boxGeometry args={[0.04, 0.07, 1.6]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.6} metalness={0.2} />
        </mesh>
      ))}

      {/* Feet */}
      {[-1.75, 1.75].map((x) =>
        [-1.0, 1.0].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -1.38, z]}>
            <cylinderGeometry args={[0.12, 0.12, 0.16, 16]} />
            <meshStandardMaterial color={C.steelDark} roughness={0.6} metalness={0.2} />
          </mesh>
        )),
      )}

      {/* Control panel (right strip): black panel + SMALL dark display with
          green digits + labelled button grid + muted STOP/START.
          Loop #3 (coordinator pixel measurement): the panel is 15.1% of
          body width (0.619 wide, x 1.3407..1.9598) and 72.8% of body
          height (1.649 tall, y -0.7816..0.8673). Loop #2 had it 27.8%
          wide — the whole front-face defect. Display 0.55x0.21 (D4 fix
          loop #4: 0.55/0.6191 = 88.8% of panel width, matching the
          reference ~89%; was 0.44 = 71%), grid 0.54x1.32 (same 21 labelled
          buttons, canvas re-fit — see buttonGridTex).
          D5 fix (fix loop #4): the v3 panel top edge sat at y 0.8673 with a
          bare strip of panelBlack between the display top and the panel top
          — the strip + the panel-box top face lit GREY under the key light
          and read as a grey wedge floating above the panel (pixel-measured
          in still-f0: grey 109-155 at y 678-693, above the black front).
          The panel box now extends up to y 0.94 (top edge tucked into the
          white top band), the display moved up to cover the strip, and the
          panel material is metalness 0 / roughness 0.55 so any remaining
          bare black stays black. */}
      <mesh position={[1.6503, 0.0792, 1.36]} castShadow>
        <boxGeometry args={[0.6191, 1.7216, 0.06]} />
        <meshStandardMaterial color={C.panelBlack} roughness={0.55} metalness={0} />
      </mesh>
      {/* White base cover under the shortened panel: with the panel ending
          at y=-0.7816 the bay below it was open — the front still showed
          the dark bay interior under the panel. The reference is white
          enamel all the way down there (same white base band as under the
          door). Front flush with the black panel. */}
      <mesh position={[1.6503, -0.9821, 1.36]} castShadow>
        <boxGeometry args={[0.6191, 0.4009, 0.06]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      {/* Thin white seam backing between the door face and the panel
          (G3 loop #3): the 1.1% seam (x 1.2956..1.3407) would otherwise
          show the dark panel-bay interior. This enamel strip sits just
          behind the front plane (front z 1.345) so the gap reads as the
          thin white seam in the reference; it also frames the cavity
          opening in white when the door is open. The divider box at
          x 0.96 and the cavity liner are NOT moved (cavity untouched). */}
      <mesh position={[1.18, -0.05, 1.315]} castShadow>
        <boxGeometry args={[0.33, 1.98, 0.06]} />
        <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
      </mesh>
      <mesh position={[1.6503, 0.79, 1.41]}>
        <planeGeometry args={[0.55, 0.21]} />
        <meshStandardMaterial
          map={displayTex}
          roughness={0.3}
          metalness={0}
          emissive="#FFFFFF"
          emissiveMap={displayTex}
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[1.6503, -0.08, 1.4]}>
        <planeGeometry args={[0.54, 1.32]} />
        <meshStandardMaterial map={buttonGridTex} roughness={0.4} metalness={0.1} transparent />
      </mesh>
      {/* D3 fix (fix loop #4): the white push-tab is DELETED — at
          (1.4107, -0.8) it overlapped the STOP button's left edge (its top
          -0.65 cut into the STOP row at -0.58..-0.68) and read as a white
          tab covering STOP in every still. The reference has no such tab
          on the panel face (its door release sits below the panel, flush
          with the white base band); STOP must be fully legible. */}

      {/* The door: BLACK glass face + inset perforated mesh window.
          Loop #3 (coordinator pixel measurement — loop #2 targeted the
          model's own values, not the reference): the face is 3.2472 wide
          (79.2% of body width, x -1.9516..1.2956) x 1.7078 tall (75.4% of
          body height, y -0.8473..0.8605); top band 0.222 (9.8%), bottom
          base 0.3352 (14.8%). The mesh is 2.0457 wide (63.0% of face
          width) x 0.8539 tall (50.0% of face height), centred in the face.
          Brand FARBERWARE sits below the mesh (G6). NO long handle (D2)
          — the real oven opens with the push-tab above. Hinge on the
          LEFT edge; rotates open ~80 deg. */}
      <group position={HINGE} rotation={[0, doorA, 0]}>
        {/* rails (white frame around the black door face).
            Fix pass #2 (NEW judge defect): the v1 door top sat exactly at
            the roofline (local y 1.1325 = world 1.0825). When the door is
            open the free top corner swings to z ~4.7, close to the camera,
            and perspective lifts it ~49 px ABOVE the roofline at f418
            (measured by projecting the real camera rig — see
            /tmp/door_projection.py). The door top is now local y 0.9325
            (world 0.8825, 0.20 below the roofline): the free corner
            projects 22+ px BELOW the roofline at every open frame
            (f84/f418/f425/f444 verified numerically). The white top rail
            is deleted — the exposed white top band behind it reads as the
            same white band when the door is closed. */}
        <mesh position={[0.0492, -0.1, 0.06]} castShadow>
          <boxGeometry args={[0.0984, 2.065, 0.12]} />
          <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
        </mesh>
        <mesh position={[3.3682, -0.1, 0.06]} castShadow>
          <boxGeometry args={[0.0451, 2.065, 0.12]} />
          <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
        </mesh>
        <mesh position={[1.722, -0.9649, 0.06]} castShadow>
          <boxGeometry args={[3.2472, 0.3352, 0.12]} />
          <meshStandardMaterial color={C.enamel} roughness={0.42} metalness={0.1} envMapIntensity={0.55} />
        </mesh>
        {/* black door face — built as 4 STRIPS around the mesh opening
            (fix loop #4, realism): the v3 face was a SOLID box behind the
            mesh plane, so the window could never show the cavity — it read
            as a black hole. Now the mesh opening (local x 0.699..2.745,
            y -0.370..0.484) is a real hole: through it you see the lit
            cavity, the turntable and the food, like the reference interior
            photo (grey lit window, plate visible through the mesh). */}
        <mesh position={[0.3987, 0.0566, 0.1]} castShadow>
          <boxGeometry args={[0.6006, 1.7078, 0.04]} />
          <meshStandardMaterial color={C.doorGlass} roughness={0.35} metalness={0.1} envMapIntensity={0.5} />
        </mesh>
        <mesh position={[3.0457, 0.0566, 0.1]} castShadow>
          <boxGeometry args={[0.6014, 1.7078, 0.04]} />
          <meshStandardMaterial color={C.doorGlass} roughness={0.35} metalness={0.1} envMapIntensity={0.5} />
        </mesh>
        <mesh position={[1.722, 0.6973, 0.1]} castShadow>
          <boxGeometry args={[2.046, 0.4265, 0.04]} />
          <meshStandardMaterial color={C.doorGlass} roughness={0.35} metalness={0.1} envMapIntensity={0.5} />
        </mesh>
        <mesh position={[1.722, -0.5837, 0.1]} castShadow>
          <boxGeometry args={[2.046, 0.4273, 0.04]} />
          <meshStandardMaterial color={C.doorGlass} roughness={0.35} metalness={0.1} envMapIntensity={0.5} />
        </mesh>
        {/* perforated mesh window inset in the black face — opacity 0.75 ->
            0.6 (fix loop #4) so the lit cavity behind reads through it.
            The plane is 2.09x0.90, slightly LARGER than the opening
            (2.046x0.854): the strips' inner edge faces caught the key light
            and read as thin light vertical seams at the window edges — the
            overlap covers them. */}
        <mesh position={[1.722, 0.0566, 0.16]}>
          <planeGeometry args={[2.09, 0.9]} />
          <meshStandardMaterial map={meshTex} roughness={0.4} metalness={0.1} transparent opacity={0.6} />
        </mesh>
        {/* brand text below the mesh, like the reference (G6) */}
        <mesh position={[1.722, -0.54, 0.13]}>
          <planeGeometry args={[0.56, 0.07]} />
          <meshStandardMaterial
            map={brandTex}
            roughness={0.4}
            metalness={0.1}
            transparent
            emissive="#FFFFFF"
            emissiveMap={brandTex}
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>

      {/* Plate + food + molecules + steam (one group, slides in/out). */}
      <group position={[px, py, pz]}>
        {/* ceramic plate: white disc + rim. X-ray fade during the plate beat
            so the (almost absent) water inside it becomes visible.
            Fix pass #2: the rim was a thin 0.045 tube that vanished against
            the white counter — now a 0.06 tube plus a shallow groove band so
            the rim reads as a distinct plate edge under the food. */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[PLATE_R, PLATE_R, 0.1, 48]} />
          <meshStandardMaterial
            color={C.plateWhite}
            roughness={0.3}
            metalness={0}
            transparent
            opacity={1 - 0.55 * cut}
          />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.82, 0.06, 12, 48]} />
          <meshStandardMaterial
            color={C.plateWhite}
            roughness={0.3}
            metalness={0}
            transparent
            opacity={1 - 0.55 * cut}
          />
        </mesh>
        <mesh position={[0, 0.052, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.66, 0.015, 8, 48]} />
          <meshStandardMaterial
            color="#DCD8CF"
            roughness={0.4}
            metalness={0}
            transparent
            opacity={1 - 0.55 * cut}
          />
        </mesh>
        {/* food mound: warm orange-brown.
            Fix pass #3 (judge fail #1): the cutaway fade was 1 - 0.65*cut —
            at f336 the mound went semi-transparent and the balls floated
            off it like a molecule diagram. Now 1 - 0.10*cut: the mound
            stays OPAQUE in the cutaway with the molecules ON its surface.
            The plate x-ray (below, 0.55 fade) is what carries the
            "almost no water in the plate" beat; the interior dipoles stay
            hidden inside the opaque mound. */}
        <mesh position={[0, 0.1, 0]} scale={[1, 0.55, 1]} castShadow geometry={moundGeo}>
          <meshStandardMaterial
            map={foodTex}
            color="#FFFFFF"
            roughness={0.55}
            metalness={0}
            envMapIntensity={0.7}
            transparent
            opacity={1 - 0.1 * cut}
          />
        </mesh>
        {/* three small lumps on the mound so it reads as food, not a ball.
            Fix pass #3: r 0.19 -> 0.13, sunk deeper (y 0.30-0.36 -> 0.24-0.28)
            and recoloured foodDark -> foodOrange — at r 0.19 in dark brown
            they read as giant red balls on the mound (f84/f192/f418). */}
        {[[0.3, 0.26, 0.15], [-0.28, 0.24, 0.2], [0.05, 0.28, -0.25]].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} castShadow={false}>
            <sphereGeometry args={[0.13, 16, 16]} />
            <meshStandardMaterial
              map={foodTex}
              color={C.foodOrange}
              roughness={0.6}
              metalness={0}
              transparent
              opacity={1 - 0.1 * cut}
            />
          </mesh>
        ))}
        {/* surface dipoles: spin fast when the waves hit.
            Fix pass #2: the v1 dipoles FLOATED above the mound (placed on a
            0.68 sphere while the squashed mound surface is an ellipsoid) and
            dominated the hook frame. Now they sit ON the ellipsoid surface
            (0.66 / 0.38 semi-axes, nestled into the food) and are 0.55x /
            0.6 opacity before the waves hit, ramping to full only once the
            waves start — at f0 the viewer sees FOOD with a detail on it.
            Fix pass #3: 0.66/0.38 -> 0.60/0.33 semi-axes — the centres now
            sit ~0.05 INSIDE the mound surface (semi-axes 0.65/0.3575), so
            the small matte spheres are HALF-BURIED in the food instead of
            sitting on top of it like pom-poms. */}
        {SURFACE_DIPOLES.map(([theta, phi], i) => {
          const x = 0.6 * Math.sin(theta) * Math.sin(phi);
          const y = 0.1 + 0.33 * Math.cos(theta);
          const z = 0.6 * Math.sin(theta) * Math.cos(phi);
          return (
            <Dipole
              key={i}
              pos={[x, y, z]}
              spin={phase + i * 0.7}
              axis={i % 2 === 0 ? "y" : "x"}
              scale={molK}
              opacity={molO}
            />
          );
        })}
        {/* interior dipoles: hidden until the cutaway fade */}
        {INNER_DIPOLES.map(([x, y, z], i) => (
          <Dipole key={i} pos={[x, 0.1 + y, z]} spin={phase * 0.5 + i} axis="y" opacity={cut} />
        ))}
        {/* plate dipoles: dim, NEVER spin — the plate has almost no water.
            Loop-2: opacity 0.75 -> 0.95, the v1 dots were too faint to spot
            in the x-ray still. */}
        {PLATE_DIPOLES.map(([x, y, z], i) => (
          <Dipole key={i} pos={[x, y, z]} spin={0.4 * i} axis="y" dim opacity={0.95 * cut} />
        ))}
        <Steam t={t} level={steam} camAngle={camAngle} />
      </group>

      <WaveRings t={t} on={wavesOn} />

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
  // NOTE (deviation from package §3, measured): the big number sits at
  // y=200, NOT y=560 — at y=560 it overlapped the oven door in the waves
  // beat (frame-check §7.6); the top band is free once the hook labels end
  // (plate_lift 4.96 < big_w 8.34). Font 72 (not 96) so the 14-char string
  // stays inside x=150-930.
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.plate_lift, id: "labels-food-plate" },
    { t0: A.waves_w, t1: A.number_end, id: "pills-waves" },
    { t0: A.big_w, t1: A.number_end, id: "big-number" },
    { t0: A.plate_w, t1: A.trans_end, id: "pill-plate" },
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
  return (
    <>
      <div style={{ ...tag, left: 150, opacity: op("labels-food-plate") }}>MAKANAN PANAS</div>
      <div style={{ ...tag, left: 550, opacity: op("labels-food-plate") }}>PIRING DINGIN</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pills-waves") }}>
        2,45 GHz
      </div>
      {/* Fix loop #5 (Panel run #1 defect 3): the second pill was "12,2 cm"
          — a correct number (lambda = c/f) that the narration never speaks.
          Rewording it to "2,45 GHz" would duplicate the pill above, so the
          pill is DROPPED instead: every on-screen number must be spoken. */}
      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 72, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-number"),
          whiteSpace: "nowrap",
        }}
      >
        2,45×10⁹/detik
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-plate") }}>
        PIRING HAMPIR TANPA AIR
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        PANAS atau DINGIN?
      </div>
    </>
  );
};

export const P21: React.FC<P21Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 1.0, 12.4] }}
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
