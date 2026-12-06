// Part 25 — FULL 3D: a pressure cooker cooks faster than an ordinary pot
// on the SAME flame, because the sealed lid traps steam and raises the
// boiling point of the liquid inside from 100 C to 121 C.
// 1080x1920, 24fps, 24.00s (576 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - One stove: dark slate countertop + two round burners with BLUE gas
//   flames (same flame under both pots = same heat — the paradox).
// - LEFT: ordinary pot — open stainless cylinder (no lid; its lid leans
//   against the counter beside it), boiling surface inside with animated
//   rising bubbles, gentle steam. Boils at 100 C, never hotter.
// - RIGHT: pressure cooker — RULE 13 FIDELITY: a real stovetop pressure
//   cooker IS a stainless cylinder with a flat-domed lid, a long black
//   locking handle (upper grip on the lid + lower grip on the body) on one
//   side, a small black loop helper handle on the other, a central
//   regulator valve (metal cone + black knob) and two small safety valves
//   on the lid (reference-panci-presto.jpg). The lid starts AJAR (tilted,
//   hovering above the rim, rotated unlocked) and LOCKS during the lock
//   beat (drops, straightens, rotates to aligned); the valve knob then
//   jiggles and a steam jet fires from the valve. Boils at 121 C.
// - Steam: rising glow sprites (looping rise + fade), never a static blob.
// - Boiling liquid: bubble spheres rising + popping at the surface, never a flat disc.
// - Flames: blue cones flickering (scale sine), never static.
//
// RULE 13 FIDELITY: the presto must read as a PRESSURE COOKER (cylinder +
// domed lid + long locking handle + central valve), never as a plain pot
// with a lid. Verified in local stills (full-res + ~360 px, all camera
// angles) before the full render (see package §3).
//
// MATERIAL LESSONS from P19/P21/P23/P24 (do not regress):
// - metalness <= 0.7, roughness ~0.25-0.35, bright base colour, ambient
//   >= 0.5, key >= 1.6, env map via setupEnv — metalness 1.0 with no env
//   map renders BLACK.
// - Sprites (THREE.Sprite) always face the camera — used for steam/glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, FPS, H, W, guard, type CamOverride, type P25Props, type Timeline } from "./timeline";
import { glowTexture, plasterTexture, setupEnv, tileTexture, woodTexture } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; countertop top y=0, wall at z=-1.2) ----
const ORD = { x: -1.85, z: 1.3 }; // ordinary pot centre
const PRE = { x: 1.85, z: 0.5 }; // pressure cooker centre
const ORD_R = 1.2; // ordinary pot body radius
const PRE_R = 1.3; // presto body radius
const ORD_TOP = 2.05; // ordinary pot rim height
const PRE_TOP = 2.65; // presto rim height — FIX loop #3: 2.15 made the body
// 0.77x as tall as wide; the reference body is ~square (h ~ 0.96x diameter:
// 2.5/2.6). Body cylinder below is 2.5 tall, centred at y=1.4.
const LID_Y = 2.74; // presto lid centre height when locked
const VALVE_TOP = 3.45; // presto valve knob top when locked
// Presto long handle points front-right (50 deg toward the camera) so it
// reads in the 3/4 view like the reference photo without eating the
// horizontal frame budget.
const HANDLE_ANGLE = (50 * Math.PI) / 180;

