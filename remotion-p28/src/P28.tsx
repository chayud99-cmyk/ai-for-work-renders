// Part 28 — FULL 3D: a still top falls at once, a spinning top stays
// upright (angular momentum), then friction drains the spin, it wobbles,
// topples and rolls to rest beside the still top.
// 1080x1920, 24fps, 24.25s (582 frames, LOCKED take 2). All motion driven
// by useCurrentFrame + words.json anchors (timeline.json). Camera via
// declarative CameraRig (no useFrame), per @remotion/three. Config keeps
// swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A room: warm-mustard plaster wall (#D2A24A) + cream skirting + wood
//   tabletop the tops stand on.
// - WOODEN TOP (hero, x2): classic trompo form from reference-top.jpg
//   (Wikimedia Commons, "Snap_Top_and_Trompo.jpg"): pear-shaped wooden
//   body — widest above the middle, tapering down to a conical bottom
//   with a small METAL tip — with a button-shaped stem on top, painted
//   stripes — NOT a generic cone, NOT a dreidel, NOT a cylinder.
//   Built as a LatheGeometry profile + striped canvas texture (horizontal
//   painted bands + ONE vertical stripe so the spin reads) + metal tip
//   sphere + button stem.
// - ANGULAR-MOMENTUM ARROW: a glowing teal arc + arrowhead ring around
//   the spin axis during the mechanism beat (subtle, pulses, fades after).
// - STOPWATCH: a round timer face (HTML overlay, tick marks + shadow)
//   that counts up 0:00:00 -> 7:01:14 during the record beat — the number
//   event (Rule 16).
//
// RULE 13 FIDELITY: each top must read as a WOODEN SPINNING TOP (pear
// body + metal tip + button stem + painted stripes). Verified in local
// stills (full-res + ~360 px, all camera angles incl. broadside) before
// the full render (see package §D).
//
// RULE 14 (living elements): the still top MUST visibly tip over (hook);
// the spinning top MUST visibly spin (stripe sweep + blur disc) AND
// precess (axis circling in a cone) AND wobble (nutation growing as spin
// decays) AND topple + roll; the arrow ring MUST visibly appear/pulse;
// the stopwatch MUST visibly count up; the table/wall MUST have
// texture/depth (wood grain, plaster, skirting) — no flat static planes.
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27/P29 (do not regress):
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (the metal tip needs the env map; metalness 1, roughness 0.25).
// - Sprites (THREE.Sprite) always face the camera — used for the tip glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P28Props, type Timeline } from "./timeline";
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

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26/P27/P29 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; table top y=0, wall at z=-2.5) ----
const STILL_X = -1.7;
const SPIN_X = 1.7;
const TOP_Z = 0.3;
const TOP_R = 0.62; // widest body radius (rest height when lying)

// ---- Spinning-top dynamics (pure functions of t, no state) ----
// Spin rate decays exponentially (friction + air drag drain the spin):
// w(t) = 26*exp(-t/9) + 2 rad/s while upright; frozen once it topples.
// Spin angle = analytic integral: 234*(1-exp(-t/9)) + 2t.
const TOPPLE_T = 16.3; // topple starts ("jatuh." 16.24-16.58)
const TOPPLE_END = 17.5;
const spinRate = (t: number): number => 26 * Math.exp(-t / 9) + 2;
const spinAngle = (t: number): number => {
  const te = Math.min(t, TOPPLE_END);
  return 234 * (1 - Math.exp(-te / 9)) + 2 * te;
};
// Precession rate speeds up as the spin decays: Omega(t) = 0.4 + 1.8*sstep.
// Precession angle = analytic integral of Omega.
const precAngle = (t: number): number => {
  const u = clamp01((t - 9.62) / 7);
  return 0.4 * t + 1.8 * 7 * (u * u * u - (u * u * u * u) / 2);
};
// Axis tilt grows with the wobble (nutation nod on top).
const tiltAngle = (t: number): number => {
  const grow = sstep((t - 9.62) / 7);
  return 0.03 + 0.38 * grow + 0.03 * Math.sin(t * 7) * sstep((t - 10) / 6);
};

