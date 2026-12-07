// Part 27 — FULL 3D: a ketchup bottle and a milk bottle tipped the same
// way. The milk pours at once; the ketchup holds — until a tap breaks the
// particle network and the sauce flows (tap too hard and it gushes).
// 1080x1920, 24fps, 23.25s (558 frames). All motion driven by
// useCurrentFrame + words.json anchors (timeline.json). Camera via
// declarative CameraRig (no useFrame), per @remotion/three. Config keeps
// swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - Two bottles on a wooden table, lavender-grey kitchen wall behind.
//   KETCHUP (left, red sauce bottle) vs MILK (right, white bottle).
//   A plate of fries sits in front of the ketchup bottle (the target).
// - Bottle model follows the reference photo reference-ketchup-bottle.jpg
//   (Wikimedia Commons, Heinz Tomato Ketchup Canada front, 2026-02-19):
//   wide body with rounded edges, gently sloping shoulder into a short
//   narrow neck, white screw cap — the CURRENT Heinz squeeze bottle.
//   NOTE: the package §D described a classic glass bottle with a red cap;
//   the fetched reference is the current plastic bottle, so the model
//   follows the PHOTO (Rule 13 judges the model against the photo).
//   The cap sits on the table beside the bottle (open bottle — the demo
//   needs the mouth open, and the cap is visible as a real object).
// - The bottles tip FORWARD (rotation.x) so the mouths swing down over
//   the plate/table: upside-down is rotation.x = PI, the pour tilt is
//   2.44 rad (40 deg from vertical, mouth down-forward over the plate).
// - THE PHYSICS (the whole point): at rest the ketchup is a soft solid —
//   a red meniscus bulges at the mouth and HOLDS (yield stress). A tap
//   breaks the particle network (ghost view: red particles linked in a
//   mesh, shattering on the tap), viscosity falls, sauce flows; a hard
//   tap makes it gush. The milk (ordinary liquid) pours the moment it tips.
// - GAUGE (Rule 16 number event): a small round 3D gauge on a short stand
//   in the GAP between the bottles. Its needle sits BELOW the 45 Pa mark
//   while the narration says "Di bawah empat puluh lima pascal", then
//   sweeps PAST 45 as the number lands. The ONE number (45 Pa) arrives
//   WITH this visual event.
// - HAND: one stylised finger taps the base of the inverted ketchup
//   bottle (the real way people tap a bottle) — gentle tap at the payoff,
//   tap at the network beat, hard tap at the gush.
//
// RULE 13 FIDELITY: the ketchup bottle must read as a KETCHUP BOTTLE
// (wide body + sloping shoulder + short neck + white cap beside it + red
// fill + cream label), never as a generic red cylinder. Verified in local
// stills (full-res + ~360 px, all camera angles incl. broadside) before
// the full render (see package §D + reference-ketchup-bottle.jpg).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26 (do not regress):
// - roughness ~0.3-0.4, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK
//   (bottles are dielectric: metalness 0).
// - Sprites (THREE.Sprite) always face the camera — used for the window glow.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, FPS, guard, type CamOverride, type P27Props, type Timeline } from "./timeline";
import { glowTexture, setupEnv, tileTexture, woodTexture } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; tabletop top y=0, wall at z=-1.2) ----
const KETCHUP = { x: -1.7, z: 0.8 }; // ketchup bottle centre
const MILK = { x: 1.7, z: 0.8 }; // milk bottle centre
const BOTTLE_Y = 2.0; // bottle centre height (bottle half-height ~1.7)
const KETCHUP_H = 3.4; // ketchup bottle height
const KETCHUP_R = 1.05; // ketchup bottle max radius
const MILK_H = 2.6; // milk bottle height
const MILK_R = 0.85; // milk bottle max radius
const PLATE = { x: -1.7, z: 2.2 }; // fries plate centre
const GAUGE = { x: 0, z: -0.2 }; // gauge stand position (Rule 13 loop #2:
// a full-size gauge at x=-2.6/-3.3 could never fit — the ketchup bottle's
// left edge (-2.75) and the frame's left edge (-3.52) leave only 0.77
// units of space. The gauge is now a SMALL tabletop dial (r 0.65) in the
// GAP between the bottles, on a short stand — fully visible in every beat,
// never clipped, never hidden behind a bottle.)
// Pour tilt: rotation.x 2.44 rad (40 deg from vertical, mouth down-forward
// over the plate/table). Upright 0, upside-down PI.
const TILT_POUR = 2.44;
const TILT_GUSH = 2.7;
// Visual payoff tap (hardcoded — the hand taps at 3.0 s, inside the
// contrast beat, while "Dibalik, tetap diam. Susu dibalik, langsung
// tumpah." is spoken; the SFX pop fires at the same time, sfx-events.json).
const TAP1 = 3.0;
const TAP2 = 13.1; // network tap (network_w 12.82 + ~0.3)
const TAP3 = 17.0; // hard tap (gush_w 16.92 + ~0.1)