// ---- Steam column (looping sprites: rise + grow + fade) ----
const Steam: React.FC<{
  x: number; y: number; z: number;
  height: number; count: number; size: number; opacity: number;
  speed: number; spread: number; t: number; active: number;
  color: string; tex: THREE.Texture;
}> = ({ x, y, z, height, count, size, opacity, speed, spread, t, active, color, tex }) => {
  if (active <= 0.01) return null;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const phase = (i / count + t * speed) % 1;
        const sy = y + phase * height;
        const sx = x + Math.sin((t * 1.3 + i * 2.4) * 2) * spread * phase;
        const sz = z + Math.cos((t * 1.1 + i * 1.9) * 2) * spread * phase * 0.6;
        const s = size * (0.55 + phase * 1.1);
        const op = opacity * active * Math.sin(Math.PI * phase);
        return (
          <sprite key={i} position={[sx, sy, sz]} scale={[s, s, 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={op} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

// ---- Boiling bubbles (spheres rising inside the ordinary pot) ----
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const bubbles = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        r: 0.05 + (((i * 37) % 10) / 10) * 0.07,
        // pseudo-random but deterministic anchor in the liquid disc
        ax: Math.sin(i * 2.7) * 0.8,
        az: Math.cos(i * 1.9) * 0.8,
        ph: (i * 0.37) % 1,
        sp: 0.35 + (((i * 13) % 10) / 10) * 0.3,
      })),
    [],
  );
  return (
    <>
      {bubbles.map((b, i) => {
        const phase = (b.ph + t * b.sp) % 1;
        const y = 1.35 + phase * 0.63; // liquid body 1.35..1.98 (pokes
        // just above the surface at the end so the boil reads)
        const pop = 1 - sstep((phase - 0.92) / 0.08); // pop at the surface
        return (
          <mesh key={i} position={[ORD.x + b.ax, y, ORD.z + b.az]} scale={pop}>
            <sphereGeometry args={[b.r, 10, 10]} />
            <meshStandardMaterial color={C.boilBlue} transparent opacity={0.75} roughness={0.15} metalness={0} emissive={C.boilBlue} emissiveIntensity={0.25} />
          </mesh>
        );
      })}
    </>
  );
};

// ---- Gas burner flames (blue cones flickering) ----
const FlameRing: React.FC<{ x: number; z: number; t: number }> = ({ x, z, t }) => {
  const cones = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        // FIX loop #1 (f000): the flame circle at r=0.72 sat INSIDE the pot
        // radius, so the pot body occluded every flame from the front
        // camera — the "same flame" paradox was invisible. Gas flames on a
        // real stove lick up AROUND the pot base, so the circle sits just
        // OUTSIDE the pot radius (r=1.32) where the cones peek out on both
        // sides of each pot.
        return { x: Math.cos(a) * 1.32, z: Math.sin(a) * 1.32, ph: i * 1.7 };
      }),
    [],
  );
  return (
    <group>
      {/* burner disc */}
      <mesh position={[x, 0.03, z]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.1, 0.06, 32]} />
        <meshStandardMaterial color="#17161A" roughness={0.5} metalness={0.6} envMapIntensity={0.5} />
      </mesh>
      {cones.map((c, i) => {
        const flick = 0.75 + 0.35 * Math.sin(t * 9 + c.ph) * Math.sin(t * 5.3 + c.ph * 2);
        return (
          <mesh key={i} position={[x + c.x, 0.05 + 0.2 * flick, z + c.z]} scale={[1, flick, 1]}>
            <coneGeometry args={[0.09, 0.5, 10]} />
            <meshBasicMaterial color={i % 2 ? C.flameBlue : C.flameBlueDeep} transparent opacity={0.9} />
          </mesh>
        );
      })}
      {/* inner blue core */}
      <mesh position={[x, 0.12, z]}>
        <coneGeometry args={[0.42, 0.22, 16]} />
        <meshBasicMaterial color={C.flameBlueLight} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