// ---- Top geometry (from reference-top.jpg) ----
// Lathe profile (radius, y): pear body, widest above the middle, tapering
// to a conical bottom; the metal tip + button stem are separate meshes.
const TOP_PROFILE: [number, number][] = [
  [0.001, 0.1], [0.1, 0.12], [0.22, 0.22], [0.38, 0.42], [0.52, 0.68],
  [0.6, 0.92], [0.62, 1.05], [0.58, 1.22], [0.48, 1.38], [0.34, 1.5],
  [0.2, 1.58], [0.13, 1.62], [0.12, 1.66],
];

function buildTopGeometry(): THREE.BufferGeometry {
  const pts = TOP_PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 48);
}

// Striped canvas texture: horizontal painted bands (the classic top
// paint) + ONE vertical stripe (the spin cue — horizontal rings alone
// are rotation-invariant, so without the vertical stripe the spin would
// be invisible). v runs along the profile (bottom -> top).
function stripeTexture(base: string, band: string, vert: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  // horizontal painted bands (canvas y maps to v, flipped — bands are
  // symmetric so the flip does not matter)
  const bands = [0.12, 0.3, 0.48, 0.66, 0.84];
  for (const v of bands) {
    ctx.fillStyle = band;
    ctx.fillRect(0, v * 512 - 18, 512, 36);
  }
  // one bold vertical stripe (the spin cue) + a small dot opposite it
  ctx.fillStyle = vert;
  ctx.fillRect(0.46 * 512, 0.06 * 512, 0.08 * 512, 0.88 * 512);
  ctx.beginPath();
  ctx.arc(0.96 * 512, 0.5 * 512, 14, 0, Math.PI * 2);
  ctx.fill();
  // subtle wood-grain streaks so the body reads as wood, not plastic
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = i % 2 ? "#7A4A1A" : "#FFFFFF";
    ctx.lineWidth = 1 + (i % 3);
    const y = (i * 37) % 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + ((i * 13) % 24) - 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

type TopSpec = { base: string; band: string; vert: string };

const WoodenTop: React.FC<{
  spec: TopSpec;
  spin: number; // inner rotation.y (spin + roll)
  tiltX: number;
  tiltZ: number;
  quat?: THREE.Quaternion; // when set, replaces the tiltX/tiltZ Euler
  pos: [number, number, number];
  blurOp: number; // spin-blur disc opacity
}> = ({ spec, spin, tiltX, tiltZ, quat, pos, blurOp }) => {
  const geo = useMemo(() => buildTopGeometry(), []);
  const tex = useMemo(() => stripeTexture(spec.base, spec.band, spec.vert), [spec]);
  return (
    <group position={pos} rotation={quat ? undefined : [tiltX, 0, tiltZ]} quaternion={quat}>
      <group rotation={[0, spin, 0]}>
        {/* pear body, painted stripes */}
        <mesh geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial map={tex} roughness={0.45} metalness={0} />
        </mesh>
        {/* button stem: narrow neck + button disc + tiny dome */}
        <mesh position={[0, 1.82, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.11, 0.34, 20]} />
          <meshStandardMaterial color={spec.base} roughness={0.45} metalness={0} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.15, 0.1, 20]} />
          <meshStandardMaterial color={spec.band} roughness={0.45} metalness={0} />
        </mesh>
        <mesh position={[0, 2.08, 0]} scale={[1, 0.55, 1]} castShadow>
          <sphereGeometry args={[0.1, 16, 12]} />
          <meshStandardMaterial color={spec.base} roughness={0.45} metalness={0} />
        </mesh>
        {/* spin-blur disc at the widest ring (reads as motion blur) */}
        {blurOp > 0.01 && (
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.68, 0.68, 0.07, 32]} />
            <meshBasicMaterial color={C.stripeCream} transparent opacity={blurOp} depthWrite={false} />
          </mesh>
        )}
      </group>
      {/* metal tip: small steel ball at the bottom (needs the env map) */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <sphereGeometry args={[0.09, 20, 16]} />
        <meshStandardMaterial color={C.metalTip} roughness={0.25} metalness={1} />
      </mesh>
    </group>
  );
};