// ---- Ketchup bottle profile (lathe): wide body, sloping shoulder,
// short narrow neck — from reference-ketchup-bottle.jpg (Heinz 1L).
// r(y) profile points, y in [0, 3.4].
function ketchupProfilePoints(): THREE.Vector2[] {
  const pts: [number, number][] = [
    [0.01, 0.0], [0.55, 0.02], [0.85, 0.12], [1.0, 0.35], [1.05, 0.8],
    [1.05, 2.0], [1.0, 2.3], [0.85, 2.6], [0.6, 2.85], [0.42, 3.05],
    [0.4, 3.3], [0.42, 3.4],
  ];
  return pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
}

// ---- Milk bottle profile (lathe): white cylinder, short neck.
function milkProfilePoints(): THREE.Vector2[] {
  const pts: [number, number][] = [
    [0.01, 0.0], [0.5, 0.02], [0.78, 0.1], [0.85, 0.3], [0.85, 1.8],
    [0.8, 2.0], [0.55, 2.2], [0.38, 2.35], [0.36, 2.55], [0.38, 2.6],
  ];
  return pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
}

// ---- Tap jiggle: the ketchup bottle shudders when the finger taps it.
// Impulse at each tap time, decaying sine (visible shake, no drift).
const jiggle = (t: number, tap: number): number => {
  const d = t - tap;
  if (d < 0 || d > 0.6) return 0;
  return 0.05 * Math.sin(d * 42) * Math.exp(-d * 7);
};

// ---- Finger (capsule pointing down, tip = origin) — P26 pattern.
// The finger taps the BASE of the inverted ketchup bottle (the real way
// people tap a bottle). It must not cast shadows (P26 fix loop #1).
const Finger: React.FC<{ x: number; z: number; tipY: number; tilt: number }> = ({ x, z, tipY, tilt }) => (
  <group position={[x, tipY, z]} rotation={[0, 0, tilt]}>
    <mesh position={[0, 0, 0]} castShadow={false}>
      <sphereGeometry args={[0.28, 20, 20]} />
      <meshStandardMaterial color={C.fingerSkin} roughness={0.55} metalness={0} />
    </mesh>
    <mesh position={[0, 0.95, 0]} castShadow={false}>
      <cylinderGeometry args={[0.26, 0.28, 1.5, 20]} />
      <meshStandardMaterial color={C.fingerSkin} roughness={0.55} metalness={0} />
    </mesh>
    <mesh position={[0, 1.75, 0]} castShadow={false}>
      <sphereGeometry args={[0.27, 20, 20]} />
      <meshStandardMaterial color={C.fingerShade} roughness={0.6} metalness={0} />
    </mesh>
  </group>
);

// ---- Particle network (ghost view inside the ketchup bottle) ----
// 14 red particles in a rough lattice + links between neighbours.
// `shatter` 0 -> 1: links fade out, particles scatter. Deterministic
// pseudo-random directions (mulberry32, seed 2706).
const NET_PARTICLES: { p: [number, number, number]; d: [number, number, number] }[] = (() => {
  let seed = 2706;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pts: { p: [number, number, number]; d: [number, number, number] }[] = [];
  // lattice: 3 rings (y 0.7 / 1.4 / 2.1) x 4-5 particles each, radius < 0.7
  const rings: [number, number][] = [[0.7, 5], [1.4, 5], [2.1, 4]];
  for (const [y, count] of rings) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + y;
      const r = 0.45 + rnd() * 0.2;
      pts.push({
        p: [Math.cos(a) * r, y + (rnd() - 0.5) * 0.2, Math.sin(a) * r],
        d: [rnd() - 0.5, rnd() * 0.6 - 0.1, rnd() - 0.5],
      });
    }
  }
  return pts;
})();
// Links: each particle to the next one in its row + to the particle above.
const NET_LINKS: [number, number][] = (() => {
  const links: [number, number][] = [];
  const ringOf = (i: number) => (i < 5 ? 0 : i < 10 ? 1 : 2);
  const ringStart = [0, 5, 10];
  const ringCount = [5, 5, 4];
  for (let i = 0; i < NET_PARTICLES.length; i++) {
    const r = ringOf(i);
    const next = ringStart[r] + ((i - ringStart[r] + 1) % ringCount[r]);
    links.push([i, next]);
    if (r < 2) links.push([i, ringStart[r + 1] + ((i - ringStart[r]) % ringCount[r + 1])]);
  }
  return links;
})();