// ---- Ordinary pot (open, no lid) ----
const OrdinaryPot: React.FC<{ steel: React.ReactNode; steelDark: React.ReactNode; t: number; glow: THREE.Texture }> = ({ steel, steelDark, t, glow }) => (
  <group>
    {/* body */}
    <mesh position={[ORD.x, 1.1, ORD.z]} castShadow receiveShadow>
      <cylinderGeometry args={[ORD_R, ORD_R * 0.97, 1.9, 48]} />
      {steel}
    </mesh>
    {/* rim band (FIX loop #1: a torus lies in the XY plane by default —
        without rotation={[PI/2,0,0]} it stands up as a giant arch) */}
    <mesh position={[ORD.x, ORD_TOP, ORD.z]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
      <torusGeometry args={[ORD_R, 0.05, 12, 48]} />
      <meshStandardMaterial color={C.steelRim} roughness={0.25} metalness={0.7} envMapIntensity={1.0} />
    </mesh>
    {/* base rim */}
    <mesh position={[ORD.x, 0.18, ORD.z]} castShadow={false}>
      <cylinderGeometry args={[ORD_R * 0.99, ORD_R * 0.99, 0.1, 48]} />
      {steelDark}
    </mesh>
    {/* two small side handles */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[ORD.x + s * (ORD_R + 0.22), 1.65, ORD.z]} castShadow>
        <boxGeometry args={[0.45, 0.14, 0.3]} />
        <meshStandardMaterial color={C.handleBlack} roughness={0.6} metalness={0.1} />
      </mesh>
    ))}
    {/* boiling liquid surface (shimmer: slow scale pulse) — FIX loop #2:
        opacity 0.85 hid the rising bubbles under an opaque disc; 0.6 lets
        the bubbles read through the surface while it still reads as liquid */}
    <mesh position={[ORD.x, 1.9, ORD.z]} scale={1 + 0.015 * Math.sin(t * 3.1)} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.08, 48]} />
      <meshStandardMaterial color={C.boilBlue} transparent opacity={0.6} roughness={0.1} metalness={0} emissive={C.boilBlue} emissiveIntensity={0.35} />
    </mesh>
    <Bubbles t={t} />
    {/* gentle steam over the open pot */}
    <Steam x={ORD.x} y={2.0} z={ORD.z} height={2.1} count={5} size={0.9} opacity={0.32} speed={0.16} spread={0.35} t={t} active={1} color={C.steamWhite} tex={glow} />
  </group>
);