// ---- Still top topple (hook beat): tips over 0.9 -> 1.75 s, accelerating
// (ease-in), pivots at the tip, lifts onto its side once the belly passes
// ~52 deg, slides a little toward the centre, then lies still. It topples
// TOWARD the centre (+x) so the lying body stays fully in frame (loop #2:
// toppling away from the centre put the body off-frame at f42/f552).
const stillPose = (t: number): { rotZ: number; x: number; y: number } => {
  const th = (Math.PI / 2) * 1.03 * easeInQuad((t - 0.9) / 0.85);
  const lift = TOP_R * sstep((th - 0.9) / 0.67);
  return { rotZ: -th, x: STILL_X + 0.35 * Math.sin(th), y: lift };
};

// ---- Spinning top pose: upright + precessing + wobbling, then topples
// DIAGONALLY toward (-x, -z) (16.3-17.5) and rolls left-forward to rest
// beside the still top (17.5-18.9). The diagonal topple (loop #2) keeps
// the lying body readable from the front camera: a straight-away topple
// (-z) showed the tip end-on, a "target disc", not a fallen top.
// The topple is a quaternion (axis-angle about (-1,0,1)/sqrt(2)); the
// precession tilt is a second quaternion composed under it.
const TOPPLE_AXIS = new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2);
const spinPose = (t: number): { quat: THREE.Quaternion; x: number; y: number; z: number; roll: number } => {
  const p = sstep((t - TOPPLE_T) / (TOPPLE_END - TOPPLE_T));
  const tilt = tiltAngle(t);
  const phi = precAngle(t);
  const th = 1.66 * easeInQuad((t - TOPPLE_T) / (TOPPLE_END - TOPPLE_T)); // topple angle
  const qPrec = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(tilt * Math.sin(phi) * (1 - p), 0, tilt * Math.cos(phi) * (1 - p)),
  );
  const qTop = new THREE.Quaternion().setFromAxisAngle(TOPPLE_AXIS, th);
  const quat = qTop.multiply(qPrec);
  const lift = TOP_R * sstep((th - 0.9) / 0.67);
  const rollP = sstep((t - TOPPLE_END) / 1.4);
  return {
    quat,
    x: SPIN_X - 1.06 * rollP,
    y: lift,
    z: TOP_Z + 1.06 * rollP,
    roll: 2.4 * rollP,
  };
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-top shot through
// the hook (the paradox, both tops), favour the spinning top as it holds
// upright, pull in for the mechanism close-up, follow the wobble, pull
// back for the record beat + transition + CTA, and land on the opening
// pose at 24.25 s (micro-loop).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.mech_w, A.mech_end, A.friction_w, A.friction_end, A.wobble_w, A.wobble_end, A.record_w, A.record_end, A.trans_w, A.trans_end, A.cta_w, DURATION_S];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.03, -0.03, -0.02, -0.02, -0.01, -0.01, -0.02, -0.02, -0.02, -0.02, -0.03, -0.03, -0.04, -0.04, -0.05, -0.05]);
  const dist = cam
    ? (cam.dist ?? 12.5)
    : interpolate(t, K, [12.5, 12.5, 11.8, 11, 11, 11.5, 11.5, 12, 12, 12, 12.5, 12.5, 13, 13, 13.5, 13.5]);
  const y = cam
    ? (cam.y ?? 3.0)
    : interpolate(t, K, [3.0, 3.0, 3.0, 2.9, 2.9, 2.9, 3.0, 3.0, 3.0, 3.0, 3.0, 3.0, 3.1, 3.1, 3.2, 3.2]);
  const lookY = cam
    ? (cam.lookY ?? 1.0)
    : interpolate(t, K, [1.0, 1.0, 1.0, 1.0, 1.1, 1.1, 1.0, 1.0, 1.0, 0.95, 0.95, 0.95, 1.0, 1.0, 1.0, 1.0]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0, 0, 0.5, 0.9, 0.9, 1.0, 1.0, 0.85, 0.85, 0.75, 0.5, 0.5, -0.2, -0.35, -0.5, -0.5]);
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
  const still = stillPose(t);
  const spin = spinPose(t);
  const spinOp = win(t, A.mech_w, A.mech_end);
  const tipGlowOp = win(t, A.friction_w, A.friction_end);
  const blurOp = 0.12 * clamp01(spinRate(t) / 26) * (1 - sstep((t - TOPPLE_T) / 1.2));
  const tilt = tiltAngle(t);
  const phi = precAngle(t);
  const pTopple = sstep((t - TOPPLE_T) / (TOPPLE_END - TOPPLE_T));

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

      {/* Room: warm-mustard plaster wall + skirting + wood tabletop */}
      <mesh position={[0, 5, -2.5]} receiveShadow>
        <boxGeometry args={[30, 12, 0.3]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* skirting board where wall meets table */}
      <mesh position={[0, 0.18, -2.32]} receiveShadow>
        <boxGeometry args={[30, 0.36, 0.08]} />
        <meshStandardMaterial color={C.skirting} roughness={0.6} metalness={0} />
      </mesh>
      {/* wood tabletop (fills the lower frame; tops stand on it) */}
      <mesh position={[0, -0.06, 4.75]} receiveShadow>
        <boxGeometry args={[16, 0.12, 14.5]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <ContactShadows
        position={[0, 0.02, 0.5]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* LEFT top (STILL): cream + green stripes, tips over in the hook */}
      <WoodenTop
        spec={{ base: C.woodCream, band: C.stripeGreen, vert: C.stripeRed }}
        spin={0}
        tiltX={0}
        tiltZ={still.rotZ}
        pos={[still.x, still.y, TOP_Z]}
        blurOp={0}
      />

      {/* RIGHT top (SPINNING): orange trompo + cream/red stripes */}
      <WoodenTop
        spec={{ base: C.woodOrange, band: C.stripeCream, vert: C.stripeRed }}
        spin={spinAngle(t) + Math.PI + spin.roll}
        tiltX={0}
        tiltZ={0}
        quat={spin.quat}
        pos={[spin.x, spin.y, spin.z]}
        blurOp={blurOp}
      />

      {/* Angular-momentum arrow ring (mechanism beat): glowing teal arc +
          arrowhead circling the spin axis, tilted with the precession cone,
          pulsing. Fades after the beat. */}
      {spinOp > 0.01 && (
        <group
          position={[SPIN_X, 1.45, TOP_Z]}
          rotation={[tilt * Math.sin(phi) * (1 - pTopple), 0, tilt * Math.cos(phi) * (1 - pTopple)]}
        >
          <group rotation={[0, t * 1.6, 0]}>
            <group rotation={[Math.PI / 2, 0, 0]}>
              <mesh>
                <torusGeometry args={[1.35, 0.1, 12, 48, Math.PI * 1.5]} />
                <meshBasicMaterial
                  color={C.arrowTeal}
                  transparent
                  opacity={spinOp * (0.8 + 0.2 * Math.sin(t * 5))}
                />
              </mesh>
              {/* arrowhead at the arc end (angle 1.5PI -> local (0,-R)) */}
              <mesh position={[0, -1.35, 0]} rotation={[0, 0, Math.PI * 1.5]}>
                <coneGeometry args={[0.22, 0.5, 12]} />
                <meshBasicMaterial
                  color={C.arrowTeal}
                  transparent
                  opacity={spinOp * (0.8 + 0.2 * Math.sin(t * 5))}
                />
              </mesh>
            </group>
          </group>
        </group>
      )}

      {/* Tip-contact glow (friction beat): the tip contact glows subtly
          while friction drains the spin. */}
      {tipGlowOp > 0.01 && (
        <sprite position={[spin.x, 0.12, TOP_Z]} scale={[1.8, 1.8, 1]}>
          <spriteMaterial
            map={glow}
            color={C.tipGlow}
            transparent
            opacity={tipGlowOp * (0.55 + 0.25 * Math.sin(t * 6))}
            depthWrite={false}
          />
        </sprite>
      )}

      <CameraRig t={t} A={A} cam={cam} />
    </>
  );
};

