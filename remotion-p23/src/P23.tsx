// Part 23 — FULL 3D: a candle flame is blue at the base, yellow at the top.
// 1080x1920, 24fps, 22.50s (540 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - Cream pillar candle (r 0.55, h 2.0 — a real pillar candle IS a straight
//   cylinder) on a white ceramic saucer, wooden table, sage plaster wall,
//   matchbox prop (no text on it — nothing for the Panel spellcheck to
//   misread). Wax pool (glossy disc) + one drip down the side.
// - Flame: lathe teardrop (outer yellow-orange, emissive) + smaller blue
//   cone at the base (complete combustion) + tiny dark inner zone around
//   the wick (unburnt wax vapour). Flicker is deterministic sine sums of t.
// - Soot: 14 small ember dots rising inside the yellow zone (glowing, not
//   the subject — P21 dipole lesson: small, never the first thing seen).
// - Oxygen: 10 pale-blue dots drifting IN toward the blue base during the
//   blue beat only.
// - Flame light: orange point light at the flame, intensity flickering
//   with the same function as the flame scale, so the candle top + wall
//   breathe with the flame.
//
// RULE 13 FIDELITY: a pillar candle is a cylinder with a slightly rounded
// top edge + a teardrop flame — the silhouette at 360 px must read as
// "candle with a flame", never as a plain pole or a balloon. Verified in
// local stills (full-res + ~360 px, all camera angles) before the full
// render (see package §3).
//
// MATERIAL LESSONS from P19/P21 (do not regress):
// - metalness <= 0.7, roughness ~0.3-0.4, bright base colour, ambient >= 0.5,
//   key >= 1.6 — metalness 1.0 with no env map renders BLACK.
// - White/cream wax: roughness 0.5, key 1.6 — never blows out to pure white.
// - Flame: meshBasicMaterial with a vertical gradient texture (fix loop
//   #2) — a Standard material + the 1.6 key light washed the flame out to
//   flat pale cream; the Basic gradient gives the real orange->yellow
//   ramp, unlit and exact. Blue cone stays Standard emissive (renders
//   light blue well). Soot dots use ADDITIVE blending so they glow
//   through the semi-transparent flame instead of sitting on top of it.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { LatheGeometry, Vector2, AdditiveBlending } from "three";
import { C, FPS, H, W, guard, type CamOverride, type P23Props, type Timeline } from "./timeline";
import {
  flameTexture,
  glowTexture,
  plasterTexture,
  setupEnv,
  wallGradientTexture,
  woodTexture,
} from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; table top y=-1.46, candle base y=-1.42) ----
const TABLE_Y = -1.46;
const FLAME_Y = 0.72; // flame base (wick tip)

// ---- Flame flicker (deterministic sine sums of t — no random per frame) ----
const flickS = (t: number) => 1 + 0.04 * Math.sin(2 * Math.PI * 2.9 * t + 0.7) + 0.02 * Math.sin(2 * Math.PI * 5.7 * t + 2.1);
const flickY = (t: number) => 1 + 0.06 * Math.sin(2 * Math.PI * 3.7 * t + 1.3) + 0.03 * Math.sin(2 * Math.PI * 8.9 * t + 0.4);
const swayX = (t: number) => 0.02 * Math.sin(2 * Math.PI * 1.9 * t + 0.2);
const lightI = (t: number) => 5 + 1.2 * Math.sin(2 * Math.PI * 3.7 * t + 1.3) + 0.6 * Math.sin(2 * Math.PI * 7.1 * t + 0.9);

// Blue-beat boost 0..1 (ramps in after blue_w, holds to yellow_w, out after).
const blueBoost = (A: Record<string, number>, t: number): number => {
  if (t < A.blue_w) return 0;
  if (t < A.blue_w + 0.5) return (t - A.blue_w) / 0.5;
  if (t < A.yellow_w) return 1;
  if (t < A.yellow_w + 0.5) return 1 - (t - A.yellow_w) / 0.5;
  return 0;
};

// Soot opacity: ZERO before the yellow beat (a lone ember floating beside
// the flame in the hook reads as dirt on the wall — f000), strong in the
// yellow beat, fading back after the number beat.
const sootOp = (A: Record<string, number>, t: number): number => {
  if (t < A.yellow_w) return 0;
  const base = 0.95 * sstep((t - A.yellow_w) / 0.5);
  if (t < A.number_end) return base;
  return base - (base - 0.3) * sstep((t - A.number_end) / (A.trans_w - A.number_end));
};

