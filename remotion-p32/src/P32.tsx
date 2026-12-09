// Part 32 — FULL 3D: a metal spoon and a wooden spoon lie side by side
// on a kitchen table at the SAME temperature — yet the metal one feels
// cold. Heat flows out of the warm hand-glow into both spoons: fast blue
// arrows race the whole length of the steel spoon (its bowl turns blue),
// slow amber arrows die halfway along the wooden spoon. Two identical
// thermometers prove the same temperature; two bars prove the 126x ratio.
// 1080x1920, 24fps, duration follows the locked take via timeline.json.
// All motion driven by useCurrentFrame + words.json anchors. Camera via
// declarative CameraRig (no useFrame), per @remotion/three. Config keeps
// swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - A kitchen: warm caramel-brown plaster wall (#8A5A33) + skirting +
//   wood floor boards running into the distance + a wooden table (the
//   demo surface) + a warm window upper-left.
// - SPOONS (heroes): from reference-spoon-metal.jpg (Wikimedia Commons,
//   stainless tablespoon, CC BY 4.0) + reference-spoon-wood.jpg (wooden
//   spoons, CC BY 2.5): a REAL tablespoon = oval shallow bowl + narrow
//   neck + long flat handle. Built as an extruded top-view silhouette
//   (THREE.Shape + ExtrudeGeometry, bevelled) so the outline reads from
//   above AND the side — NOT a capsule, NOT a ladle (no deep cup), NOT
//   a fork (no tines). Metal spoon: steel (metalness 0.9 + env map, or
//   it renders black — P19 lesson). Wooden spoon: wood colour, roughness
//   0.75, metalness 0.
// - NO HANDS (P29 v3 lesson — procedural hands failed twice): NO hand,
//   arm, sleeve or finger appears in ANY frame. The hand's warmth is a
//   warm glow patch at each handle end (the heat SOURCE); the spoons
//   move nothing by themselves — the heat arrows do the moving.
// - HEAT ARROWS: small cones travelling handle -> bowl along each spoon.
//   Metal: 6 fast blue arrows, whole length, continuous. Wood: 2 slow
//   amber arrows that fade out halfway. They MOVE — Rule 14.
// - THERMOMETERS: two identical glass-tube thermometers standing behind
//   the spoons, columns at EQUAL height, NO digits (the one number in
//   this video is 126x — a "25C" label would be a second number).
// - BARS (number beat): two horizontal bars — steel fills the width,
//   wood is a sliver (126:1) — with the big "126x LEBIH CEPAT" text.
//   The ONE number arrives WITH the bars (Rule 16).
//
// RULE 13 FIDELITY: both spoons must read as TABLESPOONS (oval bowl +
// neck + flat handle) from the front-side camera AND broadside.
// Verified in local stills (full-res + ~360 px, all camera angles)
// before the full render (see package §D).
//
// MATERIAL LESSONS from P19/P21/P23/P24/P25/P26/P27/P29/P30/P31:
// - roughness ~0.3-0.85, bright base colour, ambient >= 0.5, key >= 1.6,
//   env map via setupEnv — high metalness with no env map renders BLACK.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, DURATION_S, FPS, guard, type CamOverride, type P32Props, type Timeline } from "./timeline";
import { glowTexture, plasterTexture, setupEnv, woodTexture } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21/P24/P25/P26/P27/P29/P30/P31 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; floor y=0, wall at z=-1.35, table top y=1.6) ----
const TABLE = { x0: -4.5, x1: 4.5, z0: -1.0, z1: 3.2, topY: 1.6 };
const SPOON = { metalX: -1.35, woodX: 1.35, z: 0.6 };
const THERMO = { y: 2.55, z: -0.55, tubeR: 0.09, colH: 0.85 };