// Stopwatch face (record beat): round timer counting 0:00:00 -> 7:01:14.
// Digits are computed from t every frame, so the count visibly runs.
const Stopwatch: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const op = win(t, A.record_w, A.record_end);
  if (op <= 0.01) return null;
  const total = 7 * 3600 + 60 + 14; // 25274 s
  // The count FINISHES at record_w+3.10 (t=20.30), before the 0.15 s
  // fade-out starts (20.53) — the old window (record_end) landed 7:01:14
  // exactly as the opacity hit 0, so the number never visibly landed.
  const prog = sstep((t - A.record_w) / 3.1);
  const s = total * prog;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const label = `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <div style={{ position: "absolute", left: "50%", top: 470, transform: "translateX(-50%)", opacity: op }}>
      <div
        style={{
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 40, color: "#FFFFFF",
          textShadow: "0 2px 10px rgba(0,0,0,0.8)",
          textAlign: "center", marginBottom: 12, letterSpacing: 4,
        }}
      >
        REKOR
      </div>
      <div
        style={{
          position: "relative", width: 300, height: 300, borderRadius: "50%",
          background: "radial-gradient(circle at 50% 38%, #FFFDF6 0%, #F2E6C8 70%, #D9C49A 100%)",
          border: "10px solid #241A2E",
          boxShadow: "0 8px 28px rgba(0,0,0,0.45), inset 0 2px 8px rgba(0,0,0,0.25)",
        }}
      >
        {/* crown button */}
        <div style={{ position: "absolute", left: "50%", top: -26, transform: "translateX(-50%)", width: 44, height: 22, borderRadius: 6, backgroundColor: "#241A2E" }} />
        {/* tick marks */}
        {ticks.map((deg) => (
          <div
            key={deg}
            style={{
              position: "absolute", left: "50%", top: "50%", width: 6, height: deg % 90 === 0 ? 26 : 14,
              backgroundColor: "#241A2E", borderRadius: 3,
              transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-128px)`,
              transformOrigin: "50% 50%",
            }}
          />
        ))}
        {/* sweeping hand (2 turns over the count, holds at the top when done) */}
        <div
          style={{
            position: "absolute", left: "50%", top: "50%", width: 5, height: 118,
            backgroundColor: "#C0392B", borderRadius: 3,
            transform: `translate(-50%,-100%) rotate(${prog * 720}deg)`,
            transformOrigin: "50% 100%",
          }}
        />
        {/* digital readout */}
        <div
          style={{
            position: "absolute", left: "50%", top: "58%", transform: "translate(-50%,-50%)",
            fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
            fontWeight: 800, fontSize: 56, color: "#241A2E", whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 14, height: 14, borderRadius: "50%", backgroundColor: "#241A2E" }} />
      </div>
    </div>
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
    { t0: A.payoff_w, t1: A.mech_w, id: "pill-payoff" },
    { t0: A.mech_w, t1: A.mech_end, id: "pill-mech" },
    { t0: A.friction_w, t1: A.friction_end, id: "pill-friction" },
    { t0: A.cta_w, t1: A.end_last, id: "pill-cta" },
  ];
  const op = (id: string): number => {
    const L = LAYERS.find((l) => l.id === id);
    if (!L) throw new Error(`layer ${id} missing`);
    return win(t, L.t0, L.t1);
  };
  // Tags live only when no centred pill is up (hook + wobble beats).
  const tagOp = Math.max(win(t, A.hook_start, A.payoff_w), win(t, A.wobble_w, A.wobble_end));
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
    ...pill,
    padding: "10px 22px",
    fontSize: 30,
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
        DIAM, LANGSUNG JATUH
      </div>

      <div style={{ ...tag, left: 270, transform: "translateX(-50%)", top: 300, opacity: tagOp }}>
        GASING DIAM
      </div>
      <div style={{ ...tag, left: 810, transform: "translateX(-50%)", top: 300, opacity: tagOp }}>
        GASING MUTER
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        MUTER, TETAP TEGAK
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-mech") }}>
        MOMENTUM SUDUT NAHAN SUMBU
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-friction") }}>
        GESEKAN NGEREM PUTARAN
      </div>

      <Stopwatch t={t} A={A} />

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        TEGAK atau JATUH?
      </div>
    </>
  );
};

export const P28: React.FC<P28Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 3.0, 12.5] }}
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
