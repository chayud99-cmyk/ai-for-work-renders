// Part 33 — FULL 3D: a pedestal fan blows all day, the room stays hot —
// what feels cool is YOUR body: the airflow speeds sweat evaporation.
// 1080x1920, 24fps, 492 frames (20.5 s, PROVISIONAL ESTIMATED anchors —
// no TTS take exists yet: both Gemini keys 429 on 9 Dec 2026 ~07:55 WIB.
// The locked take re-times everything via timeline.json; see
// build_timeline_p33.py). All motion driven by useCurrentFrame +
// timeline.json anchors. Camera via declarative CameraRig (no useFrame),
// per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A room: warm-amber plaster wall (#B96A3B) + skirting + wood floor
//   boards running into the distance + a warm window upper-left.
// - FAN (hero, from reference-fan.jpg + reference-fan2.jpg, Wikimedia
//   Commons, CC BY-SA 4.0): a real pedestal fan — ROUND wire grill
//   (radial spokes + concentric rings + outer torus ring), THREE broad
//   blades spinning behind the grill, round central hub cap, motor
//   housing bulging behind the head, slim pole, wide flat round base.
//   NOT a ceiling fan (no downrod, no horizontal blades) and NOT a
//   blower (no boxy housing). The head slowly OSCILLATES (real pedestal
//   fans sweep side to side) and the blades SPIN (stripe on one blade
//   tip so the rotation reads through the grill).
// - AIRFLOW: translucent streaks streaming from the fan head toward the
//   viewer (+Z), looping — the visible wind. They MOVE (Rule 14).
// - SWEAT DROPLETS: small blue spheres floating in the airstream; during
//   the mechanism beat they visibly SHRINK and give off vapour wisps
//   that fly away with the streaks. During the number beat ONE hero
//   droplet shrinks to nothing while the "2.430 J" counter climbs to
//   2.430 — the number arrives WITH the evaporation event (Rule 16).
// - ROOM HEAT: warm orange haze sprites rising from the floor the whole
//   video (the room stays hot while the fan blows); during the motor
//   beat the motor housing glows orange + heat particles rise from it.
// - NO HANDS (P29 v3 lesson — procedural hands failed twice): NO hand,
//   arm, sleeve, finger, face or body appears in ANY frame. The sweat
//   droplets float free in the airstream as a stylised physics demo
//   (same grammar as P29's free ball) — no skin surface is shown.
//
// RULE 13 FIDELITY: the fan must read as a PEDESTAL FAN (round grill +
// blades + pole + round base) from the front AND from broadside.
// Verified in local stills (full-res + ~360 px, all camera angles incl.
// broadside via the `cam` prop override) before the full render
// (see package §D).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27/P29/P30/P31
// (do not regress):
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (plastic is dielectric: metalness 0; grill wires use metalness 0.4
//   max, with the env map on).
// - Sprites (THREE.Sprite) always face the camera — used for the window
//   glow + heat haze.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P33Props, type Timeline } from "./timeline";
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

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26/P27/P29/P30/P31 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; floor y=0, wall at z=-1.35) ----
const FAN = { x: -0.8, z: 0.3, headY: 4.3, headR: 1.9 };
const HEAD_R = FAN.headR;
// Fan head faces +Z (toward the camera): the grill circle reads front-on.
// Airflow streams +Z (toward the viewer) and slightly +X, where the
// droplets float.
const DROPS = [
  { x: 0.1, y: 4.6, z: 1.9, r: 0.17 },
  { x: 0.9, y: 4.1, z: 2.2, r: 0.15 },
  { x: 1.5, y: 4.7, z: 1.7, r: 0.16 },
  { x: 0.5, y: 3.6, z: 2.5, r: 0.14 },
  { x: 1.9, y: 3.9, z: 2.1, r: 0.15 },
];
const HERO_DROP = { x: 1.1, y: 4.3, z: 2.0, r: 0.38 };

// ---- Blade spin: ramp 0 -> 22 rad/s over the first 0.6 s, constant
// after (the fan is ON from frame 0 — the hook shows it already blowing).
const spinAngle = (t: number): number => {
  const RAMP = 0.6;
  const RATE = 22;
  if (t <= RAMP) return (RATE * t * t) / (2 * RAMP);
  return (RATE * RAMP) / 2 + RATE * (t - RAMP);
};

// ---- Head oscillation: the whole head yaws +/-0.35 rad, slow sweep
// (real pedestal fans oscillate). Period ~14 s.
const headYaw = (t: number): number => 0.35 * Math.sin(t * 0.45);