// ---- Spoon silhouette (top view, shape plane XY; bowl at +Y) ----
// Bowl: ellipse rx 0.50 / ry 0.72 centred y=1.15. Neck tapers from the
// bowl to the handle (width 0.30 at y=0.35 -> 0.34 at the grip). Handle:
// rounded rectangle down to y=-1.55 with a semicircular grip end.
// (Fix loop #1: handle slimmed 0.17->0.15 half-width, neck flare
// 0.42->0.38 — the reference tablespoon's handle is ~1/4 bowl width.)
const spoonShape = (): THREE.Shape => {
  const s = new THREE.Shape();
  // start at the handle grip end, go up the left side, around the bowl,
  // down the right side.
  s.moveTo(-0.15, -1.55);
  s.absarc(0, -1.55, 0.15, Math.PI, 0, true); // grip semicircle (bottom)
  s.lineTo(0.15, 0.35);
  s.lineTo(0.38, 0.75); // neck flare into the bowl
  // bowl ellipse: from (0.38, 0.75) around the top to (-0.38, 0.75)
  s.absellipse(0, 1.15, 0.50, 0.72, -0.35, Math.PI + 0.35, false);
  s.lineTo(-0.15, 0.35);
  s.lineTo(-0.15, -1.55);
  return s;
};

