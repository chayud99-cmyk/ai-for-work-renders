// Part 19 — FULL 3D: coin sinks, steel ship floats (Archimedes / buoyancy).
// 1080x1920, 24fps, 20.00s (480 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - Glass water tank, x in [-2.2, 2.2], water surface y=0.9, bottom y=-1.9.
// - Steel coin (r=0.32) drops at x=-1.3, sinks to the tank floor: solid steel
//   density 7,850 kg/m3 = 7.85x water, so it sinks (Archimedes: buoyant force
//   = weight of displaced water < coin weight).
// - Steel ship at x=+1.15: hollow hull enclosing air. Same steel, but the
//   hull's AVERAGE density (steel + air) is < water, so it floats.
//   HULL SHAPE (rule 13, 3D model fidelity — Bos 2026-12-04 16:30: a 3D model
//   must match the real object; "mana ada kapal kotak dan lambungnya kotak"):
//   the v1 hull was literally a box (all boxGeometry) and Bos rejected it.
//   v2 builds the hull from a THREE.Shape plan-form outline + ExtrudeGeometry:
//   pointed V bow + raked stem, widest amidships, tapered stern with a flat
//   transom, curved/flared sides. The air pocket, waterline stripe and deck
//   rim follow the same plan-form. Verified against a real-ship reference
//   photo in local stills before the full render (see package §3).
// - Displacement visualised honestly: when the ship settles, the water level
//   rises 0.9 -> 0.97 (the ship pushes water aside = displaced volume).
//
// MATERIAL LESSONS from the P19 pilot (do not regress):
// - metalness <= 0.7, roughness ~0.3, bright base colour, ambient >= 0.55,
//   key >= 1.9 — metalness 1.0 with no env map renders BLACK.
// - Heat/tint via emissive only, never a separate tint band.
// - No centre post through a drop path (no stand here at all — tank walls only).

import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { BufferAttribute, ExtrudeGeometry, Shape } from "three";
import { C, FPS, H, W, guard, type P19Props, type Timeline } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIn = (x: number) => x * x;
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

// Opacity window with 0.15 s fades (mirrors P18 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

const TANK_HALF = 2.2;
const WATER_BOTTOM = -1.9;
const WATER_TOP_COLD = 0.9;
const WATER_TOP_SHIP = 0.97;
const COIN_X = -1.3;
const COIN_R = 0.32;
const COIN_REST_Y = WATER_BOTTOM + 0.1; // -1.8 (coin thickness 0.09, tilted rest)
const COIN_HELD_Y = 2.85;
const SHIP_X = 1.15;

// ---- Ship plan-form (top view): u = length axis (bow at -u), v = beam. ----
// Pointed V bow, widest amidships, tapered stern with flat transom,
// curved/flared sides. half: 0 = full outline, 1 = front half (v >= 0,
// camera side — this half fades for the cutaway), -1 = back half (v <= 0).
const HULL_LEN = 0.85; // half-length (footprint ~1.7 long, same as v1)
const HULL_BEAM = 0.5; // half-beam amidships (footprint ~1.0 beam, same as v1)
const HULL_STERN = 0.34; // half-beam at the transom
const HULL_H = 0.66; // hull wall height (0.45..1.11, same as v1)