// Oxygen-dot opacity: only during the blue beat.
const oxOp = (A: Record<string, number>, t: number): number => {
  if (t < A.blue_w || t > A.yellow_w) return 0;
  if (t < A.blue_w + 0.5) return (t - A.blue_w) / 0.5;
  if (t > A.yellow_w - 0.5) return (A.yellow_w - t) / 0.5;
  return 1;
};

// Outer flame profile, shared by the geometry and the flame-radius helper
// (soot dots must stay INSIDE the flame at their height — fix loop #2).
const FLAME_PROFILE: [number, number][] = [
  [0.001, 0], [0.07, 0.02], [0.1, 0.1], [0.11, 0.22], [0.105, 0.4],
  [0.09, 0.6], [0.06, 0.8], [0.03, 0.95], [0.001, 1.05],
];
// Flame radius at a given local height (piecewise-linear over the profile).
const flameR = (y: number): number => {
  if (y <= 0) return FLAME_PROFILE[0][0];
  for (let i = 1; i < FLAME_PROFILE.length; i++) {
    const [r0, y0] = FLAME_PROFILE[i - 1];
    const [r1, y1] = FLAME_PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return FLAME_PROFILE[FLAME_PROFILE.length - 1][0];
};

// Soot dots: [angle, radial fraction 0..1 of flame radius, rise speed, phase].
const SOOT: [number, number, number, number][] = [
  [0.3, 0.45, 0.32, 0.0], [1.2, 0.6, 0.28, 0.15], [2.1, 0.35, 0.38, 0.3],
  [2.9, 0.7, 0.26, 0.45], [3.8, 0.5, 0.34, 0.6], [4.6, 0.65, 0.3, 0.75],
  [5.5, 0.4, 0.36, 0.9], [0.9, 0.75, 0.25, 0.2], [1.8, 0.55, 0.33, 0.5],
  [2.6, 0.8, 0.27, 0.65], [3.4, 0.45, 0.35, 0.8], [4.3, 0.6, 0.29, 0.1],
  [5.9, 0.5, 0.31, 0.4], [0.1, 0.65, 0.37, 0.55],
];

// Oxygen dots: [angle, phase].
const OXYGEN: [number, number][] = [
  [0.5, 0.0], [1.3, 0.1], [2.2, 0.2], [3.0, 0.3], [3.9, 0.4],
  [4.7, 0.5], [5.6, 0.6], [0.9, 0.7], [2.7, 0.8], [4.2, 0.9],
];

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors (every anchor is load-bearing):
// hold the medium shot through the hook, zoom in across the payoff,
// close on the flame base (blue) then body (yellow), hold for the number,
// pull back through the transition, and land EXACTLY on the opening pose
// at 22.5 s (micro-loop: frame 0 == last frame).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.blue_w, A.yellow_w, A.number_w, A.number_end, A.trans_w, A.trans_end, A.cta_w, 22.5];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.08, -0.08, -0.07, -0.06, -0.03, 0.0, 0.02, 0.02, 0.03, 0.01, -0.05, -0.08]);
  const dist = cam
    ? (cam.dist ?? 10.5)
    : interpolate(t, K, [10.5, 10.5, 9.5, 8.2, 5.0, 4.6, 4.6, 4.6, 6.5, 9.0, 10.0, 10.5]);
  const y = cam
    ? (cam.y ?? 0.5)
    : interpolate(t, K, [0.5, 0.5, 0.65, 0.8, 1.0, 1.05, 1.05, 1.05, 0.9, 0.7, 0.55, 0.5]);
  const lookY = cam
    ? (cam.lookY ?? -0.2)
    : interpolate(t, K, [-0.2, -0.2, 0.2, 0.7, 1.05, 1.1, 1.1, 1.1, 0.8, 0.3, -0.1, -0.2]);
  const lookZ = cam ? (cam.lookZ ?? 0) : 0;
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, lookY, lookZ);
  return null;
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const boost = blueBoost(A, t);
  const soot = sootOp(A, t);
  const oxy = oxOp(A, t);
  const fs = flickS(t);
  const fy = flickY(t);
  const sx = swayX(t);
  const li = lightI(t);

  const wood = woodTexture();
  const plaster = plasterTexture();
  const wallGradient = wallGradientTexture();
  const glow = glowTexture();
  const flameTex = flameTexture();

  // Flame lathe geometries (teardrop profiles, [radius, height]).
  // Fix loop #1 (f000 vs reference-candle.jpg): the v1 flame was too FAT
  // (max r 0.17 — a leaf/balloon, not a candle flame; the reference flame
  // is a narrow tongue, ~12% of the candle width) and the blue cone was
  // buried INSIDE the outer flame (invisible at every distance). Now the
  // outer flame is narrow (max r 0.11) and the blue cone pokes OUTSIDE it
  // at the base (r 0.12 at y 0.06 vs outer ~0.085) — a visible blue skirt
  // around the flame base, like the real blue zone.
  // Fix loop #2 (f168/f264): the outer flame is a meshBasicMaterial with
  // the gradient texture (the Standard + key light washed it pale cream)
  // plus a brighter inner core, so the flame has a real colour ramp and
  // a bright centre instead of a flat plastic toy flame.
  const flameGeo = useMemo(() => {
    return new LatheGeometry(FLAME_PROFILE.map(([x, y]) => new Vector2(x, y)), 32);
  }, []);
  const coreGeo = useMemo(() => {
    const pts: [number, number][] = [
      [0.001, 0], [0.038, 0.02], [0.055, 0.1], [0.06, 0.22], [0.058, 0.4],
      [0.05, 0.6], [0.033, 0.8], [0.016, 0.95], [0.001, 1.0],
    ];
    return new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 24);
  }, []);
  const blueGeo = useMemo(() => {
    const pts: [number, number][] = [
      [0.001, 0], [0.1, 0.02], [0.118, 0.06], [0.112, 0.12],
      [0.1, 0.2], [0.07, 0.3], [0.03, 0.38], [0.001, 0.44],
    ];
    return new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 32);
  }, []);
  const darkGeo = useMemo(() => {
    const pts: [number, number][] = [
      [0.001, 0], [0.04, 0.02], [0.05, 0.08], [0.03, 0.16], [0.001, 0.22],
    ];
    return new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 24);
  }, []);

  // Camera azimuth (same table as CameraRig) — the glow sprites yaw with
  // it so they stay face-on through the video's small orbit.
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.blue_w, A.yellow_w, A.number_w, A.number_end, A.trans_w, A.trans_end, A.cta_w, 22.5];
  const camAngle = interpolate(t, K, [-0.08, -0.08, -0.07, -0.06, -0.03, 0.0, 0.02, 0.02, 0.03, 0.01, -0.05, -0.08]);

  return (
    <>
      <fog attach="fog" args={["#2E3B33", 14, 26]} />
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={1.6}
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
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.4} color="#FFE8C0" />
      {/* Flame light: warm orange, flickering with the flame scale so the
          candle top + wall breathe with the flame. */}
      <pointLight position={[0, 1.35, 0.6]} intensity={li} color="#FFB060" distance={7} decay={2} />

      {/* Dining-room context (Bos rule 5 Dec 10:38 — educational content
          must NEVER sit on a plain black/dark void; every frame needs real
          context). Sage plaster wall + dark gradient toward the top +
          wooden baseboard + wooden table. ContactShadows grounds the
          saucer with a real contact shadow. */}
      <mesh position={[0, 3.5, -5]} receiveShadow={false}>
        <planeGeometry args={[30, 12]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      <mesh position={[0, 3.5, -4.98]}>
        <planeGeometry args={[30, 12]} />
        <meshBasicMaterial map={wallGradient} transparent depthWrite={false} />
      </mesh>
      {/* baseboard: thin dark-wood strip where wall meets table */}
      <mesh position={[0, -1.32, -4.94]}>
        <boxGeometry args={[30, 0.28, 0.1]} />
        <meshStandardMaterial color={C.tableWoodDark} roughness={0.7} metalness={0} />
      </mesh>
      <mesh position={[0, -1.71, 1]} receiveShadow>
        <boxGeometry args={[20, 0.5, 18]} />
        <meshStandardMaterial attach="material-0" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial attach="material-1" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial
          attach="material-2"
          map={wood}
          roughness={0.75}
          bumpMap={wood}
          bumpScale={0.02}
          metalness={0}
          envMapIntensity={0.4}
        />
        <meshStandardMaterial attach="material-3" color="#54371F" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-4" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial attach="material-5" color="#54371F" roughness={0.8} metalness={0} />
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

      {/* Ceramic saucer: flat disc + raised rim (the candle sits in it). */}
      <mesh position={[0, -1.43, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 0.92, 0.06, 48]} />
        <meshStandardMaterial color={C.saucerWhite} roughness={0.3} metalness={0} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0, -1.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.98, 0.04, 12, 48]} />
        <meshStandardMaterial color={C.saucerWhite} roughness={0.3} metalness={0} envMapIntensity={0.7} />
      </mesh>

      {/* Pillar candle: straight cream cylinder (a real pillar candle IS a
          cylinder — the details are the wax pool, the rim, the drip and the
          wick). Top edge rim torus + glossy melted pool + one drip. */}
      <mesh position={[0, -0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.55, 2.0, 48]} />
        <meshStandardMaterial color={C.waxCream} roughness={0.5} metalness={0} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.53, 0.025, 10, 48]} />
        <meshStandardMaterial color={C.waxCream} roughness={0.45} metalness={0} envMapIntensity={0.5} />
      </mesh>
      {/* melted wax pool: glossy disc on the candle top */}
      <mesh position={[0, 0.585, 0]} castShadow={false}>
        <cylinderGeometry args={[0.48, 0.48, 0.03, 48]} />
        <meshStandardMaterial color={C.waxPool} roughness={0.12} metalness={0} envMapIntensity={1.0} />
      </mesh>
      {/* one wax drip down the front-right side — SMALL (fix loop #2:
          the v1 drip read as a white sticker oval at close-up) */}
      <mesh position={[0.35, 0.2, 0.44]} scale={[1, 2.0, 0.55]} castShadow={false}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={C.waxPool} roughness={0.15} metalness={0} envMapIntensity={0.9} />
      </mesh>
      {/* wick: thin dark cylinder, visibly tilted (the reference wick is
          blackened and bent at the tip), tip inside the flame. Fix loop #2:
          the v1 wick (r 0.032-0.04) read as a chunky brown peg at close-up. */}
      <mesh position={[0.02, 0.66, 0]} rotation={[0, 0, 0.15]} castShadow={false}>
        <cylinderGeometry args={[0.022, 0.028, 0.18, 12]} />
        <meshStandardMaterial color="#1A120C" roughness={0.9} metalness={0} />
      </mesh>

      {/* Flame group: outer teardrop (gradient Basic material — unlit, so
          the colour ramp is exact) + bright inner core + blue base cone +
          dark inner zone + glow sprites. Scales + sways with the
          deterministic flicker. */}
      <group position={[sx, FLAME_Y, 0]} scale={[fs, fy, fs]}>
        <mesh geometry={flameGeo} castShadow={false}>
          <meshBasicMaterial map={flameTex} transparent opacity={0.85} />
        </mesh>
        <mesh geometry={coreGeo} castShadow={false}>
          <meshBasicMaterial color="#FFE066" transparent opacity={0.95} />
        </mesh>
        <mesh geometry={blueGeo} castShadow={false}>
          <meshStandardMaterial
            color={C.flameBlue}
            roughness={1}
            metalness={0}
            emissive={C.flameBlueDeep}
            emissiveIntensity={2.2 + 0.4 * boost + 0.3 * Math.sin(2 * Math.PI * 2.3 * t)}
            transparent
            opacity={0.95}
          />
        </mesh>
        <mesh geometry={darkGeo} castShadow={false}>
          <meshStandardMaterial color="#241A12" roughness={1} metalness={0} />
        </mesh>
        {/* warm halo around the whole flame */}
        <mesh position={[0, 0.5, 0]} rotation={[0, camAngle, 0]} castShadow={false} renderOrder={2}>
          <planeGeometry args={[1.5, 2.0]} />
          <meshBasicMaterial map={glow} color="#FF9E00" transparent opacity={0.28 + 0.04 * Math.sin(2 * Math.PI * 3.7 * t + 1.3)} depthWrite={false} />
        </mesh>
        {/* blue glow at the base, stronger in the blue beat (base 0.18 so
            the blue reads even in frame 0, before the beat boost) */}
        <mesh position={[0, 0.2, 0]} rotation={[0, camAngle, 0]} castShadow={false} renderOrder={2}>
          <planeGeometry args={[0.7, 0.5]} />
          <meshBasicMaterial map={glow} color="#3A86FF" transparent opacity={0.18 + 0.25 * boost} depthWrite={false} />
        </mesh>
      </group>

      {/* Soot dots: glowing embers rising INSIDE the yellow zone. Fix
          loop #2: the v1 dots (r up to 0.12 from the axis, sphere r up to
          0.038) poked OUTSIDE the flame silhouette and read as orange
          bubbles stuck on the flame. Now each dot's radius is a fraction
          of the flame radius at its own height (flameR), its size is
          0.012-0.024, and it uses ADDITIVE blending so it glows through
          the semi-transparent flame instead of sitting on top of it. */}
      {SOOT.map(([theta, frac, speed, phase], i) => {
        const y = 0.95 + ((t * speed + phase) % 0.7);
        const fade = 1 - clamp01((y - 1.5) / 0.15);
        const o = soot * fade;
        if (o <= 0.01) return null;
        const r = flameR(y - FLAME_Y) * frac;
        const x = r * Math.cos(theta + 0.3 * t);
        const z = r * Math.sin(theta + 0.3 * t);
        return (
          <mesh key={i} position={[x, y, z]} castShadow={false}>
            <sphereGeometry args={[0.012 + 0.006 * (i % 3), 8, 8]} />
            <meshBasicMaterial
              color="#FFB800"
              transparent
              opacity={o}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* Oxygen dots: pale-blue, drifting IN toward the blue base during
          the blue beat only (oxOp gates them to 0 outside it). */}
      {OXYGEN.map(([theta, phase], i) => {
        if (oxy <= 0.01) return null;
        const p = ((((t - A.blue_w) * 0.45 + phase) % 1) + 1) % 1;
        const r = 0.85 - 0.65 * p;
        const x = r * Math.cos(theta);
        const z = r * Math.sin(theta);
        const y = 0.82 + 0.06 * Math.sin(2 * Math.PI * p + theta);
        return (
          <mesh key={i} position={[x, y, z]} castShadow={false}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial
              color={C.oxygenBlue}
              roughness={0.6}
              metalness={0}
              emissive="#7FB2FF"
              emissiveIntensity={0.8}
              transparent
              opacity={oxy * (1 - p * 0.3)}
            />
          </mesh>
        );
      })}

      {/* Matchbox prop (NO text — nothing for the Panel spellcheck to
          misread): red box + white top band + dark striking strip. */}
      <group position={[-1.8, -1.33, 1.1]} rotation={[0, 0.45, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.26, 0.62]} />
          <meshStandardMaterial color={C.matchRed} roughness={0.6} metalness={0} />
        </mesh>
        <mesh position={[0, 0.135, 0]}>
          <boxGeometry args={[0.96, 0.02, 0.25]} />
          <meshStandardMaterial color={C.matchStripe} roughness={0.6} metalness={0} />
        </mesh>
        <mesh position={[0, 0, 0.315]}>
          <boxGeometry args={[0.96, 0.12, 0.02]} />
          <meshStandardMaterial color="#3A2E24" roughness={0.9} metalness={0} />
        </mesh>
      </group>

      <CameraRig t={t} A={A} cam={cam} />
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
  // The big number sits at y=200 (P21 lesson): at y=560 it would overlap
  // the flame in the number beat; the top band is free once the hook
  // labels end (payoff_end 3.12 < number_w 14.16).
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.payoff_end, id: "labels-hook" },
    { t0: A.blue_w, t1: A.yellow_w, id: "pill-blue" },
    { t0: A.yellow_w, t1: A.number_end, id: "pill-yellow" },
    { t0: A.number_w, t1: A.number_end, id: "big-number" },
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
      <div style={{ ...tag, left: 150, opacity: op("labels-hook") }}>BIRU DI BAWAH</div>
      <div style={{ ...tag, left: 550, opacity: op("labels-hook") }}>KUNING DI ATAS</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-blue") }}>
        PEMBAKARAN SEMPURNA
      </div>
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
        1.400 °C
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-yellow") }}>
        JELAGA MEMIJAR KUNING
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        BIRU atau KUNING?
      </div>
    </>
  );
};

export const P23: React.FC<P23Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0.5, 10.5] }}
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