// ---- Fan (from reference-fan.jpg / reference-fan2.jpg) ----
// Round grill + 3 blades + hub cap + motor housing + neck + pole + base.
// The head group (grill + blades + hub + motor) oscillates; the pole and
// base stay fixed.
const Fan: React.FC<{ t: number; motorGlow: number }> = ({ t, motorGlow }) => {
  const spin = spinAngle(t);
  const yaw = headYaw(t);
  const SPOKES = 28;
  return (
    <group position={[FAN.x, 0, FAN.z]}>
      {/* pole: slim vertical cylinder, head bottom (y 2.4) to base */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 2.1, 16]} />
        <meshStandardMaterial color={C.poleCream} roughness={0.5} metalness={0} />
      </mesh>
      {/* base: wide flat round disc on the floor */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.25, 1.3, 0.14, 48]} />
        <meshStandardMaterial color={C.baseDark} roughness={0.6} metalness={0} />
      </mesh>
      {/* neck joint where the head meets the pole */}
      <mesh position={[0, 2.45, 0]} castShadow>
        <boxGeometry args={[0.34, 0.4, 0.34]} />
        <meshStandardMaterial color={C.motorDark} roughness={0.5} metalness={0} />
      </mesh>
      {/* oscillating head */}
      <group position={[0, FAN.headY, 0]} rotation={[0, yaw, 0]}>
        {/* motor housing: rounded cylinder bulging BEHIND the head (-Z) */}
        <mesh position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.62, 0.8, 32]} />
          <meshStandardMaterial
            color={C.motorDark} roughness={0.5} metalness={0}
            emissive={C.heatOrange} emissiveIntensity={motorGlow * 1.1}
          />
        </mesh>
        <mesh position={[0, 0, -0.92]} scale={[1, 1, 0.6]}>
          <sphereGeometry args={[0.55, 24, 16]} />
          <meshStandardMaterial
            color={C.motorDark} roughness={0.5} metalness={0}
            emissive={C.heatOrange} emissiveIntensity={motorGlow * 1.1}
          />
        </mesh>
        {/* blades: 3 broad dark blades spinning behind the grill */}
        <group rotation={[0, 0, spin]}>
          {[0, 1, 2].map((i) => {
            const a = (i * Math.PI * 2) / 3;
            return (
              <group key={i} rotation={[0, 0, a]}>
                <mesh position={[0.9, 0, -0.12]} rotation={[0.45, 0, 0.35]} scale={[0.85, 0.38, 0.1]} castShadow>
                  <sphereGeometry args={[1, 20, 12]} />
                  <meshStandardMaterial color={C.bladeDark} roughness={0.55} metalness={0} />
                </mesh>
                {/* amber stripe on ONE blade tip — the spin cue that reads
                    through the grill (blades are otherwise identical) */}
                {i === 0 && (
                  <mesh position={[1.5, 0.3, -0.05]} rotation={[0.45, 0, 0.35]}>
                    <boxGeometry args={[0.34, 0.12, 0.06]} />
                    <meshStandardMaterial color={C.heatGlow} roughness={0.5} metalness={0} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
        {/* hub cap: round centre facing the camera */}
        <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.16, 32]} />
          <meshStandardMaterial color={C.fanCream} roughness={0.45} metalness={0} />
        </mesh>
        <mesh position={[0, 0, 0.18]} scale={[1, 1, 0.55]}>
          <sphereGeometry args={[0.35, 24, 16]} />
          <meshStandardMaterial color={C.fanCream} roughness={0.45} metalness={0} />
        </mesh>
        {/* grill: outer torus ring + 28 radial spokes + 2 concentric
            rings, in the head plane (z 0.14), plus a front ring at z 0.26
            for depth. Dark wires like reference-fan.jpg. */}
        <group position={[0, 0, 0.14]}>
          <mesh>
            <torusGeometry args={[HEAD_R, 0.05, 10, 64]} />
            <meshStandardMaterial color={C.fanDark} roughness={0.4} metalness={0.4} />
          </mesh>
          {Array.from({ length: SPOKES }, (_, i) => {
            const a = (i * Math.PI * 2) / SPOKES;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0]}
                rotation={[0, 0, a - Math.PI / 2]}
              >
                <cylinderGeometry args={[0.02, 0.02, 1.56, 6]} />
                <meshStandardMaterial color={C.fanDark} roughness={0.4} metalness={0.4} />
              </mesh>
            );
          })}
          {[0.7, 1.3].map((r) => (
            <mesh key={r}>
              <torusGeometry args={[r, 0.025, 8, 48]} />
              <meshStandardMaterial color={C.fanDark} roughness={0.4} metalness={0.4} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 0, 0.26]}>
          <torusGeometry args={[HEAD_R, 0.04, 10, 64]} />
          <meshStandardMaterial color={C.fanDark} roughness={0.4} metalness={0.4} />
        </mesh>
      </group>
    </group>
  );
};