const spoonGeometry = (): THREE.ExtrudeGeometry => {
  const geo = new THREE.ExtrudeGeometry(spoonShape(), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geo.computeVertexNormals();
  return geo;
};

// ---- Spoon (one model, two materials — the SAME spoon shape twice) ----
// The mesh lies flat: shape +Y (bowl) -> -Z (far, up-frame), extrude +Z
// becomes +Y (thickness). Bowl hollow suggested by a darker inset
// ellipse disc on the bowl top.
const Spoon: React.FC<{ x: number; metal: boolean; coldTint: number }> = ({ x, metal, coldTint }) => {
  const geo = useMemo(() => spoonGeometry(), []);
  return (
    <group position={[x, TABLE.topY + 0.06, SPOON.z]}>
      <mesh
        castShadow
        receiveShadow
        geometry={geo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.1, 0]}
      >
        {metal ? (
          <meshStandardMaterial color={C.steel} roughness={0.28} metalness={0.9} envMapIntensity={1.1} />
        ) : (
          <meshStandardMaterial color={C.spoonWood} roughness={0.75} metalness={0} envMapIntensity={0.35} />
        )}
      </mesh>
      {/* bowl hollow: darker inset ellipse on the bowl top (local +Y is
          the bowl; after the -90deg X rotation it sits at -Z).
          Fix loop #1: the v1 inset (y=0.14) was BURIED under the extruded
          top surface (mesh top ~0.195) so no hollow was visible — raised
          to 0.21 so it sits above the surface. */}
      <mesh position={[0, 0.21, -1.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 32]} />
        <meshStandardMaterial
          color={metal ? C.steelDark : C.spoonWoodDark}
          roughness={metal ? 0.35 : 0.8}
          metalness={metal ? 0.9 : 0}
          envMapIntensity={metal ? 1.0 : 0.3}
        />
      </mesh>
      {/* cold tint: blue wash over the metal bowl, grows as heat is
          drained (payoff + mechanism beats) — the "feels cold" payoff */}
      {metal && coldTint > 0.01 && (
        <mesh position={[0, 0.24, -1.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.44, 32]} />
          <meshBasicMaterial color={C.coldBlue} transparent opacity={0.6 * coldTint} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

// ---- Heat arrows: cones travelling handle (+z) -> bowl (-z) along a
// spoon. `u` in [0,1] runs handle->bowl; arrows loop with phase t.
// Metal: fast, many, full length. Wood: slow, few, fade out halfway.
const HeatArrows: React.FC<{
  x: number; t: number; op: number; speed: number; count: number; color: string; fadeHalf: boolean;
}> = ({ x, t, op, speed, count, color, fadeHalf }) => {
  if (op <= 0.01) return null;
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const u = ((t * speed + i / count) % 1 + 1) % 1; // 0=handle, 1=bowl
        const z = SPOON.z + 1.45 - u * 2.9; // handle z +1.45 -> bowl z -1.45
        let a = op;
        if (fadeHalf) a *= 1 - sstep((u - 0.3) / 0.25); // wood arrows die halfway
        if (a <= 0.01) return null;
        return (
          // Fix loop #1: v1 cones used rotation [PI,0,0] (pointing DOWN into
          // the table) so from the camera they read as flat triangle
          // stickers. rotation [-PI/2,0,0] lays the cone flat, tip toward
          // the bowl (-z), so it reads as a 3D arrow from above.
          <mesh key={i} position={[x, TABLE.topY + 0.24, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.13, 0.34, 10]} />
            <meshBasicMaterial color={color} transparent opacity={0.9 * a} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Warm glow patch (the hand's warmth at the handle end) + rising
// heat shimmer particles. No hand anywhere — the glow IS the warmth.
const WarmGlow: React.FC<{ x: number; t: number; op: number }> = ({ x, t, op }) => {
  const glow = glowTexture();
  if (op <= 0.01) return null;
  const pulse = 0.85 + 0.15 * Math.sin(t * 2.2);
  return (
    <group>
      <sprite position={[x, TABLE.topY + 0.35, SPOON.z + 1.75]} scale={[1.7 * pulse, 1.7 * pulse, 1]}>
        <spriteMaterial map={glow} color={C.warmGlow} transparent opacity={0.55 * op} depthWrite={false} />
      </sprite>
      {/* rising heat particles above the glow (they MOVE — Rule 14).
          Fix loop #1: v1 particles (5, rise 1.1, drift +-0.35) read as
          yellow dirt specks scattered on the wall — tightened to 3,
          low rise, small drift, faint, so they stay over the handle. */}
      {Array.from({ length: 3 }, (_, i) => {
        const ph = ((t * 0.45 + i / 3) % 1 + 1) % 1;
        return (
          <mesh
            key={i}
            position={[x + 0.15 * Math.sin(t * 1.3 + i * 2.1), TABLE.topY + 0.4 + ph * 0.6, SPOON.z + 1.75]}
          >
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color={C.warmGlow} transparent opacity={0.35 * op * (1 - ph)} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---- Thermometer: glass tube + bulb + red column, NO digits.
// Both columns are the SAME height — the "same temperature" proof.
const Thermometer: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, TABLE.topY, THERMO.z]}>
    {/* bulb */}
    <mesh position={[0, 0.16, 0]} castShadow>
      <sphereGeometry args={[0.16, 20, 20]} />
      <meshStandardMaterial color="#E8B4B8" roughness={0.25} metalness={0} transparent opacity={0.9} />
    </mesh>
    {/* glass tube */}
    <mesh position={[0, 0.16 + THERMO.colH / 2 + 0.35, 0]} castShadow>
      <cylinderGeometry args={[THERMO.tubeR, THERMO.tubeR, THERMO.colH + 0.7, 16]} />
      <meshStandardMaterial color="#DDE8EE" roughness={0.15} metalness={0} transparent opacity={0.55} />
    </mesh>
    {/* red column: bulb + fixed height (equal on both spoons) */}
    <mesh position={[0, 0.16 + THERMO.colH / 2, 0]}>
      <cylinderGeometry args={[0.05, 0.05, THERMO.colH, 10]} />
      <meshStandardMaterial color="#C0392B" roughness={0.4} metalness={0} />
    </mesh>
    <mesh position={[0, 0.16, 0]}>
      <sphereGeometry args={[0.1, 16, 16]} />
      <meshStandardMaterial color="#C0392B" roughness={0.4} metalness={0} />
    </mesh>
    {/* tick marks */}
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[0.1, 0.5 + i * 0.28, 0]}>
        <boxGeometry args={[0.07, 0.02, 0.02]} />
        <meshStandardMaterial color={C.ink} roughness={0.6} metalness={0} />
      </mesh>
    ))}
  </group>
);

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors: hold the wide two-spoon shot
// through the hook (the paradox, both spoons + both thermometers),
// favour the metal spoon for the mechanism beat, pull back for the
// number bars, and land on the opening pose at the end (micro-loop).
// Fix loop #1: v1 camera sat at y=4.4 / dist 15.5 — only ~10 deg above
// the table, so a flat spoon's bowl foreshortened into a wide T-bar /
// mushroom cap (Rule 13 FAIL in stills). v2 raises the camera to ~28
// deg elevation (y=8.0, dist 12.0) so the spoon outline reads true from
// above, like the reference photo, and the spoons fill more of the frame.
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.mech_w, A.mech_end, A.number_w, A.number_end, A.cta_w, A.end_last, DURATION_S];
  // Panel QC round 2 (9 Des 2026): hook 0–2.0 s FROZEN — mean abs diff
  // 0.006–0.015 per 0.5 s, glow pixels byte-identical. Root cause: camera
  // keyframes at t=0 and hook_end were IDENTICAL (angle/dist/y all flat)
  // AND glowOp started at payoff (2.58 s), so nothing in the 3D scene
  // moved during the hook. Fix v3: gentle camera drift ONLY in the
  // 0→hook_end segment (t=0 values differ, hook_end onward UNCHANGED —
  // no regression on later beats) + glow alive from frame 0.
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.06, -0.04, -0.04, -0.04, -0.06, -0.06, -0.03, -0.03, -0.04, -0.04, -0.04]);
  const dist = cam
    ? (cam.dist ?? 12.0)
    : interpolate(t, K, [12.2, 12.0, 11.6, 11.6, 11.5, 11.5, 13.5, 13.5, 12.0, 12.0, 12.0]);
  const y = cam
    ? (cam.y ?? 8.0)
    : interpolate(t, K, [8.1, 8.0, 7.9, 7.9, 7.5, 7.5, 8.5, 8.5, 8.0, 8.0, 8.0]);
  const lookY = cam
    ? (cam.lookY ?? 1.7)
    : interpolate(t, K, [1.7, 1.7, 1.7, 1.7, 1.6, 1.6, 1.7, 1.7, 1.7, 1.7, 1.7]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [0, 0, 0, 0, -0.55, -0.55, 0, 0, 0, 0, 0]);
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
  const arrowsOp = win(t, A.payoff_w, A.end_last);
  const glowOp = win(t, 0, A.end_last); // v3 fix: glow + rising particles alive from frame 0 (Panel QC round 2: hook frozen 0–2.0 s because glowOp started at payoff) — the hand's warmth is the premise of the paradox, same logic as thermoOp from frame 0
  // cold tint grows across payoff + mechanism, holds to the end
  const coldTint = sstep((t - A.payoff_w) / Math.max(0.01, (A.mech_end - A.payoff_w)));
  const thermoOp = win(t, 0, A.number_end); // thermometers from frame 0 (spec §C: hook has two identical thermometers) — Panel QC 9 Dec 2026: absent in hook, only from payoff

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

      {/* Room: caramel plaster wall + skirting + wood floor + window */}
      <mesh position={[0, 4, -1.35]} receiveShadow>
        <boxGeometry args={[30, 10, 0.3]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* skirting board where wall meets floor */}
      <mesh position={[0, 0.18, -1.18]} receiveShadow>
        <boxGeometry args={[30, 0.36, 0.08]} />
        <meshStandardMaterial color={C.skirting} roughness={0.6} metalness={0} />
      </mesh>
      {/* window: sky-blue pane + sun + white crossbar mullions (upper left).
          Fix loop #1: the v1 pane was a blank warm-white slab (C.windowWarm)
          that read as a hole / unfinished board. A real window has sky, a
          sun and mullions. */}
      <mesh position={[-2.8, 5.2, -1.16]} receiveShadow={false}>
        <boxGeometry args={[2.9, 3.3, 0.04]} />
        <meshStandardMaterial color={C.wallDeep} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[-2.8, 5.2, -1.10]} receiveShadow={false}>
        <boxGeometry args={[2.6, 3.0, 0.08]} />
        <meshBasicMaterial color="#8EC8EE" />
      </mesh>
      {/* sun disc in the pane */}
      <mesh position={[-3.3, 5.9, -1.04]} receiveShadow={false}>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color="#FFD76A" />
      </mesh>
      {/* crossbar mullions (vertical + horizontal, white) */}
      <mesh position={[-2.8, 5.2, -1.04]} receiveShadow={false}>
        <boxGeometry args={[0.09, 3.0, 0.02]} />
        <meshBasicMaterial color="#F5F0E6" />
      </mesh>
      <mesh position={[-2.8, 5.2, -1.04]} receiveShadow={false}>
        <boxGeometry args={[2.6, 0.09, 0.02]} />
        <meshBasicMaterial color="#F5F0E6" />
      </mesh>
      <sprite position={[-2.8, 5.2, -0.85]} scale={[5.5, 5.5, 1]}>
        <spriteMaterial map={glow} color={C.windowWarm} transparent opacity={0.28} depthWrite={false} />
      </sprite>
      {/* wood floor (boards running into the distance) */}
      <mesh position={[0, -0.06, 5]} receiveShadow>
        <boxGeometry args={[16, 0.12, 14]} />
        <meshStandardMaterial map={floorWood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      {/* wooden table (the demo surface) */}
      <mesh position={[(TABLE.x0 + TABLE.x1) / 2, TABLE.topY - 0.06, (TABLE.z0 + TABLE.z1) / 2]} receiveShadow>
        <boxGeometry args={[TABLE.x1 - TABLE.x0, 0.12, TABLE.z1 - TABLE.z0]} />
        <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[(TABLE.x0 + TABLE.x1) / 2, TABLE.topY / 2 - 0.12, (TABLE.z0 + TABLE.z1) / 2]} receiveShadow>
        <boxGeometry args={[TABLE.x1 - TABLE.x0, TABLE.topY - 0.12, TABLE.z1 - TABLE.z0]} />
        <meshStandardMaterial color="#6B4A2F" roughness={0.6} metalness={0} envMapIntensity={0.3} />
      </mesh>
      <ContactShadows
        position={[0, TABLE.topY + 0.02, 1.0]}
        opacity={0.55}
        scale={11}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* The two spoons — the SAME model, two materials */}
      <Spoon x={SPOON.metalX} metal coldTint={coldTint} />
      <Spoon x={SPOON.woodX} metal={false} coldTint={0} />

      {/* Warm glow patches at the handle ends (the hand's warmth) */}
      <WarmGlow x={SPOON.metalX} t={t} op={glowOp} />
      <WarmGlow x={SPOON.woodX} t={t} op={glowOp} />

      {/* Heat arrows: fast blue the whole steel spoon, slow amber dying
          halfway on the wooden spoon */}
      <HeatArrows x={SPOON.metalX} t={t} op={arrowsOp} speed={0.55} count={6} color={C.coldBlue} fadeHalf={false} />
      <HeatArrows x={SPOON.woodX} t={t} op={arrowsOp} speed={0.18} count={3} color={C.amber} fadeHalf /> // Panel QC 9 Dec 2026: 2 arrows @0.12 were nearly invisible — 3 @0.18 keeps "slow, few, fade halfway" but reads

      {/* Identical thermometers (equal columns — same temperature) */}
      {thermoOp > 0.01 && (
        <group>
          <Thermometer x={SPOON.metalX} />
          <Thermometer x={SPOON.woodX} />
        </group>
      )}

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
    { t0: A.mech_w, t1: A.mech_end, id: "pill-mech" },
    // The 126x text + bars MUST use the SPOKEN number-phrase window
    // [number_phrase_w, number_phrase_end] (12.02-13.58), NOT
    // [number_w, number_end] (10.16-12.02, the clause before the number).
    // Panel QC 9 Dec 2026 (Rule 16 FAIL): the old window showed the bars
    // BEFORE "seratus" was spoken and hid them DURING the number phrase.
    { t0: A.number_phrase_w, t1: A.number_phrase_end, id: "number-126" },
    { t0: A.number_phrase_w, t1: A.number_phrase_end, id: "bars-126" },
    { t0: A.cta_w, t1: A.end_last, id: "pill-cta" },
  ];
  const op = (id: string): number => {
    const L = LAYERS.find((l) => l.id === id);
    if (!L) throw new Error(`layer ${id} missing`);
    return win(t, L.t0, L.t1);
  };
  // Bars grow across the number PHRASE (seratus -> lipat.), not the
  // clause before it. The ONE number in the video is 126x — no other digits.
  const barP = sstep((t - A.number_phrase_w) / Math.max(0.01, (A.number_phrase_end - A.number_phrase_w)));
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
        LOGAM DINGIN, KAYU TIDAK
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-payoff") }}>
        SUHU SAMA
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-mech") }}>
        LOGAM MENYEDOT PANAS
      </div>

      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("number-126"),
          whiteSpace: "nowrap",
        }}
      >
        126× LEBIH CEPAT
      </div>

      {/* comparison bars (number beat). Dark backing panel so the wood
          sliver (spoonWood on a wood table) actually reads — Panel QC
          9 Dec 2026: the 4px wood bar was invisible against the table. */}
      <div style={{ position: "absolute", left: 190, top: 560, width: 700, opacity: op("bars-126"), backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 20, padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
          <div style={{ width: 90, fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 30, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>BAJA</div>
          <div style={{ width: Math.max(4, 600 * barP), height: 34, backgroundColor: C.coldBlue, borderRadius: 17 }} />
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 90, fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 30, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>KAYU</div>
          <div style={{ width: Math.max(4, (600 / 126) * barP), height: 34, backgroundColor: C.spoonWood, borderRadius: 17 }} />
        </div>
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        LOGAM atau KAYU?
      </div>
    </>
  );
};

export const P32: React.FC<P32Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 8.0, 12.0] }}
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
