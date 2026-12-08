// Part 30 — FULL 3D: a nail hammered into a wood plank gets hot, an
// identical untouched nail stays cool. Joule's mechanical equivalent
// of heat: the hammer's work turns into heat inside the nail.
// 1080x1920, 24fps, 19.0s (456 frames, take 13 final). All motion
// driven by useCurrentFrame + words.json anchors (timeline.json). Camera
// via declarative CameraRig (no useFrame), per @remotion/three. Config
// keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A room: deep slate-teal plaster wall (#2F5D5A) + skirting + wood
//   floor boards running into the distance + a wooden workbench with a
//   thick wood plank across it (the demo surface) + a warm window
//   upper-left.
// - HAMMER (hero actor, NO HAND — P29 v3 lesson: procedural hands
//   failed twice, NO visible hands period): a real claw hammer from
//   reference-hammer.jpg (Wikimedia Commons, "Claw-hammer.jpg", public
//   domain): flat circular striking face on one side, curved V-notched
//   claw on the other, steel head, wooden handle — NOT a mallet and NOT
//   a sledge. It lifts and strikes on its own (animated swing, no hand
//   anywhere — same explainer grammar as the P29 no-hand launch).
//   Three strikes, each synced to a clang + a nail sink + a glow step.
// - NAIL A (hammered): a real common nail from reference-nail.jpg
//   (Wikimedia Commons, "Nails.jpg", CC BY-SA 3.0): flat round head,
//   straight cylindrical shaft, sharp point — NOT a screw (no threads)
//   and NOT a bolt (no hex head). Starts standing proud of the plank;
//   sinks a little deeper with each hit. Heat glow grows from the head
//   down the shaft with each hit + rising heat particles + friction
//   sparks at the nail-wood contact.
// - NAIL B (untouched): an identical nail lying on its side on the
//   plank, cool grey, never glowing, never struck.
// - THERMOMETER (number beat): a glass-tube thermometer standing beside
//   nail A from frame 0; the red column rises during the number beat as
//   the "4,184 J" label appears.
// - ENERGY BARS (energy beat): HTML overlay bars — a work bar (hammer)
//   drains into a heat bar (nail).
//
// RULE 13 FIDELITY: the hammer must read as a CLAW HAMMER (flat face +
// curved claw + wooden handle), the nails as NAILS (flat head + shaft +
// point), the plank as WOOD (grain + thickness). Verified in local
// stills (full-res + ~360 px, all camera angles incl. broadside)
// before the full render (see package §D).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27/P29 (do not regress):
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (steel is metal: metalness 0.85 WITH env map; paper/wood dielectric:
//   metalness 0).
// - Sprites (THREE.Sprite) always face the camera — used for the window
//   glow and the nail heat glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P30Props, type Timeline } from "./timeline";
import { glowTexture, handleWoodTexture, plasterTexture, setupEnv, woodTexture } from "./textures";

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
const PLANK_TOP = 1.5;
const NAIL_A = { x: -0.3, z: 1.3 };
const NAIL_B = { x: 1.35, z: 1.3 };
const THERMO = { x: -2.7, z: 1.3 };
// Nail geometry (v2 — real proportions; v1 was ~3x too fat/long):
// shaft 0..0.55, head r 0.15, point to -0.13. Head top 0.60 above plank.
// Nail total 0.68 vs handle 2.0 (~1/3); shaft dia 0.15 vs handle dia
// 0.18-0.24 — clearly a nail, clearly smaller than the hammer.
// (A real nail is ~20:1 shaft; 0.55/0.15 reads as a nail at phone scale
// while the driven-in story keeps the visible stub short — v1 loop-1
// proved a hairline shaft does not read at 360 px.)
const NAIL_HEAD_TOP_0 = PLANK_TOP + 0.6; // 2.10
// Hammer: pivot at the GRIP end, handle along local +X, head at the far
// end. The striking face is at the BOTTOM of the head (local -Y), so at
// impact the face is horizontal and lands FLUSH on the nail head.
// (v1 put the face on the -X side of the head block — vertical at
// impact, striking the nail from the side, never flush. That is why the
// v1 hammer never visibly touched the nail.)
// FACE_X = face centre x from pivot; FACE_DROP = face bottom below pivot.
const FACE_X = 2.05;
const FACE_DROP = 0.32;
const HOVER_ANGLE = 0.55;
const RAISED_ANGLE = 0.8;
const IMPACT_ANGLE = 0;
const REST_ANGLE = -0.06;
const REST_PIVOT = { x: -2.0, y: PLANK_TOP + 0.2, z: 1.3 };

// ---- Nail sink + heat glow (driven by the three hits) ----
// v2: total sink 0.30 (was 1.0 — with the 0.55 shaft the v1 sink would
// have buried the nail completely). Ends 0.25 proud: still a nail.
const sinkAt = (t: number, A: Record<string, number>): number =>
  0.12 * sstep((t - A.hit1) / 0.15) +
  0.1 * sstep((t - A.hit2) / 0.15) +
  0.08 * sstep((t - A.hit3) / 0.15);

const glowAt = (t: number, A: Record<string, number>): number => {
  const base =
    0.35 * sstep((t - A.hit1) / 0.4) +
    0.35 * sstep((t - A.hit2) / 0.4) +
    0.3 * sstep((t - A.hit3) / 0.4);
  // living shimmer once fully hot (a still glow reads as a pasted blob)
  const pulse = t > A.hit3 ? 1 + 0.05 * Math.sin(t * 3) : 1;
  return Math.min(1, base) * pulse;
};

// ---- Hammer swing: windup lift -> fast strike -> CONTACT HOLD ->
// rebound to hover, per hit. After the third hit the hammer settles
// onto the plank (rest pose).
// v2 — v1's swing was invisible: a 0.05 s strike + instant rebound meant
// the head travelled ~1.6 units in ~1 frame, so no sampled frame ever
// showed the hammer down, and the viewer saw a hammer floating
// diagonally while the nail glowed on its own. The v2 swing is slow
// enough to read (0.55 s windup, 0.15 s downswing) and HOLDS the face
// flush on the nail head for 0.12 s (~3 frames) at every hit, so the
// contact is visible in stills and in motion. The clang SFX lands at
// the hit instant = the first contact frame.
const strikeAngle = (t: number, A: Record<string, number>): number => {
  const hits = [A.hit1, A.hit2, A.hit3];
  let ang = HOVER_ANGLE;
  for (const h of hits) {
    if (t >= h - 0.7 && t < h - 0.15) {
      // windup: hover -> raised, slow enough to read
      ang = HOVER_ANGLE + (RAISED_ANGLE - HOVER_ANGLE) * easeOutQuad((t - (h - 0.7)) / 0.55);
    } else if (t >= h - 0.15 && t < h) {
      // fast downswing, accelerating
      const p = (t - (h - 0.15)) / 0.15;
      ang = RAISED_ANGLE + (IMPACT_ANGLE - RAISED_ANGLE) * (p * p);
    } else if (t >= h && t < h + 0.12) {
      // CONTACT HOLD: face flush on the nail head
      ang = IMPACT_ANGLE;
    } else if (t >= h + 0.12 && t < h + 0.6) {
      // rebound to hover
      ang = IMPACT_ANGLE + (HOVER_ANGLE - IMPACT_ANGLE) * easeOutQuad((t - (h + 0.12)) / 0.48);
    }
  }
  return ang;
};

// Hammer grip pivot: fixed at the strike position so the face lands on
// the nail head at impact; tracks the sinking head (the grip follows the
// nail down, as a hand would). Eases to the rest pose on the plank after
// trans_w. Roll stays 0 through the swing (face down at impact); the
// rest pose needs no roll either — the bell rests on the plank and the
// face disc sits flush-buried under it, invisible from the camera.
const hammerPivot = (t: number, A: Record<string, number>): { x: number; y: number; z: number; ang: number; roll: number } => {
  const sink = sinkAt(t, A);
  const headY = NAIL_HEAD_TOP_0 - sink;
  // face bottom lands on the head top at impact angle: pivot = head -
  // R(impact) * (FACE_X, -FACE_DROP); impact angle is 0, so this is exact.
  const px = NAIL_A.x - FACE_X;
  const py = headY + FACE_DROP;
  const rest = sstep((t - A.trans_w) / 1.2);
  const ang = strikeAngle(t, A) * (1 - rest) + REST_ANGLE * rest;
  return {
    x: px * (1 - rest) + REST_PIVOT.x * rest,
    y: py * (1 - rest) + REST_PIVOT.y * rest,
    z: NAIL_A.z * (1 - rest) + REST_PIVOT.z * rest,
    ang,
    roll: 0,
  };
};

// ---- Nail geometry (from reference-nail.jpg) ----
// Flat round head + thin straight shaft + sharp point — NOT a screw (no
// threads) and NOT a bolt (no hex head). v2 proportions (v1: shaft r
// 0.16 x 1.5 long — fatter than the handle, as long as it, read as a
// pink peg / giant bolt): shaft r 0.075, length 0.55, head r 0.15
// (2x shaft, as on a real common nail), point cone to -0.13.
// Three separate meshes in one group, one shared material (v1 loop-2:
// merging indexed geometries without the index rendered a garbage
// white spike — never merge).
const NailMeshes: React.FC<{ material: React.ReactNode; headMaterial?: React.ReactNode }> = ({ material, headMaterial }) => (
  <>
    {/* shaft */}
    <mesh position={[0, 0.275, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.075, 0.075, 0.55, 12]} />
      {material}
    </mesh>
    {/* flat round head */}
    <mesh position={[0, 0.575, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.15, 0.15, 0.05, 16]} />
      {headMaterial ?? material}
    </mesh>
    {/* sharp point (hidden inside the plank) */}
    <mesh position={[0, -0.065, 0]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[0.075, 0.13, 12]} />
      {material}
    </mesh>
  </>
);

const NailA: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const sink = sinkAt(t, A);
  const glow = glowAt(t, A);
  // slight lean (0.06 rad) so the head disc shows its face to the camera
  // instead of reading edge-on as a speck (f000-v2 loop-2 fix)
  return (
    <group position={[NAIL_A.x, PLANK_TOP - sink, NAIL_A.z]} rotation={[0, 0, 0.06]}>
      <NailMeshes
        material={
          <meshStandardMaterial
            color="#7E848C"
            roughness={0.4}
            metalness={0.7}
            envMapIntensity={0.6}
            emissive={C.nailHot}
            emissiveIntensity={glow * 0.7}
          />
        }
        headMaterial={
          <meshStandardMaterial
            color="#7E848C"
            roughness={0.4}
            metalness={0.7}
            envMapIntensity={0.6}
            emissive={C.nailHot}
            emissiveIntensity={glow * 1.8}
          />
        }
      />
    </group>
  );
};