// ---- Airflow streaks: translucent streaks streaming +Z from the fan
// head, looping. They MOVE (Rule 14) — the visible wind.
const Airflow: React.FC<{ t: number; op: number }> = ({ t, op }) => {
  if (op <= 0.01) return null;
  const SPEED = 3.2; // world units per second
  const DEPTH = 4.2; // z 0.5 -> 4.7
  const STREAKS = [
    { dx: -1.3, dy: 0.9, ph: 0.0, len: 1.3 },
    { dx: -0.6, dy: 1.3, ph: 0.7, len: 1.0 },
    { dx: 0.1, dy: 0.6, ph: 1.4, len: 1.4 },
    { dx: 0.7, dy: 1.1, ph: 0.3, len: 1.1 },
    { dx: 1.3, dy: 0.5, ph: 1.9, len: 0.9 },
    { dx: -1.0, dy: -0.4, ph: 2.4, len: 1.2 },
    { dx: -0.2, dy: -0.8, ph: 1.1, len: 1.0 },
    { dx: 0.5, dy: -0.3, ph: 2.9, len: 1.3 },
    { dx: 1.6, dy: -0.7, ph: 0.5, len: 1.0 },
    { dx: -1.6, dy: 0.2, ph: 3.3, len: 1.1 },
    { dx: 1.9, dy: 1.4, ph: 2.1, len: 0.9 },
    { dx: -0.9, dy: 1.6, ph: 3.8, len: 1.2 },
    { dx: 0.3, dy: 1.7, ph: 1.6, len: 1.0 },
    { dx: 1.1, dy: -1.1, ph: 0.9, len: 1.2 },
  ];
  return (
    <group>
      {STREAKS.map((s, i) => {
        const z = 0.5 + ((t * SPEED + s.ph) % DEPTH);
        return (
          <mesh
            key={i}
            position={[FAN.x + s.dx, FAN.headY + s.dy, FAN.z + z]}
            rotation={[Math.PI / 2 - 0.12, 0, 0]}
          >
            <boxGeometry args={[0.05, s.len, 0.05]} />
            <meshBasicMaterial color={C.airflow} transparent opacity={0.55 * op} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Sweat droplets: shrink + vapour during the mechanism beat.
// scale(t): 1 until mech_w, 1 -> 0.15 across the mech beat, stays 0.15.
const dropletScale = (t: number, A: Record<string, number>): number => {
  if (t < A.mech_w) return 1;
  if (t > A.mech_end) return 0.15;
  return 1 - 0.85 * sstep((t - A.mech_w) / (A.mech_end - A.mech_w));
};
// Hero droplet: full size until number_w, shrinks to 0 across the number
// beat (the evaporation the "2.430 J" counter measures).
const heroScale = (t: number, A: Record<string, number>): number => {
  if (t < A.number_w) return 1;
  if (t > A.number_end) return 0;
  return 1 - sstep((t - A.number_w) / (A.number_end - A.number_w));
};

const Droplets: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const sc = dropletScale(t, A);
  const hsc = heroScale(t, A);
  const vapOp = win(t, A.mech_w, A.number_end);
  return (
    <group>
      {DROPS.map((d, i) => (
        <mesh key={i} position={[d.x, d.y, d.z]} scale={[sc, sc, sc]}>
          <sphereGeometry args={[d.r, 20, 14]} />
          <meshStandardMaterial
            color={C.droplet} roughness={0.15} metalness={0}
            transparent opacity={0.9} envMapIntensity={1.2}
          />
        </mesh>
      ))}
      {/* hero droplet (number beat) */}
      {hsc > 0.01 && (
        <mesh position={[HERO_DROP.x, HERO_DROP.y, HERO_DROP.z]} scale={[hsc, hsc, hsc]}>
          <sphereGeometry args={[HERO_DROP.r, 24, 16]} />
          <meshStandardMaterial
            color={C.droplet} roughness={0.15} metalness={0}
            transparent opacity={0.92} envMapIntensity={1.2}
          />
        </mesh>
      )}
      {/* vapour wisps rising off the droplets while they evaporate */}
      {vapOp > 0.01 &&
        DROPS.map((d, i) => {
          const ph = (t * 0.7 + i * 0.37) % 1;
          return (
            <mesh
              key={`v${i}`}
              position={[d.x + 0.1 * Math.sin(t * 2 + i), d.y + ph * 1.1, d.z + 0.2 * ph]}
              scale={[1 + ph, 1 + ph, 1 + ph]}
            >
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshBasicMaterial color={C.vapour} transparent opacity={0.4 * vapOp * (1 - ph)} depthWrite={false} />
            </mesh>
          );
        })}
    </group>
  );
};

// ---- Heat haze: warm glow sprites rising from the floor (the room stays
// hot). Opacity rises in the motor beat (the motor adds heat).
const HeatHaze: React.FC<{ t: number; op: number; glow: any }> = ({ t, op, glow }) => {
  if (op <= 0.01) return null;
  const HAZE = [
    { x: -3.2, z: 0.8, ph: 0.0, s: 2.2 },
    { x: -1.8, z: 1.6, ph: 0.4, s: 1.8 },
    { x: 0.2, z: 0.4, ph: 0.7, s: 2.4 },
    { x: 1.6, z: 1.2, ph: 0.2, s: 2.0 },
    { x: 2.8, z: 0.6, ph: 0.9, s: 1.7 },
    { x: -2.6, z: -0.4, ph: 0.55, s: 2.1 },
    { x: 3.2, z: 1.8, ph: 0.15, s: 1.9 },
    { x: 0.8, z: -0.6, ph: 0.8, s: 2.3 },
  ];
  return (
    <group>
      {HAZE.map((h, i) => {
        const ph = (t * 0.25 + h.ph) % 1;
        return (
          <sprite key={i} position={[h.x, 0.4 + ph * 3.4, h.z]} scale={[h.s, h.s, 1]}>
            <spriteMaterial map={glow} color={C.heatGlow} transparent opacity={op * 0.45 * (1 - ph)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---- Motor heat particles: orange sparks rising from the motor housing
// during the motor beat (the motor adds heat to the room).
const MotorHeat: React.FC<{ t: number; A: Record<string, number>; op: number; glow: any }> = ({ t, A, op, glow }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => {
        const ph = (t * 0.9 + i * 0.13) % 1;
        return (
          <sprite
            key={i}
            position={[FAN.x - 0.3 + i * 0.08, FAN.headY + 0.4 + ph * 1.6, FAN.z - 0.6]}
            scale={[0.65 + ph * 0.5, 0.65 + ph * 0.5, 1]}
          >
            <spriteMaterial map={glow} color={C.heatOrange} transparent opacity={op * 0.85 * (1 - ph)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide whole-fan shot
// through the hook (the paradox: fan on, room hot), favour the droplets
// + airflow for the payoff/mechanism, hold the hero droplet for the
// number beat, then SWING AROUND to the front-right side of the fan head
// for the motor beat (the glowing motor housing bulge is only visible
// from the side — the swing is front-loaded: angle is already 1.0 rad /
// 57 deg at motor_w, so the motor is on screen for ~2.1 s of the 2.35 s
// beat, not just the last second; v2 stills f384 fix loop #2), and pull
// back to the opening pose for the CTA (micro-loop).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.mech_w, A.mech_end, A.number_w, A.number_end, A.motor_w, A.motor_end, A.cta_w, A.end_last, DURATION_S];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.05, -0.05, -0.05, -0.04, -0.03, -0.03, -0.02, -0.02, 1.0, 1.15, 0.5, -0.05, -0.05]);
  const dist = cam
    ? (cam.dist ?? 17.0)
    : interpolate(t, K, [17, 17, 16.5, 16.5, 16, 16, 16, 16, 14.5, 14, 15.5, 16.5, 16.5]);
  const y = cam
    ? (cam.y ?? 3.4)
    : interpolate(t, K, [3.4, 3.4, 3.4, 3.4, 3.6, 3.6, 3.8, 3.8, 4.0, 4.0, 3.6, 3.4, 3.4]);
  const lookY = cam
    ? (cam.lookY ?? 3.0)
    : interpolate(t, K, [3.0, 3.0, 3.2, 3.4, 3.8, 3.8, 4.0, 4.0, 4.1, 4.1, 3.4, 3.0, 3.0]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0, 0, 0.2, 0.25, 0.15, 0.15, 0.15, 0.15, -0.6, -0.8, -0.4, 0, 0]);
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

  // ---- Beat opacities ----
  const flowOp = 0.9 * win(t, 0, A.motor_w) + 0.35 * win(t, A.motor_w, A.motor_end) + 0.9 * win(t, A.cta_w, DURATION_S);
  // Motor glow ramps over the FIRST 40% of the motor beat (v3 fix loop #3):
  // the glow is the visual event for "motor nambah panas", so it must
  // arrive with the claim, not only at the beat's end (sstep over the
  // full beat left the housing grey until ~1.2 s in, f384-v3).
  const motorGlow = sstep((t - A.motor_w) / Math.max(0.01, (A.motor_end - A.motor_w) * 0.4));
  const motorHeatOp = win(t, A.motor_w, A.trans_end);
  const hazeOp = 0.55 + 0.45 * motorGlow;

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

      {/* Room: warm-amber plaster wall + skirting + wood floor + window */}
      <mesh position={[0, 4, -1.35]} receiveShadow>
        <boxGeometry args={[30, 10, 0.3]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* skirting board where wall meets floor */}
      <mesh position={[0, 0.18, -1.18]} receiveShadow>
        <boxGeometry args={[30, 0.36, 0.08]} />
        <meshStandardMaterial color={C.skirting} roughness={0.6} metalness={0} />
      </mesh>
      {/* window: bright warm pane + glow (upper RIGHT — the left side is
          the fan's; a window behind the fan head reads as a stray white
          band at the frame edge, f000 fix loop #1) */}
      <mesh position={[2.2, 5.2, -1.10]} receiveShadow={false}>
        <boxGeometry args={[2.4, 3.0, 0.08]} />
        <meshBasicMaterial color={C.windowWarm} />
      </mesh>
      <mesh position={[2.2, 5.2, -1.16]} receiveShadow={false}>
        <boxGeometry args={[2.7, 3.3, 0.04]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      <sprite position={[2.2, 5.2, -0.85]} scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={glow} color={C.windowWarm} transparent opacity={0.28} depthWrite={false} />
      </sprite>
      {/* wood floor (boards running into the distance) */}
      <mesh position={[0, -0.06, 5]} receiveShadow>
        <boxGeometry args={[16, 0.12, 14]} />
        <meshStandardMaterial map={floorWood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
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

      {/* The fan (hero) + airflow + droplets + heat */}
      <Fan t={t} motorGlow={motorGlow} />
      <Airflow t={t} op={Math.min(1, flowOp)} />
      <Droplets t={t} A={A} />
      <HeatHaze t={t} op={hazeOp} glow={glow} />
      <MotorHeat t={t} A={A} op={motorHeatOp} glow={glow} />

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
    { t0: A.payoff_w, t1: A.mech_w, id: "pill-payoff" },
    { t0: A.mech_w, t1: A.number_w, id: "pill-mech" },
    { t0: A.number_w, t1: A.motor_w, id: "number-2430" },
    { t0: A.motor_w, t1: A.cta_w, id: "pill-motor" },
    { t0: A.cta_w, t1: A.end_last, id: "pill-cta" },
  ];
  const op = (id: string): number => {
    const L = LAYERS.find((l) => l.id === id);
    if (!L) throw new Error(`layer ${id} missing`);
    return win(t, L.t0, L.t1);
  };
  // Joule counter: 0 -> 2.430 across the number beat (the hero droplet
  // evaporates while the counter climbs; it lands on 2.430 at number_end).
  // Indonesian thousand separator "." — "2.430 J" on screen only, the
  // narration says the number in words.
  const cp = sstep((t - A.number_w) / Math.max(0.01, A.number_end - A.number_w));
  const joules = Math.floor(cp * 2430);
  const countText = `${Math.floor(joules / 1000)}.${String(joules % 1000).padStart(3, "0")} J`;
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
          whiteSpace: "nowrap", textAlign: "center", lineHeight: 1.15,
        }}
      >
        KIPAS NYALA,
        <br />
        KAMAR TETAP PANAS
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-payoff") }}>
        BADANMU ADEM, UDARA TETAP PANAS
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-mech") }}>
        KERINGAT MENGUAP, PANAS IKUT TERBANG
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.numberWhite,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("number-2430"),
          whiteSpace: "nowrap",
        }}
      >
        {countText}
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-motor") }}>
        MOTOR MALAH NAMBAH PANAS
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        ADEM atau PANAS?
      </div>
    </>
  );
};

export const P33: React.FC<P33Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 3.4, 17.0] }}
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