const hullShape = (halfLen: number, halfBeam: number, sternBeam: number, half: 0 | 1 | -1): Shape => {
  const s = new Shape();
  const bow = -halfLen;
  const stern = halfLen;
  if (half === 1) {
    // front half: bow tip -> bow flare -> midships -> stern taper -> transom
    // -> centreline back to the bow tip
    s.moveTo(bow, 0);
    s.quadraticCurveTo(bow * 0.82, halfBeam * 0.76, bow * 0.62, halfBeam * 0.95);
    s.lineTo(halfLen * 0.35, halfBeam);
    s.quadraticCurveTo(halfLen * 0.75, halfBeam, stern, sternBeam);
    s.lineTo(stern, 0);
    s.lineTo(bow, 0);
  } else if (half === -1) {
    // back half (mirror of the front half)
    s.moveTo(bow, 0);
    s.lineTo(stern, 0);
    s.lineTo(stern, -sternBeam);
    s.quadraticCurveTo(halfLen * 0.75, -halfBeam, halfLen * 0.35, -halfBeam);
    s.lineTo(bow * 0.62, -halfBeam * 0.95);
    s.quadraticCurveTo(bow * 0.82, -halfBeam * 0.76, bow, 0);
  } else {
    // full outline
    s.moveTo(bow, 0);
    s.quadraticCurveTo(bow * 0.82, halfBeam * 0.76, bow * 0.62, halfBeam * 0.95);
    s.lineTo(halfLen * 0.35, halfBeam);
    s.quadraticCurveTo(halfLen * 0.75, halfBeam, stern, sternBeam);
    s.lineTo(stern, -sternBeam);
    s.quadraticCurveTo(halfLen * 0.75, -halfBeam, halfLen * 0.35, -halfBeam);
    s.lineTo(bow * 0.62, -halfBeam * 0.95);
    s.quadraticCurveTo(bow * 0.82, -halfBeam * 0.76, bow, 0);
  }
  return s;
};