const NailB: React.FC = () => {
  // v2: x 1.35 (was 1.9 — the nail drifted off the right edge at t=7-10,
  // only the head disc visible). Now spans x 0.78-1.48, fully in frame
  // at every camera key. Lies on the plank: centre 0.12 above the top
  // with a 0.12 rad tilt so the head rim and the shaft near the point
  // both touch (v1 floated 0.14 above the plank). Same model as NailA —
  // one consistent nail, hot vs cold is only the glow.
  return (
    <group position={[NAIL_B.x, PLANK_TOP + 0.12, NAIL_B.z]} rotation={[0, 0.4, Math.PI / 2 - 0.12]}>
      <NailMeshes
        material={
          <meshStandardMaterial color="#7E848C" roughness={0.4} metalness={0.7} envMapIntensity={0.6} />
        }
      />
    </group>
  );
};

// ---- Claw blade profile (extruded flat steel, V-notch at the tip) ----
// The real claw silhouette from reference-hammer.jpg: a flat forging
// that rises from the bell top, curves back over the handle, and forks
// into two prongs. v2 loop-1: a torus tube + cone tips read as a bent
// PIPE, not a claw — a claw is flat, so it is one extruded profile.
const clawGeometry = (() => {
  const s = new THREE.Shape();
  s.moveTo(2.18, 0.12);
  s.quadraticCurveTo(2.1, 0.5, 1.8, 0.56); // outer edge -> outer prong tip
  s.lineTo(1.9, 0.4); // V-notch inner point
  s.lineTo(1.98, 0.48); // inner prong tip
  s.quadraticCurveTo(2.06, 0.3, 2.14, 0.1); // inner edge back down
  s.lineTo(2.18, 0.12);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false });
  g.translate(0, 0, -0.065);
  return g;
})();
// v2 REBUILD — v1 was a toy: a grey BOX head, a torus PIPE sticking out
// of the top as the "claw", a plain tan cylinder handle, and the face on
// the -X side of the head block so it struck the nail edge-on and never
// visibly touched it. The v2 hammer is built the way a real claw hammer
// is built (see the reference photo):
// - handle along local +X, hickory wood WITH GRAIN (handleWoodTexture),
//   tapered (thicker at the grip), darker grip section with ring grooves.
// - head at the far end with its long axis along local Y (PERPENDICULAR
//   to the handle, as on a real hammer): a cylindrical steel bell, a
//   FLAT circular face on the BOTTOM (facing down, -Y) with a slight
//   bevel, and a curved horn claw on TOP that splits into two prongs.
// - at impact the handle is horizontal, so the face is horizontal and
//   lands FLUSH on the nail head (see hammerPivot: face bottom == head
//   top at the hit instant, held 0.12 s).
// Grip pivot at the origin; the face centre is at local (2.05, -0.28),
// face bottom at local y -0.32 (FACE_DROP).
const Hammer: React.FC<{ pivot: { x: number; y: number; z: number; ang: number; roll: number } }> = ({ pivot }) => {
  return (
    <group position={[pivot.x, pivot.y, pivot.z]} rotation={[pivot.roll, 0, pivot.ang]}>
      {/* handle: tapered hickory with grain, thicker at the grip end */}
      <mesh position={[1.0, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 2.0, 12]} />
        <meshStandardMaterial map={handleWoodTexture()} roughness={0.7} metalness={0} />
      </mesh>
      {/* grip section (darker wood, at the pivot end) */}
      <mesh position={[0.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.7, 12]} />
        <meshStandardMaterial color={C.gripDark} roughness={0.8} metalness={0} />
      </mesh>
      {/* grip rings */}
      {[0.15, 0.32, 0.49].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.145, 0.145, 0.03, 12]} />
          <meshStandardMaterial color="#6B4A2F" roughness={0.85} metalness={0} />
        </mesh>
      ))}
      {/* eye: the handle passes through the head here */}
      <mesh position={[1.98, 0, 0]} castShadow>
        <boxGeometry args={[0.24, 0.22, 0.2]} />
        <meshStandardMaterial color="#5A5E64" roughness={0.5} metalness={0.6} envMapIntensity={0.5} />
      </mesh>
      {/* bell: cylindrical steel head, long axis along Y (perpendicular
          to the handle) — no flat box top to blow out white */}
      <mesh position={[2.05, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.42, 20]} />
        <meshStandardMaterial color="#6E747C" roughness={0.45} metalness={0.6} envMapIntensity={0.5} />
      </mesh>
      {/* chamfer rings, bell -> face and bell -> claw */}
      <mesh position={[2.05, -0.22, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.06, 20]} />
        <meshStandardMaterial color="#757B83" roughness={0.45} metalness={0.6} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[2.05, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.18, 0.06, 20]} />
        <meshStandardMaterial color="#757B83" roughness={0.45} metalness={0.6} envMapIntensity={0.5} />
      </mesh>
      {/* striking face: flat disc facing DOWN (-Y), slightly polished */}
      <mesh position={[2.05, -0.28, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 20]} />
        <meshStandardMaterial color="#9AA0A8" roughness={0.35} metalness={0.7} envMapIntensity={0.5} />
      </mesh>
      {/* claw: flat steel blade with a V-notch at the tip (see
          clawGeometry above) — the real claw silhouette, not a pipe */}
      <mesh geometry={clawGeometry} castShadow>
        <meshStandardMaterial color="#7A7F87" roughness={0.45} metalness={0.65} envMapIntensity={0.5} />
      </mesh>
    </group>
  );
};