const Network: React.FC<{ shatter: number }> = ({ shatter }) => {
  const linkGeo = useMemo(() => {
    // One unit cylinder per link, positioned/rotated via the mesh transform
    // (each link is a separate mesh below).
    return new THREE.CylinderGeometry(0.025, 0.025, 1, 6);
  }, []);
  return (
    <group>
      {/* links */}
      {NET_LINKS.map(([a, b], i) => {
        const pa = NET_PARTICLES[a].p;
        const pb = NET_PARTICLES[b].p;
        const dx = pb[0] - pa[0], dy = pb[1] - pa[1], dz = pb[2] - pa[2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const mid: [number, number, number] = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2];
        // orient the unit cylinder along the link direction
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(dx / len, dy / len, dz / len).normalize(),
        );
        return (
          <mesh
            key={i}
            geometry={linkGeo}
            position={mid}
            quaternion={quat}
            scale={[1, len, 1]}
          >
            <meshStandardMaterial color={C.ketchupBright} roughness={0.4} metalness={0}
              transparent opacity={0.85 * (1 - shatter)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* particles */}
      {NET_PARTICLES.map((pt, i) => {
        const s = shatter;
        const pos: [number, number, number] = [
          pt.p[0] + pt.d[0] * s * 0.55,
          pt.p[1] + pt.d[1] * s * 0.55,
          pt.p[2] + pt.d[2] * s * 0.55,
        ];
        return (
          <mesh key={i} position={pos} castShadow={false}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial color={C.ketchupBright} roughness={0.3} metalness={0}
              emissive={C.ketchupDeep} emissiveIntensity={0.35} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- One bottle: lathe body + label band + mouth opening + streams ----
// `tilt` = rotation.x (0 upright, PI upside-down, 2.44 pour tilt).
// `ghost` = 0 (opaque) .. 1 (ghosted, body opacity 0.22, network visible).
// Streams are children of the bottle group so they follow the tilt:
// the stream extends from the mouth along local +Y (which points
// down-forward when the bottle is tipped).
const Bottle: React.FC<{
  kind: "ketchup" | "milk";
  x: number; z: number; tilt: number; ghost: number;
  meniscus: number; // 0..1 visibility of the held sauce bulge at the mouth
  stream: number; // 0..1 stream length factor (0 = no stream)
  streamR: number; // stream radius
  streamColor: string;
  geo: THREE.BufferGeometry;
  t: number;
}> = ({ kind, x, z, tilt, ghost, meniscus, stream, streamR, streamColor, geo, t }) => {
  const isK = kind === "ketchup";
  const H = isK ? KETCHUP_H : MILK_H;
  const bodyOp = 1 - 0.85 * ghost; // Rule 13 loop #1: ghosted body 0.15 so
  // the particle network dominates the cutaway instead of a pink blob
  const bodyMat = isK ? (
    <meshStandardMaterial color={C.ketchupRed} roughness={0.3} metalness={0} envMapIntensity={0.4} transparent opacity={bodyOp} depthWrite={bodyOp > 0.99} />
  ) : (
    <meshStandardMaterial color={C.milkWhite} roughness={0.4} metalness={0} envMapIntensity={0.4} transparent opacity={bodyOp} depthWrite={bodyOp > 0.99} />
  );
  // Label band: cream cylinder segment around the body + red tomato dot
  // (ketchup) / pale blue band (milk). Fades with the ghost. Rule 13
  // loop #1: the band was 0.95 tall and read as a striped vase — the
  // reference bottle is mostly RED with a front label, so the band is
  // shorter (0.65) and lower, letting the red body dominate.
  const labelY = isK ? 1.3 : 1.0;
  const labelH = isK ? 0.65 : 0.55;
  const labelR = (isK ? KETCHUP_R : MILK_R) + 0.015;
  return (
    <group position={[x, BOTTLE_Y, z]} rotation={[tilt, 0, 0]}>
      {/* body (lathe is built base y=0 .. top y=H; centre it on the group) */}
      <mesh position={[0, -H / 2, 0]} geometry={geo} castShadow receiveShadow>
        {bodyMat}
      </mesh>
      {/* mouth opening: dark disc at the top (the bottle is open) */}
      <mesh position={[0, H / 2 - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[isK ? 0.36 : 0.3, 24]} />
        <meshStandardMaterial color={isK ? C.ketchupDeep : "#8A8378"} roughness={0.6} metalness={0} transparent opacity={bodyOp} />
      </mesh>
      {/* label band */}
      <mesh position={[0, labelY - H / 2, 0]}>
        <cylinderGeometry args={[labelR, labelR, labelH, 32, 1, true]} />
        <meshStandardMaterial color={isK ? C.labelCream : "#DCE8F2"} roughness={0.5} metalness={0} transparent opacity={bodyOp} side={THREE.DoubleSide} />
      </mesh>
      {/* tomato dot on the ketchup label */}
      {isK && (
        <mesh position={[0, labelY - H / 2, labelR + 0.005]}>
          <circleGeometry args={[0.28, 24]} />
          <meshStandardMaterial color={C.ketchupBright} roughness={0.4} metalness={0} transparent opacity={bodyOp} />
        </mesh>
      )}
      {/* meniscus: the held sauce bulge at the mouth (yield stress demo) */}
      {isK && meniscus > 0.01 && (
        <mesh position={[0, H / 2 + 0.1, 0]} scale={[1, 0.6 + 0.08 * Math.sin(t * 8), 1]}>
          <sphereGeometry args={[0.3 * meniscus, 20, 20]} />
          <meshStandardMaterial color={C.ketchupBright} roughness={0.15} metalness={0} transparent opacity={0.95 * meniscus} />
        </mesh>
      )}
      {/* stream from the mouth (child of the bottle: follows the tilt) */}
      {stream > 0.01 && (
        <mesh position={[0, H / 2 + (0.7 * stream) / 2, 0]} scale={[1, stream, 1]}>
          <cylinderGeometry args={[streamR, streamR * 1.15, 0.7, 16]} />
          <meshStandardMaterial color={streamColor} roughness={0.15} metalness={0} transparent opacity={0.95} />
        </mesh>
      )}
    </group>
  );
};

// ---- 3D gauge (Rule 16 number event) ----
// Round dial on a stand, face toward the camera. Needle angle theta:
// rest -0.9 (below the 45 mark), past-45 +0.5. Dial spans theta -1.2
// (value 0) .. +0.9 (value 60); 45 Pa sits at theta +0.375.
const GAUGE_TICKS = [21, 41, 61, 81, 101, 121, 141]; // degrees (face plane)
const Gauge: React.FC<{ needle: number }> = ({ needle }) => {
  return (
    <group position={[GAUGE.x, 0, GAUGE.z]}>
      {/* stand: base disc + stem (short — the dial sits low in the gap) */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.35, 0.42, 0.08, 24]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.65, 12]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      {/* dial body: cylinder with its axis along Z (face toward camera) */}
      <group position={[0, 1.3, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.65, 0.65, 0.14, 40]} />
          <meshStandardMaterial color={C.wallDeep} roughness={0.5} metalness={0} />
        </mesh>
        {/* face */}
        <mesh position={[0, 0, 0.08]}>
          <circleGeometry args={[0.58, 40]} />
          <meshStandardMaterial color={C.gaugeFace} roughness={0.5} metalness={0} />
        </mesh>
        {/* rim */}
        <mesh position={[0, 0, 0.08]}>
          <torusGeometry args={[0.61, 0.035, 12, 48]} />
          <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0} />
        </mesh>
        {/* ticks (face plane, phi measured from +X, CCW) */}
        {GAUGE_TICKS.map((deg) => {
          const phi = (deg * Math.PI) / 180;
          const is45 = deg === 121;
          return (
            <mesh
              key={deg}
              position={[Math.cos(phi) * 0.5, Math.sin(phi) * 0.5, 0.1]}
              rotation={[0, 0, phi - Math.PI / 2]}
            >
              <boxGeometry args={[0.035, is45 ? 0.18 : 0.12, 0.02]} />
              <meshStandardMaterial color={is45 ? C.gaugeRed : C.ink} roughness={0.5} metalness={0} />
            </mesh>
          );
        })}
        {/* red zone arc: needle angles +0.375..+0.9 map to face phi 111..141 deg */}
        <mesh position={[0, 0, 0.1]} rotation={[0, 0, (111 * Math.PI) / 180]}>
          <torusGeometry args={[0.55, 0.03, 8, 24, (30 * Math.PI) / 180]} />
          <meshStandardMaterial color={C.gaugeRed} roughness={0.5} metalness={0} />
        </mesh>
        {/* needle (thin box along +Y, rotated by theta). Single-ended:
            the box is offset +0.22 inside the rotated group so it extends
            from -0.08 to +0.52 from the hub — the pointer direction is
            unambiguous. Rule 13 loop #1: the centred bar read the same
            pointing either way, so the sweep past 45 was invisible. */}
        <group position={[0, 0, 0.12]} rotation={[0, 0, needle]}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.06, 0.6, 0.02]} />
            <meshStandardMaterial color={C.gaugeRed} roughness={0.4} metalness={0} />
          </mesh>
        </group>
        {/* hub */}
        <mesh position={[0, 0, 0.13]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
          <meshStandardMaterial color={C.ink} roughness={0.5} metalness={0} />
        </mesh>
      </group>
    </group>
  );
};

// ---- Fries plate: white plate + golden fries pile ----
// The pile jiggles when a blob lands on it (splat impacts at TAP1/TAP3).
const Fries: React.FC<{ t: number }> = ({ t }) => {
  const fries = useMemo(() => {
    let seed = 2709;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t2 = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2;
      return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: 11 }, (_, i) => ({
      x: (rnd() - 0.5) * 1.9,
      z: (rnd() - 0.5) * 1.1,
      y: 0.18 + rnd() * 0.12,
      rotY: rnd() * Math.PI,
      rotZ: (rnd() - 0.5) * 0.35,
      len: 1.0 + rnd() * 0.5,
    }));
  }, []);
  // splat jiggle: bounce decaying after each tap
  const jig = (tap: number) => {
    const d = t - tap;
    if (d < 0 || d > 0.5) return 0;
    return 0.06 * Math.sin(d * 36) * Math.exp(-d * 8);
  };
  const bounce = jig(TAP1) + jig(TAP3);
  return (
    <group position={[PLATE.x, 0, PLATE.z]}>
      {/* plate */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.6, 1.3, 0.12, 32]} />
        <meshStandardMaterial color={C.plateWhite} roughness={0.35} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* fries pile (bounces on splat) */}
      <group position={[0, bounce, 0]}>
        {fries.map((f, i) => (
          <mesh key={i} position={[f.x, f.y, f.z]} rotation={[0, f.rotY, f.rotZ]} castShadow>
            <boxGeometry args={[0.2, 0.2, f.len]} />
            <meshStandardMaterial color={i % 3 === 0 ? C.friesDeep : C.friesGold} roughness={0.55} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-bottle shot
// through the hook (the paradox, both tipped), favour the ketchup bottle
// as it gushes, pull back for the explain re-tip, favour the ketchup
// bottle + the gauge (lookX -0.2) for the number beat, favour the ketchup
// bottle for the network cutaway + gush, pull back for the transition +
// CTA, and land EXACTLY on the opening pose at 23.25 s (micro-loop: frame 0 == last
// frame in camera pose + composition; the bottles' states differ by
// design — the ketchup has flowed, the milk has poured — the flow IS the
// story, see package §B / P25-P26 precedent).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.contrast_w, A.contrast_end, A.explain_w, A.explain_end, A.gauge_w, A.gauge_end, A.network_w, A.network_end, A.gush_w, A.gush_end, A.trans_w, A.trans_end, A.cta_w, 23.25];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.06, -0.06, -0.04, -0.04, -0.05, -0.05, -0.05, -0.05, -0.04, -0.04, -0.04, -0.04, -0.05, -0.05, -0.06, -0.06]);
  const dist = cam
    ? (cam.dist ?? 15.0)
    : interpolate(t, K, [17.5, 17.5, 16, 16, 17.5, 17.5, 15.5, 15.5, 15.5, 15.5, 15.5, 15.5, 16.5, 16.5, 17.5, 17.5]);
  // Rule 13 loop #1: dist was 15/13.5 — the bottles (±1.7, edges ±2.75)
  // exactly filled the ~2.77 half-width, so the milk bottle was cropped
  // at the right edge in every still. 17.5/15.5 gives ~0.8 margin.
  const y = cam
    ? (cam.y ?? 2.6)
    : interpolate(t, K, [2.6, 2.6, 2.5, 2.5, 2.6, 2.6, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2.6, 2.6, 2.6, 2.6]);
  const lookY = cam
    ? (cam.lookY ?? 0.85)
    : interpolate(t, K, [0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 1.0, 1.0, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0, 0, -0.3, -0.3, 0, 0, -0.2, -0.2, -0.4, -0.4, -0.3, -0.3, 0, 0, 0, 0]);
  // Rule 13 loop #1: gauge-beat lookX was -1.0 — it pushed the milk
  // bottle out of frame right while the gauge was still clipped left.
  // Loop #2: the gauge now sits between the bottles (x=0), so the
  // gauge beat only needs a slight -0.2 favour toward the ketchup bottle.
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(lookX, lookY, 0);
  return null;
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);

  const wood = woodTexture();
  const glow = glowTexture();
  const ketchupGeo = useMemo(() => new THREE.LatheGeometry(ketchupProfilePoints(), 48), []);
  const milkGeo = useMemo(() => new THREE.LatheGeometry(milkProfilePoints(), 48), []);

  // ---- Bottle tilts (rotation.x keyframes over the anchors) ----
  // Ketchup: tipped 2.44 through hook+contrast (gushes at the tap) ->
  // upright 0 for the explain reset -> tipped 2.44 for the explain demo ->
  // upright 0 for the gauge beat (held until network_w) -> tipped 2.44
  // for the network cutaway -> steeper 2.7 for the gush -> upright 0 for
  // trans+CTA (opening pose).
  const tiltK = interpolate(t,
    [0, A.contrast_end, A.contrast_end + 0.6, A.explain_w + 0.5, A.explain_w + 1.1, A.explain_end, A.gauge_w + 0.3, A.network_w, A.network_w + 0.4, A.network_end, A.gush_w + 0.3, A.gush_end, A.trans_w + 0.3, 23.25],
    [TILT_POUR, TILT_POUR, 0, 0, TILT_POUR, TILT_POUR, 0, 0, TILT_POUR, TILT_POUR, TILT_GUSH, TILT_GUSH, 0, 0]);
  // Milk: tipped 2.44 through hook+contrast (pouring) -> upright 0 ->
  // tipped 2.44 for the explain demo (pouring) -> upright 0 to the end.
  const tiltM = interpolate(t,
    [0, A.contrast_end, A.contrast_end + 0.6, A.explain_w + 0.5, A.explain_w + 1.1, A.explain_end, A.gauge_w + 0.3, 23.25],
    [TILT_POUR, TILT_POUR, 0, 0, TILT_POUR, TILT_POUR, 0, 0]);
  // Tap jiggle on the ketchup bottle (visible shake at each tap).
  const tiltKj = tiltK + jiggle(t, TAP1) + jiggle(t, TAP2) + jiggle(t, TAP3);

  // ---- Ghost cutaway envelope (0 = opaque, 1 = ghosted) ----
  const ghostK = clamp01(sstep((t - A.network_w) / 0.4) - sstep((t - (A.network_end - 0.4)) / 0.4));
  // Network shatter: 0 before the network tap, 1 after (links break).
  const shatter = sstep((t - TAP2) / 0.35);

  // ---- Meniscus (held sauce bulge): visible while the ketchup holds
  // (hook through the payoff tap), gone once it flows.
  const meniscus = 1 - sstep((t - TAP1) / 0.25);

  // ---- Streams ----
  // Milk: pours during the hook+contrast (0.5-contrast_end) and the
  // explain demo (explain_w+1.1 to explain_end). Smooth in/out 0.4 s.
  const milkStream = clamp01(
    sstep((t - 0.5) / 0.4) - sstep((t - A.contrast_end) / 0.4)
    + sstep((t - (A.explain_w + 1.1)) / 0.4) - sstep((t - A.explain_end) / 0.4),
  );
  // Ketchup payoff gush: tap 1 -> contrast_end (thick stream).
  const gushStream = sstep((t - TAP1) / 0.2) * (1 - sstep((t - A.contrast_end) / 0.4));
  // Ketchup network stream: tap 2 -> network_end (thin, smooth stream).
  const netStream = sstep((t - TAP2) / 0.3) * (1 - sstep((t - A.network_end) / 0.4));
  // Ketchup hard gush: tap 3 -> gush_end (thickest stream).
  const hardStream = sstep((t - TAP3) / 0.15) * (1 - sstep((t - A.gush_end) / 0.4));
  // One stream mesh per beat (they share the mouth; only one is visible
  // at a time — the thickest active one wins by envelope).
  const kStream = Math.max(gushStream, netStream, hardStream);
  const kStreamR = hardStream > 0.01 ? 0.22 : netStream > 0.01 ? 0.1 : 0.16;

  // ---- Milk pool on the table (grows while the milk pours) ----
  const poolR = 0.55 * sstep((t - 0.5) / (A.contrast_end - 0.5))
    + 0.2 * sstep((t - (A.explain_w + 1.1)) / (A.explain_end - A.explain_w - 1.1));
  // ---- Ketchup blob on the fries (grows at each flow) ----
  // Rule 13 loop #1: max was 1.5 (0.8+0.2+0.5) — the blob swallowed the
  // whole plate and buried the fries (f557). Max is now 1.0 so the fries
  // stay visible around the sauce.
  const blobS = 0.6 * sstep((t - TAP1) / (A.contrast_end - TAP1))
    + 0.15 * sstep((t - TAP2) / (A.network_end - TAP2))
    + 0.25 * sstep((t - TAP3) / (A.gush_end - TAP3));
  // Splat disc: appears at the hard tap, spreads on the fries.
  const splat = sstep((t - TAP3) / 0.3);

  // ---- Gauge needle: below 45 until the number words (tokens 23-25,
  // ~9.3-10.9 s), then sweeps past 45 and holds.
  const needle = interpolate(t, [A.gauge_w, A.gauge_w + 0.25, 10.9, A.gauge_end],
    [-0.9, -0.9, 0.5, 0.5]);

  // ---- Finger: rest above the frame (y 7.5), descend to tap the bottle
  // base (tip y 3.3, the base top when the bottle is tipped 2.44),
  // hold briefly, lift. Three taps: payoff (3.0), network (13.1), gush (17.0).
  // Rule 13 loop #1: the base top moves with the tilt — at the gush tilt
  // 2.7 it sits at (-1.7, 3.53, 0.07), not (-1.7, 3.29, -0.29) — so the
  // finger's z and the hard tap's depth track the tilt, or the tip sinks
  // into the bottle (f408) / hovers behind it.
  const fingerZ = interpolate(t, [0, 16.7, 17.0, 23.25], [-0.29, -0.29, 0.07, 0.07]);
  const tapY = (tap: number, down: number, up: number, depth: number): number => {
    const d = sstep((t - (tap - down)) / down);
    const u = sstep((t - (tap + 0.1)) / up);
    return 7.5 - (7.5 - depth) * d * (1 - u);
  };
  const fingerY = Math.min(
    tapY(TAP1, 0.5, 0.5, 3.3),
    tapY(TAP2, 0.4, 0.5, 3.3),
    tapY(TAP3, 0.3, 0.6, 3.5),
  );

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
      {/* soft warm point in front of the table: bottle sheen + face light */}
      <pointLight position={[0, 3, 7]} intensity={3} color="#FFE8C0" distance={14} decay={2} />

      {/* Kitchen context (Bos rule 5 Dec 10:38 — educational content must
          NEVER sit on a plain black/dark void). Lavender-grey plaster wall +
          a bright window (daylight, upper left) + warm wood table. */}
      <mesh position={[0, 1.5, -1.35]} receiveShadow>
        <boxGeometry args={[30, 10, 0.3]} />
        <meshStandardMaterial color={C.bg} roughness={0.95} metalness={0} />
      </mesh>
      {/* window: bright warm pane + glow (left of the wall — P26 fix: the
          pane sits 0.08 IN FRONT of the frame's front face, no z-fighting) */}
      <mesh position={[-3.0, 3.4, -1.10]} receiveShadow={false}>
        <boxGeometry args={[2.6, 3.0, 0.08]} />
        <meshBasicMaterial color={C.windowWarm} />
      </mesh>
      <mesh position={[-3.0, 3.4, -1.16]} receiveShadow={false}>
        <boxGeometry args={[2.9, 3.3, 0.04]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      <sprite position={[-3.0, 3.4, -0.85]} scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={glow} color={C.windowWarm} transparent opacity={0.28} depthWrite={false} />
      </sprite>
      {/* cream tile backsplash band behind the table */}
      <mesh position={[0, 1.9, -1.18]} receiveShadow>
        <boxGeometry args={[14, 1.4, 0.06]} />
        <meshStandardMaterial map={tileTexture()} roughness={0.4} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* table slab (wood) + cabinet block below */}
      <mesh position={[0, -0.06, 4.8]} receiveShadow>
        <boxGeometry args={[14, 0.12, 12.0]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[0, -1.81, 4.8]} receiveShadow>
        <boxGeometry args={[14, 3.5, 12.0]} />
        <meshStandardMaterial color={C.wallDark} roughness={0.6} metalness={0} envMapIntensity={0.3} />
      </mesh>
      <ContactShadows
        position={[0, 0.02, 0.8]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* The two bottles */}
      <Bottle kind="ketchup" x={KETCHUP.x} z={KETCHUP.z} tilt={tiltKj} ghost={ghostK}
        meniscus={meniscus} stream={kStream} streamR={kStreamR} streamColor={C.ketchupBright}
        geo={ketchupGeo} t={t} />
      {/* ghost network (child of the ketchup bottle — same tilt) */}
      {ghostK > 0.01 && (
        <group position={[KETCHUP.x, BOTTLE_Y, KETCHUP.z]} rotation={[tiltKj, 0, 0]}>
          <group position={[0, -KETCHUP_H / 2, 0]}>
            <Network shatter={shatter} />
          </group>
        </group>
      )}
      <Bottle kind="milk" x={MILK.x} z={MILK.z} tilt={tiltM} ghost={0}
        meniscus={0} stream={milkStream} streamR={0.09} streamColor={C.milkWhite}
        geo={milkGeo} t={t} />

      {/* Caps on the table (open bottles — caps removed, visible objects).
          Rule 13 loop #1: caps were at x=±3.1, outside the frame entirely. */}
      <mesh position={[-2.55, 0.22, 1.9]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.5, 24]} />
        <meshStandardMaterial color={C.capWhite} roughness={0.4} metalness={0} />
      </mesh>
      <mesh position={[2.55, 0.2, 1.9]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.45, 24]} />
        <meshStandardMaterial color={C.capWhite} roughness={0.4} metalness={0} />
      </mesh>

      {/* Milk pool on the table (grows while the milk pours) */}
      {poolR > 0.01 && (
        <mesh position={[MILK.x, 0.03, 1.9]} receiveShadow>
          <cylinderGeometry args={[poolR, poolR * 1.05, 0.06, 32]} />
          <meshStandardMaterial color={C.milkWhite} roughness={0.2} metalness={0} transparent opacity={0.95} />
        </mesh>
      )}

      {/* Fries plate + ketchup blob + splat */}
      <Fries t={t} />
      {blobS > 0.01 && (
        <mesh position={[PLATE.x, 0.22, 1.9]} scale={[blobS, blobS * 0.45, blobS]}>
          <sphereGeometry args={[0.85, 24, 24]} />
          <meshStandardMaterial color={C.ketchupRed} roughness={0.2} metalness={0} />
        </mesh>
      )}
      {splat > 0.01 && (
        <mesh position={[PLATE.x, 0.14, 1.9]} scale={[splat, 1, splat]}>
          <cylinderGeometry args={[1.0, 1.05, 0.05, 32]} />
          <meshStandardMaterial color={C.ketchupDeep} roughness={0.25} metalness={0} transparent opacity={0.9 * splat} />
        </mesh>
      )}

      {/* 3D gauge (Rule 16 number event) */}
      <Gauge needle={needle} />

      {/* Finger (taps the ketchup bottle base) */}
      <Finger x={KETCHUP.x} z={fingerZ} tipY={fingerY} tilt={0.15} />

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
    { t0: A.hook_start, t1: A.contrast_w, id: "labels-hook" },
    { t0: A.hook_start, t1: A.explain_end, id: "tag-saus" },
    { t0: A.hook_start, t1: A.explain_end, id: "tag-susu" },
    { t0: 3.0, t1: A.contrast_end, id: "pill-payoff" },
    { t0: A.explain_w, t1: A.explain_end, id: "pill-explain" },
    { t0: A.gauge_w, t1: A.gauge_end, id: "gauge-45" },
    { t0: A.network_w, t1: A.network_end, id: "pill-network" },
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
    top: 780,
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 34,
    borderRadius: 30,
    padding: "10px 22px",
    whiteSpace: "nowrap",
    boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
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
        DIBALIK, TETAP DIAM
      </div>

      <div style={{ ...tag, left: 170, backgroundColor: C.ketchupRed, color: "#FFFFFF", opacity: op("tag-saus") }}>
        SAUS TOMAT
      </div>
      <div style={{ ...tag, left: 740, backgroundColor: C.pillWhite, color: C.ink, opacity: op("tag-susu") }}>
        SUSU
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        DIKETUK, LANGSUNG MUNCRAT
      </div>

      <div style={{ ...pill, top: 300, fontSize: 40, opacity: op("pill-explain") }}>
        SUSU NGALIR, SAUS DIAM
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 72, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("gauge-45"),
          whiteSpace: "nowrap",
        }}
      >
        45 Pa
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-network") }}>
        JARINGAN PECAH, SAUS ENCER
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        DIAM atau MUNCRAT?
      </div>
    </>
  );
};

export const P27: React.FC<P27Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 2.6, 15.0] }}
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