// Extrude a plan-form shape into a vertical slab, then shape the SIDE
// profile (the camera sees the ship broadside, so the plan taper alone is
// invisible - the side profile must read as a ship too):
// - raked stem: bow vertices lean aft as they rise (stem line ~17 deg off
//   vertical at the tip, like a real cargo ship);
// - rocker: the bottom edge rises toward bow and stern (the keel line
//   climbs to meet the stem/transom instead of running flat).
const extrudePlan = (halfLen: number, halfBeam: number, sternBeam: number, half: 0 | 1 | -1, depth: number,
  opts: { rake?: number; rocker?: number; bend?: boolean } = {}): ExtrudeGeometry => {
  const g = new ExtrudeGeometry(hullShape(halfLen, halfBeam, sternBeam, half), { depth, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // shape (u,v) -> (x=u, y=-w, z=v): plan flat, extrusion vertical-down
  const rake = opts.rake ?? 0;
  const rocker = opts.rocker ?? 0;
  const pos = g.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i); // local: -depth (bottom) .. 0 (top)
    const t = (y + depth) / depth; // 0 at bottom, 1 at top
    if (rake && x < -0.55) x += rake * t * Math.min(1, (-0.55 - x) / 0.3);
    if (rocker) {
      const end = Math.min(1, Math.max(0, (Math.abs(x) - 0.55) / 0.3));
      // bottom edge only - except the thin bottom plate, which bends whole
      if (opts.bend || y <= -depth + 0.001) y += rocker * end;
    }
    pos.setX(i, x);
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  return g;
};

// Static hull geometries (built once at module load).
const GEO_HULL_FRONT = extrudePlan(HULL_LEN, HULL_BEAM, HULL_STERN, 1, HULL_H, { rake: 0.2, rocker: 0.18 });
const GEO_HULL_BACK = extrudePlan(HULL_LEN, HULL_BEAM, HULL_STERN, -1, HULL_H, { rake: 0.2, rocker: 0.18 });
const GEO_BOTTOM = extrudePlan(HULL_LEN, HULL_BEAM, HULL_STERN, 0, 0.08, { rake: 0.2, rocker: 0.18, bend: true });
const GEO_AIR = extrudePlan(0.72, 0.42, 0.28, 0, 0.5, { rake: 0.2 });
const GEO_STRIPE = extrudePlan(0.87, 0.51, 0.35, 0, 0.07, { rake: 0.2 });
const GEO_DECK = extrudePlan(0.89, 0.54, 0.36, 0, 0.06, { rake: 0.2 });

// Water surface height: rises when the ship settles (displacement).
const surfaceY = (A: Record<string, number>, t: number): number =>
  interpolate(t, [A.ship_w, A.ship_float], [WATER_TOP_COLD, WATER_TOP_SHIP], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

// Coin centre-Y: held above water, drops at coin_w, lands at coin_land,
// rests on the floor, rises back to the held pose for the micro-loop.
const coinY = (A: Record<string, number>, t: number): number => {
  if (t < A.coin_w) return COIN_HELD_Y;
  if (t < A.coin_land)
    return COIN_HELD_Y + (COIN_REST_Y - COIN_HELD_Y) * easeIn((t - A.coin_w) / (A.coin_land - A.coin_w));
  if (t < A.cta_w) return COIN_REST_Y;
  // micro-loop: coin floats back up to the opening pose during the CTA
  return COIN_REST_Y + (COIN_HELD_Y - COIN_REST_Y) * easeOut((t - A.cta_w) / (A.end_last - A.cta_w));
};

// Coin spin while falling, then a fixed tilt on the floor, upright again on the rise.
const coinRotX = (A: Record<string, number>, t: number): number => {
  if (t < A.coin_w) return 0.25;
  if (t < A.coin_land)
    return 0.25 + 2.4 * easeIn((t - A.coin_w) / (A.coin_land - A.coin_w));
  if (t < A.cta_w) return 0.5; // tilted rest on the floor
  return 0.5 + (0.25 - 0.5) * easeOut((t - A.cta_w) / (A.end_last - A.cta_w));
};

// Ship hull group Y: gentle bob the whole time + settle (draft deepens)
// while the water rises, then back to the opening pose for the loop.
const shipY = (A: Record<string, number>, t: number): number => {
  const bob = 0.045 * Math.sin(t * 1.4);
  const settle = -0.05 * clamp01((t - A.ship_w) / (A.ship_float - A.ship_w));
  const loop = 0.05 * easeOut(clamp01((t - A.cta_w) / (A.end_last - A.cta_w)));
  return bob + settle + loop;
};

// Air pocket glow inside the hull: off until hull_w, peaks at hull_end,
// holds to light_end, fades by the CTA.
const airGlow = (A: Record<string, number>, t: number): number => {
  if (t < A.hull_w) return 0;
  if (t < A.hull_end) return (t - A.hull_w) / (A.hull_end - A.hull_w);
  if (t < A.light_end) return 1;
  return Math.max(0, 1 - (t - A.light_end) / (A.cta_w - A.light_end));
};

// Splash ripple: coin crosses the surface shortly after coin_w.
const ripple = (A: Record<string, number>, t: number): { s: number; o: number } => {
  const t0 = A.coin_w + 0.85;
  const t1 = t0 + 1.3;
  if (t < t0 || t > t1) return { s: 0.3, o: 0 };
  const p = (t - t0) / (t1 - t0);
  return { s: 0.3 + p * 1.5, o: 0.75 * (1 - p) };
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera);
  const angle = interpolate(t, [0, 20], [-0.16, 0.12]);
  const dist = interpolate(t, [0, 20], [12.6, 11.8]);
  const y = interpolate(t, [0, 20], [0.6, 0.1]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, 0.16, 0);
  return null;
};

// Bubbles rising from the resting coin while it is underwater.
const Bubbles: React.FC<{ t: number; coinUnder: boolean }> = ({ t, coinUnder }) => {
  if (!coinUnder) return null;
  const items = [0, 1, 2, 3, 4, 5];
  return (
    <>
      {items.map((i) => {
        const cycle = ((t * 0.85 + i * 0.37) % 2.4) / 2.4;
        const y = COIN_REST_Y + 0.15 + cycle * 2.4;
        if (y > 0.82) return null;
        const x = COIN_X + Math.sin(i * 2.4) * 0.16;
        const r = 0.045 + (i % 3) * 0.018;
        return (
          <mesh key={i} position={[x, y, 0.15 * Math.cos(i * 1.7)]} castShadow={false}>
            <sphereGeometry args={[r, 16, 16]} />
            <meshStandardMaterial color="#BFE3FF" roughness={0.1} metalness={0} transparent opacity={0.55} />
          </mesh>
        );
      })}
    </>
  );
};

const Scene: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const surfY = surfaceY(A, t);
  const waterH = surfY - WATER_BOTTOM;
  const cy = coinY(A, t);
  const glow = airGlow(A, t);
  const rip = ripple(A, t);
  const coinUnder = t > A.coin_w + 0.85 && t < A.cta_w;

  return (
    <>
      <fog attach="fog" args={["#0B2233", 14, 26]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.5} color="#FFE8C0" />
      <pointLight position={[0, 2.5, 2.5]} intensity={0.7} color="#7CC4FF" distance={12} />

      {/* Floor */}
      <mesh position={[0, -1.98, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color={C.floor} roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Tank base slab */}
      <mesh position={[0, WATER_BOTTOM - 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.9, 0.12, 2.5]} />
        <meshStandardMaterial color={C.tankFrame} roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Water volume: top follows surfaceY (displacement rise) */}
      <mesh position={[0, WATER_BOTTOM + waterH / 2, 0]} receiveShadow>
        <boxGeometry args={[4.4, waterH, 2.0]} />
        <meshStandardMaterial color={C.water} roughness={0.1} metalness={0} transparent opacity={0.32} />
      </mesh>
      {/* Water surface plane, gentle sine shimmer */}
      <mesh position={[0, surfY + 0.015 * Math.sin(t * 1.8), 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 2.0]} />
        <meshStandardMaterial color={C.surface} roughness={0.05} metalness={0} transparent opacity={0.5} />
      </mesh>

      {/* Tank glass walls (front/back/left/right) + top frame edges */}
      <mesh position={[0, 0.55, 1.02]}>
        <boxGeometry args={[4.5, 4.6, 0.04]} />
        <meshStandardMaterial color={C.glass} roughness={0.05} metalness={0} transparent opacity={0.1} />
      </mesh>
      <mesh position={[0, 0.55, -1.02]}>
        <boxGeometry args={[4.5, 4.6, 0.04]} />
        <meshStandardMaterial color={C.glass} roughness={0.05} metalness={0} transparent opacity={0.1} />
      </mesh>
      <mesh position={[-2.22, 0.55, 0]}>
        <boxGeometry args={[0.04, 4.6, 2.08]} />
        <meshStandardMaterial color={C.glass} roughness={0.05} metalness={0} transparent opacity={0.1} />
      </mesh>
      <mesh position={[2.22, 0.55, 0]}>
        <boxGeometry args={[0.04, 4.6, 2.08]} />
        <meshStandardMaterial color={C.glass} roughness={0.05} metalness={0} transparent opacity={0.1} />
      </mesh>
      {[-2.22, 2.22].map((x) => (
        <mesh key={x} position={[x, 2.85, 0]}>
          <boxGeometry args={[0.09, 0.09, 2.1]} />
          <meshStandardMaterial color={C.tankFrame} roughness={0.45} metalness={0.6} />
        </mesh>
      ))}

      {/* Splash ripple where the coin enters the water */}
      {rip.o > 0 && (
        <mesh position={[COIN_X, surfY + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[rip.s, 0.035, 12, 48]} />
          <meshStandardMaterial color="#D6ECFF" roughness={0.2} metalness={0} transparent opacity={rip.o} />
        </mesh>
      )}

      {/* Hook glow ring around the held coin: draws the eye to the paradox
          object in frame 1, visible only during the hook window. */}
      <mesh
        position={[COIN_X, COIN_HELD_Y, 0]}
        rotation={[0.35, 0, 0]}
      >
        <torusGeometry args={[COIN_R + 0.12, 0.03, 12, 48]} />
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

      {/* The steel coin: bright steel, metalness 0.65 (pilot lesson) */}
      <mesh position={[COIN_X, cy, 0]} rotation={[coinRotX(A, t), 0, 0.35]} castShadow>
        <cylinderGeometry args={[COIN_R, COIN_R, 0.09, 48]} />
        <meshStandardMaterial color={C.steel} roughness={0.3} metalness={0.65} />
      </mesh>

      <Bubbles t={t} coinUnder={coinUnder} />

      {/* Interior light: makes the air pocket inside the hull visibly glow
          during the hull beat (the cutaway alone read as a pale grey box). */}
      <pointLight position={[SHIP_X, 0.83 + shipY(A, t), 0.4]} intensity={glow * 2.2} color="#66AAFF" distance={3.5} />

      {/* The steel ship: hollow hull enclosing air (the air is the point).
          v2 hull: REAL ship plan-form (extruded outline, NOT boxes) — pointed
          V bow + raked stem, widest amidships, tapered stern, curved sides.
          The hull is split into a FRONT half (camera side) and a BACK half:
          the FRONT half is the cutaway — it fades to 25% opacity during the
          hull beat so the glowing air pocket inside becomes visible. */}
      <group position={[SHIP_X, shipY(A, t), 0]}>
        {/* hull bottom plate (plan-form, 0.41..0.49) */}
        <mesh position={[0, 0.49, 0]} geometry={GEO_BOTTOM} castShadow receiveShadow>
          <meshStandardMaterial color={C.steel} roughness={0.35} metalness={0.65} />
        </mesh>
        {/* hull walls: back half (opaque) + front half (cutaway fade) */}
        <mesh position={[0, 1.11, 0]} geometry={GEO_HULL_BACK} castShadow receiveShadow>
          <meshStandardMaterial color={C.steel} roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 1.11, 0]} geometry={GEO_HULL_FRONT} castShadow receiveShadow>
          <meshStandardMaterial
            color={C.steel}
            roughness={0.35}
            metalness={0.65}
            transparent
            opacity={1 - 0.75 * glow}
          />
        </mesh>
        {/* waterline stripe (painted on the hull, rides with the ship) */}
        <mesh position={[0, 1.035, 0]} geometry={GEO_STRIPE} castShadow={false}>
          <meshStandardMaterial color="#B03A2E" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* air pocket inside the hull — glows during the hull beat */}
        <mesh position={[0, 1.08, 0]} geometry={GEO_AIR}>
          <meshStandardMaterial
            color={C.airPocket}
            roughness={0.15}
            metalness={0}
            transparent
            opacity={0.3 + glow * 0.35}
            emissive="#66AAFF"
            emissiveIntensity={glow * 0.9}
          />
        </mesh>
        {/* deck rim (plan-form, 1.10..1.16) */}
        <mesh position={[0, 1.16, 0]} geometry={GEO_DECK} castShadow>
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
        {/* superstructure + bridge windows + funnel */}
        <mesh position={[-0.25, 1.33, 0]} castShadow>
          <boxGeometry args={[0.8, 0.34, 0.6]} />
          <meshStandardMaterial color={C.hullWhite} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[-0.25, 1.43, 0.31]}>
          <boxGeometry args={[0.7, 0.12, 0.02]} />
          <meshStandardMaterial color="#1B2A3A" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0.45, 1.41, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.13, 0.5, 24]} />
          <meshStandardMaterial color={C.funnel} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0.45, 1.63, 0]}>
          <cylinderGeometry args={[0.115, 0.115, 0.08, 24]} />
          <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* mast */}
        <mesh position={[-0.55, 1.56, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.6, 12]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      <CameraRig t={t} />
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
    { t0: A.hook_start, t1: A.ship_float, id: "labels-koin-kapal" },
    { t0: A.steel_w, t1: A.dense_end, id: "pills-density" },
    { t0: A.steel_end, t1: A.dense_end, id: "big-785x" },
    { t0: A.hull_w, t1: A.light_end, id: "pill-air-hull" },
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
    fontSize: 46,
    color: "#FFFFFF",
    textShadow: "0 2px 10px rgba(0,0,0,0.8), 0 0 2px #000",
    whiteSpace: "nowrap",
  };
  return (
    <>
      <div style={{ ...tag, left: 170, opacity: op("labels-koin-kapal") }}>KOIN BAJA</div>
      <div style={{ ...tag, left: 570, opacity: op("labels-koin-kapal") }}>KAPAL BAJA</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pills-density") }}>
        BAJA 7.850 kg/m³
      </div>
      <div style={{ ...pill, top: 420, fontSize: 42, opacity: op("pills-density") }}>
        AIR 1.000 kg/m³
      </div>
      <div
        style={{
          position: "absolute", left: "50%", top: 560, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-785x"),
        }}
      >
        7,85×
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-air-hull") }}>
        UDARA DI LAMBUNG
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        TENGGELAM atau MENGAPUNG?
      </div>
    </>
  );
};

export const P19: React.FC<P19Props> = ({ tl }) => {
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
        <Scene tl={tl} />
      </ThreeCanvas>
      <Labels tl={tl} />
    </AbsoluteFill>
  );
};