// ---- Heat particles rising off the hot nail (Rule 14: they MOVE) ----
const HEAT_PARTICLES = (() => {
  const rnd = mulberry32(3007);
  const out: { phase: number; dx: number; dz: number; r: number; speed: number }[] = [];
  for (let i = 0; i < 14; i++) {
    out.push({
      phase: rnd(),
      dx: (rnd() - 0.5) * 0.5,
      dz: (rnd() - 0.5) * 0.4,
      r: 0.03 + rnd() * 0.03,
      speed: 0.35 + rnd() * 0.25,
    });
  }
  return out;
})();

const HeatParticles: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const glow = glowAt(t, A);
  if (glow <= 0.01) return null;
  const headY = NAIL_HEAD_TOP_0 - sinkAt(t, A);
  return (
    <group>
      {HEAT_PARTICLES.map((p, i) => {
        const cyc = ((t * p.speed + p.phase) % 1 + 1) % 1;
        const y = headY - 0.1 + cyc * 1.2;
        const x = NAIL_A.x + p.dx * (0.4 + cyc) + 0.08 * Math.sin(t * 2 + i * 2.3);
        const op = glow * (1 - cyc) * 0.9;
        return (
          <mesh key={i} position={[x, y, NAIL_A.z + p.dz]}>
            <sphereGeometry args={[p.r, 8, 8]} />
            <meshBasicMaterial color={C.heatParticle} transparent opacity={op} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Friction sparks at each hammer hit (0.35 s burst) ----
const SPARK_DIRS = (() => {
  const out: { dx: number; dy: number; dz: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const a = -0.2 + i * 0.32; // fan upward
    out.push({ dx: Math.sin(a) * 0.9, dy: Math.cos(a), dz: (i % 2 === 0 ? 0.5 : -0.5) * (0.4 + i * 0.08) });
  }
  return out;
})();

const HitSparks: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const hits = [A.hit1, A.hit2, A.hit3];
  const headY = NAIL_HEAD_TOP_0 - sinkAt(t, A);
  return (
    <group>
      {hits.map((h, hi) => {
        const dt = t - h;
        if (dt < 0 || dt > 0.35) return null;
        const op = (1 - dt / 0.35) * 0.95;
        return (
          <group key={hi}>
            {SPARK_DIRS.map((d, i) => (
              <mesh
                key={i}
                position={[NAIL_A.x + d.dx * dt * 2.4, headY + d.dy * dt * 2.4, NAIL_A.z + d.dz * dt * 2.4]}
                rotation={[0, 0, Math.atan2(d.dy, d.dx)]}
              >
                <boxGeometry args={[0.14, 0.025, 0.025]} />
                <meshBasicMaterial color={C.spark} transparent opacity={op} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

// ---- Thermometer (stands on the plank from frame 0; the red column
// rises during the number beat) ----
const ThermoTicks = [0.4, 0.75, 1.1, 1.45, 1.75];
const Thermometer: React.FC<{ t: number; A: Record<string, number> }> = ({ t, A }) => {
  const rise = sstep((t - A.number_w) / Math.max(0.01, A.number_end - A.number_w));
  const colH = 0.3 + rise * 1.45;
  return (
    <group position={[THERMO.x, PLANK_TOP, THERMO.z]}>
      {/* white backing strip */}
      <mesh position={[0, 1.0, -0.05]} receiveShadow>
        <boxGeometry args={[0.34, 2.0, 0.05]} />
        <meshStandardMaterial color="#F7F3EA" roughness={0.6} metalness={0} />
      </mesh>
      {/* glass tube */}
      <mesh position={[0, 1.05, 0.04]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 1.9, 16]} />
        <meshStandardMaterial color={C.thermoGlass} roughness={0.15} metalness={0} transparent opacity={0.75} />
      </mesh>
      {/* red column (grows with the number beat) */}
      <mesh position={[0, 0.18 + colH / 2, 0.04]}>
        <cylinderGeometry args={[0.05, 0.05, colH, 12]} />
        <meshBasicMaterial color={C.thermoRed} />
      </mesh>
      {/* bulb */}
      <mesh position={[0, 0.16, 0.04]}>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshBasicMaterial color={C.thermoRed} />
      </mesh>
      {/* tick marks */}
      {ThermoTicks.map((y, i) => (
        <mesh key={i} position={[0.1, y, 0.02]}>
          <boxGeometry args={[0.12, 0.03, 0.01]} />
          <meshStandardMaterial color={C.ink} roughness={0.6} metalness={0} />
        </mesh>
      ))}
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-nail shot
// through the hook (the paradox, hammer raised over nail A), favour
// nail A as it is struck, close in for the mechanism beat, favour the
// thermometer for the number beat, pull back for the energy beat +
// transition + CTA, and land on the opening pose at 19.0 s (micro-loop).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.mech_w, A.mech_end, A.number_w, A.number_end, A.energy_w, A.energy_end, A.trans_w, A.trans_end, A.cta_w, DURATION_S];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04]);
  const dist = cam
    ? (cam.dist ?? 14.5)
    : interpolate(t, K, [14.5, 14.5, 14, 14, 13.5, 13.5, 14, 14, 14, 14, 14, 14, 14.5, 14.5]);
  const y = cam
    ? (cam.y ?? 3.4)
    : interpolate(t, K, [3.4, 3.4, 3.3, 3.3, 3.1, 3.1, 2.9, 2.9, 3.3, 3.3, 3.4, 3.4, 3.4, 3.4]);
  const lookY = cam
    ? (cam.lookY ?? 2.1)
    : interpolate(t, K, [2.1, 2.1, 2.0, 2.0, 2.1, 2.1, 2.1, 2.1, 2.0, 2.0, 2.1, 2.1, 2.1, 2.1]);
  // Loop-4 fix (f288-v4): lookX +0.5 during the energy beat panned the
  // view right — the thermometer left the frame and the hammer handle
  // was cut at the left edge. The energy bars are an HTML overlay
  // (camera-independent), so the pan served nothing: hold -0.35.
  // v3 fix (visual gate STOP 8 Dec ~23:30, finish agent on RENDERED v2
  // final): number-beat lookX -1.1 STILL cut nail B's tip at the right
  // edge (frames 216/240/264; 3x crop of frame 240: shaft sliced flat,
  // no taper/point). The v2 loop-1 claim "f240-v3: paku B penuh di
  // frame" was a MISREAD — the still itself shows the shaft cut at the
  // edge. Projection model (verified vs rendered f10/f11: tip 1106 px,
  // head 967 px, thermo left 129 px) says -1.1 puts the tip 26 px PAST
  // the edge. Fix: number-beat lookX -1.1 -> -0.8 AND dist 13 -> 14
  // (wider + panned right, number-beat only): tip at ~1005 px (margin
  // ~75 px), thermometer left edge at ~105 px, window right edge ~420
  // px. Verified on local stills at frames 216/240/264 (stills-v3/).
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [-0.35, -0.35, -0.1, -0.1, -0.6, -0.6, -0.8, -0.8, -0.35, -0.35, -0.35, -0.35, -0.35, -0.35]);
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
  // 90 deg on a clone so the bench keeps its horizontal planks.
  const floorWood = useMemo(() => {
    const f = wood.clone();
    f.center.set(0.5, 0.5);
    f.rotation = Math.PI / 2;
    f.needsUpdate = true;
    return f;
  }, [wood]);
  const pivot = hammerPivot(t, A);
  const glowV = glowAt(t, A);
  const headY = NAIL_HEAD_TOP_0 - sinkAt(t, A);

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
      {/* heat light: warms the plank around the nail as it heats up */}
      <pointLight position={[NAIL_A.x, headY, NAIL_A.z + 0.6]} intensity={glowV * 2.5} color="#FF6A00" distance={4} decay={2} />

      {/* Room: deep slate-teal plaster wall + skirting + wood floor + window */}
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
      {/* workbench */}
      <mesh position={[0, 0.6, 1.4]} receiveShadow>
        <boxGeometry args={[16, 1.2, 4.0]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* the demo plank on the bench */}
      <mesh position={[0, 1.35, 1.3]} receiveShadow>
        <boxGeometry args={[7.2, 0.3, 1.2]} />
        <meshStandardMaterial map={wood} roughness={0.65} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <ContactShadows
        position={[0, 1.52, 1.3]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* The hammer + the two nails + the thermometer */}
      <Hammer pivot={pivot} />
      <NailA t={t} A={A} />
      <NailB />
      <Thermometer t={t} A={A} />

      {/* Heat glow sprite around the hot nail head */}
      {glowV > 0.01 && (
        <sprite position={[NAIL_A.x, headY, NAIL_A.z]} scale={[0.8 + glowV * 1.2, 0.8 + glowV * 1.2, 1]}>
          <spriteMaterial map={glow} color={C.nailGlow} transparent opacity={0.45 * glowV} depthWrite={false} />
        </sprite>
      )}

      {/* Heat particles + impact sparks (both MOVE — Rule 14) */}
      <HeatParticles t={t} A={A} />
      <HitSparks t={t} A={A} />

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
    { t0: A.number_w, t1: A.number_end, id: "number-4184" },
    { t0: A.energy_w, t1: A.energy_end, id: "pill-energy" },
    { t0: A.energy_w, t1: A.energy_end, id: "bars-energy" },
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
  // Energy bars: work drains, heat fills across the energy beat.
  const barP = clamp01((t - A.energy_w) / Math.max(0.01, A.energy_end - A.energy_w));
  const workW = 100 - barP * 75; // 100% -> 25%
  const heatW = 5 + barP * 85; // 5% -> 90%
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
        PAKU DIPUKUL, JADI PANAS
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        SATU PANAS, SATU DINGIN
      </div>

      <div style={{ ...pill, top: 300, fontSize: 40, opacity: op("pill-mech") }}>
        KERJA PALU JADI PANAS
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("number-4184"),
          whiteSpace: "nowrap",
        }}
      >
        4,184 J
      </div>

      <div style={{ ...pill, top: 300, fontSize: 40, opacity: op("pill-energy") }}>
        KERJA = PANAS
      </div>

      {/* Loop-4 fix (f288-v4): bars were at top 950 — exactly where the
          nails sit on screen, so the rows crossed the nail heads. Moved
          to top 720: clear space between the pill (300) and the nails. */}
      <div
        style={{
          position: "absolute", left: "50%", top: 720, transform: "translateX(-50%)",
          width: 640, opacity: op("bars-energy"),
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
          <span style={{ width: 130, fontSize: 30, fontWeight: 800, color: "#FFFFFF", textShadow: "0 2px 6px rgba(0,0,0,0.8)" }}>KERJA</span>
          <div style={{ flex: 1, height: 34, backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 17, overflow: "hidden" }}>
            <div style={{ width: `${workW}%`, height: "100%", backgroundColor: C.amber, borderRadius: 17 }} />
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ width: 130, fontSize: 30, fontWeight: 800, color: "#FFFFFF", textShadow: "0 2px 6px rgba(0,0,0,0.8)" }}>PANAS</span>
          <div style={{ flex: 1, height: 34, backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 17, overflow: "hidden" }}>
            <div style={{ width: `${heatW}%`, height: "100%", backgroundColor: C.nailHot, borderRadius: 17 }} />
          </div>
        </div>
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        PALU atau PAKU?
      </div>
    </>
  );
};

export const P30: React.FC<P30Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 3.4, 14.5] }}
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