// ---- Pressure cooker: body (fixed) + lid group (locks during the beat) ----
const Presto: React.FC<{
  t: number; A: Record<string, number>; steel: React.ReactNode; steelDark: React.ReactNode; glow: THREE.Texture;
}> = ({ t, A, steel, steelDark, glow }) => {
  // Lid lock: k 0 (ajar: tilted +0.22, hovering +0.38, yawed 0.45) -> 1 (locked).
  // FIX loop #1 (f000): hover 0.55 + tilt 0.28 made the lid read as a
  // separate floating bowl; 0.38/0.22 still reads clearly ajar.
  const k = sstep((t - A.lock_w) / (A.lock_end - A.lock_w));
  const lidY = LID_Y + (1 - k) * 0.38;
  const lidYaw = (1 - k) * 0.45;
  const lidTilt = (1 - k) * 0.22;
  // Valve knob jiggles once locked (6 Hz wobble).
  const lockK2 = sstep((t - A.lock_end) / 0.4);
  const jig = 0.07 * Math.sin(t * 36) * lockK2;
  const jigY = 0.025 * Math.abs(Math.sin(t * 36)) * lockK2;
  // Steam jet fires from the valve once locked; a thin wisp escapes from
  // the ajar lid rim before the lock (visible 0..lock_end, fading as k->1).
  const jetK = sstep((t - A.lock_end) / 0.5);
  const wispK = 1 - k;
  // Heat shimmer over the presto during the hotter beat.
  const shimK = win(t, A.hotter_w, A.hotter_end) * (0.5 + 0.5 * Math.sin(t * 4));
  const hx = PRE.x + Math.cos(HANDLE_ANGLE) * 0.75;
  const hz = PRE.z + Math.sin(HANDLE_ANGLE) * 0.75;
  return (
    <group>
      {/* body — FIX loop #3: 2.0 tall, centred 1.15 (spans 0.15..2.15) */}
      <mesh position={[PRE.x, 1.4, PRE.z]} castShadow receiveShadow>
        <cylinderGeometry args={[PRE_R, PRE_R * 0.97, 2.5, 48]} />
        {steel}
      </mesh>
      {/* rim band (FIX loop #1: torus needs rotation=[PI/2,0,0] to lie flat) */}
      <mesh position={[PRE.x, PRE_TOP, PRE.z]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
        <torusGeometry args={[PRE_R, 0.05, 12, 48]} />
        <meshStandardMaterial color={C.steelRim} roughness={0.25} metalness={0.7} envMapIntensity={1.0} />
      </mesh>
      {/* base rim */}
      <mesh position={[PRE.x, 0.18, PRE.z]} castShadow={false}>
        <cylinderGeometry args={[PRE_R * 0.99, PRE_R * 0.99, 0.1, 48]} />
        {steelDark}
      </mesh>
      {/* lower grip of the long locking handle (fixed on the body) — FIX
          loop #3: at y=1.95 it sat a full unit below the lid grip and read
          as a separate box; it belongs just under the lid/body junction
          (PRE_TOP-0.12) so the two grips read as one locking handle. */}
      <mesh position={[hx, PRE_TOP - 0.12, hz]} rotation={[0, -HANDLE_ANGLE, 0]} castShadow>
        <boxGeometry args={[1.15, 0.16, 0.42]} />
        <meshStandardMaterial color={C.handleBlack} roughness={0.6} metalness={0.1} />
      </mesh>
      {/* small helper handle (left side, fixed on the body) — FIX loop #3:
          raised to PRE_TOP-0.25 (reference: loop sits near the rim). */}
      <mesh position={[PRE.x - PRE_R - 0.22, PRE_TOP - 0.25, PRE.z]} castShadow>
        <boxGeometry args={[0.45, 0.14, 0.3]} />
        <meshStandardMaterial color={C.handleBlack} roughness={0.6} metalness={0.1} />
      </mesh>

      {/* LID GROUP (moves during the lock beat) */}
      <group position={[PRE.x, lidY, PRE.z]} rotation={[0, lidYaw, lidTilt]}>
        {/* domed lid: flat disc + shallow dome cap */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[PRE_R + 0.05, PRE_R + 0.05, 0.12, 48]} />
          {steel}
        </mesh>
        <mesh position={[0, 0.12, 0]} scale={[1, 0.16, 1]} castShadow={false}>
          <sphereGeometry args={[PRE_R + 0.02, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          {steel}
        </mesh>
        {/* lid rim band */}
        <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
          <torusGeometry args={[PRE_R + 0.05, 0.04, 10, 48]} />
          <meshStandardMaterial color={C.steelRim} roughness={0.25} metalness={0.7} envMapIntensity={1.0} />
        </mesh>
        {/* upper grip of the long locking handle (on the lid, aligns with
            the lower grip when locked) */}
        <mesh position={[Math.cos(HANDLE_ANGLE) * 0.75, 0.22, Math.sin(HANDLE_ANGLE) * 0.75]} rotation={[0, -HANDLE_ANGLE, 0]} castShadow>
          <boxGeometry args={[1.15, 0.16, 0.42]} />
          <meshStandardMaterial color={C.handleBlack} roughness={0.6} metalness={0.1} />
        </mesh>
        {/* central regulator valve: metal cone chimney + black knob */}
        <group position={[0, 0.3, 0]} rotation={[0, 0, jig]}>
          <mesh position={[0, 0.12, 0]} castShadow={false}>
            <cylinderGeometry args={[0.09, 0.16, 0.3, 16]} />
            <meshStandardMaterial color={C.steelRim} roughness={0.3} metalness={0.7} envMapIntensity={1.0} />
          </mesh>
          <mesh position={[0, 0.32 + jigY, 0]} castShadow={false}>
            <sphereGeometry args={[0.13, 16, 16]} />
            <meshStandardMaterial color={C.valveBlack} roughness={0.45} metalness={0.2} />
          </mesh>
        </group>
        {/* two small safety valves on the lid, left of centre */}
        <mesh position={[-0.55, 0.2, 0.35]} castShadow={false}>
          <cylinderGeometry args={[0.09, 0.09, 0.16, 12]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.35} metalness={0.7} envMapIntensity={0.8} />
        </mesh>
        <mesh position={[-0.35, 0.2, -0.45]} castShadow={false}>
          <cylinderGeometry args={[0.07, 0.07, 0.14, 12]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.35} metalness={0.7} envMapIntensity={0.8} />
        </mesh>
      </group>

      {/* steam jet from the valve (locked) + wisp from the ajar rim */}
      <Steam x={PRE.x} y={VALVE_TOP} z={PRE.z} height={2.6} count={7} size={0.85} opacity={0.55} speed={0.55} spread={0.22} t={t} active={jetK} color={C.steamWhite} tex={glow} />
      <Steam x={PRE.x - 0.9} y={PRE_TOP + 0.1} z={PRE.z + 0.5} height={1.4} count={3} size={0.7} opacity={0.25} speed={0.2} spread={0.3} t={t} active={wispK} color={C.steamWhite} tex={glow} />
      {/* heat shimmer over the presto during the hotter beat */}
      {shimK > 0.01 && (
        <sprite position={[PRE.x, 3.4, PRE.z]} scale={[3.2, 2.2, 1]}>
          <spriteMaterial map={glow} color="#FFB020" transparent opacity={0.18 * shimK} depthWrite={false} />
        </sprite>
      )}
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors (every anchor is load-bearing):
// hold the wide two-pot shot through the hook (same flames, paradox
// tags), push in on the presto for the lock beat, close on the valve for
// the number beat, pull back for the example beat, and land EXACTLY on
// the opening pose at 24.0 s (micro-loop: frame 0 == last frame in camera
// pose + composition; the lid state differs by design — the lock IS the
// story — see package §7.7).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.lock_w, A.lock_end, A.number_w, A.number_end, A.hotter_w, A.hotter_end, A.example_w, A.example_end, A.trans_w, A.trans_end, A.cta_w, 24.0];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.1, -0.1, -0.08, -0.05, 0.1, 0.16, 0.1, 0.05, 0, 0, -0.05, -0.08, -0.1, -0.1, -0.1, -0.1]);
  const dist = cam
    ? (cam.dist ?? 20.0)
    : interpolate(t, K, [20.0, 20.0, 19.5, 19.0, 17.0, 16.5, 17.0, 17.0, 17.5, 18.0, 19.0, 19.5, 20.0, 20.0, 20.0, 20.0]);
  const y = cam
    ? (cam.y ?? 2.6)
    : interpolate(t, K, [2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.9, 2.9, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6]);
  const lookY = cam
    ? (cam.lookY ?? 1.6)
    : interpolate(t, K, [1.6, 1.6, 1.6, 1.6, 1.8, 2.0, 2.2, 2.2, 1.8, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [-0.2, -0.2, 0, 0.3, 1.2, 1.85, 1.2, 0.8, 0.3, 0, -0.2, -0.2, -0.2, -0.2, -0.2, -0.2]);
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
  const tile = tileTexture();
  const glow = glowTexture();

  // Shared materials.
  const steelMat = (
    <meshStandardMaterial color={C.steel} roughness={0.28} metalness={0.7} envMapIntensity={1.1} />
  );
  const steelDarkMat = (
    <meshStandardMaterial color={C.steelDark} roughness={0.35} metalness={0.7} envMapIntensity={0.9} />
  );

  return (
    <>
      <fog attach="fog" args={["#6B3325", 20, 36]} />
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
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.4} color="#FFE8C0" />
      {/* soft warm point in front of the stove: steel sheen + face light */}
      <pointLight position={[0, 3, 7]} intensity={3} color="#FFE8C0" distance={14} decay={2} />

      {/* Kitchen context (Bos rule 5 Dec 10:38 — educational content must
          NEVER sit on a plain black/dark void). Terracotta plaster wall +
          cream tile backsplash band + dark slate counter block. */}
      <mesh position={[0, 1.5, -1.35]} receiveShadow>
        <boxGeometry args={[30, 10, 0.3]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* tile backsplash band behind the stove */}
      <mesh position={[0, 1.0, -1.18]} receiveShadow>
        <boxGeometry args={[14, 1.4, 0.06]} />
        <meshStandardMaterial map={tile} roughness={0.4} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* counter block (front face = cabinet) */}
      <mesh position={[0, -1.75, 1.4]} receiveShadow>
        <boxGeometry args={[14, 3.5, 5.2]} />
        <meshStandardMaterial color={C.counterSlate} roughness={0.6} metalness={0} envMapIntensity={0.3} />
      </mesh>
      {/* wood counter top slab */}
      <mesh position={[0, 0.02, 1.4]} receiveShadow>
        <boxGeometry args={[14, 0.12, 5.2]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <ContactShadows
        position={[0, 0.09, 0.9]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* Burners + flames (SAME flame under both pots — the paradox) */}
      <FlameRing x={ORD.x} z={ORD.z} t={t} />
      <FlameRing x={PRE.x} z={PRE.z} t={t} />
      {/* flame halo glow under each pot */}
      <sprite position={[ORD.x, 0.35, ORD.z]} scale={[2.6, 1.4, 1]}>
        <spriteMaterial map={glow} color={C.flameBlue} transparent opacity={0.22} depthWrite={false} />
      </sprite>
      <sprite position={[PRE.x, 0.35, PRE.z]} scale={[2.6, 1.4, 1]}>
        <spriteMaterial map={glow} color={C.flameBlue} transparent opacity={0.22} depthWrite={false} />
      </sprite>

      {/* Ordinary pot's lid, set aside flat on the counter front-left.
          FIX loop #1 (f000): leaning at x=-4.35 it sat off-frame; flat on
          the counter at x=-3.3 it reads clearly as the removed lid. */}
      <group position={[-3.3, 0.12, 2.2]} rotation={[0, 0.4, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[1.25, 1.25, 0.09, 48]} />
          {steelMat}
        </mesh>
        <mesh position={[0, 0.08, 0]} castShadow={false}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color={C.handleBlack} roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      <OrdinaryPot steel={steelMat} steelDark={steelDarkMat} t={t} glow={glow} />
      <Presto t={t} A={A} steel={steelMat} steelDark={steelDarkMat} glow={glow} />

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
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.payoff_end, id: "labels-hook" },
    { t0: A.lock_w, t1: A.lock_end, id: "pill-lock" },
    { t0: A.number_w, t1: A.number_end, id: "big-number" },
    { t0: A.number_w, t1: A.number_end, id: "pill-number" },
    { t0: A.hotter_w, t1: A.hotter_end, id: "pill-hotter" },
    { t0: A.example_w, t1: A.example_end, id: "big-example" },
    { t0: A.example_w, t1: A.example_end, id: "pill-example" },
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
    fontSize: 36,
    color: "#FFFFFF",
    textShadow: "0 2px 10px rgba(0,0,0,0.8), 0 0 2px #000",
    whiteSpace: "nowrap",
  };
  return (
    <>
      <div style={{ ...tag, left: 150, opacity: op("labels-hook") }}>PRESTO LEBIH CEPAT</div>
      <div style={{ ...tag, left: 620, opacity: op("labels-hook") }}>API SAMA</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-lock") }}>
        TUTUP MENGUNCI UAP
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
        100° → 121°
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-number") }}>
        TEKANAN NAIK, DIDIH NAIK
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-hotter") }}>
        21° LEBIH PANAS
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 64, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-example"),
          whiteSpace: "nowrap",
        }}
      >
        3 JAM → 45 MENIT
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-example") }}>
        TIGA KALI LEBIH CEPAT
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        PRESTO atau BIASA?
      </div>
    </>
  );
};

export const P25: React.FC<P25Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 2.6, 20.0] }}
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
