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
//   v2 built the hull from a THREE.Shape plan-form outline + ExtrudeGeometry
//   (pointed V bow + raked stem, widest amidships, tapered stern with a flat
//   transom, curved/flared sides) — but Bos paused the render at t=9.0 and
//   said "masih kotak": an extrusion has only two vertex rings, so the side
//   walls are flat quads and the broadside reads as a rectangle. v3 is a
//   PARAMETRIC LOFT (station grid): sheer rising to the bow, rocker/forefoot,
//   raked stem varying with height, V-section sides. The air pocket,
//   waterline stripe and deck follow the same loft. Verified against a
//   real-ship reference photo in local stills before the full render
//   (see package §3).
//   v4 (fix loop #3, 2026-12-04): Bos rejected v3 AGAIN — "masih kotak".
//   The loft fixed only the UNDERWATER hull, which the viewer barely sees
//   through the water box; the VISIBLE part (flat deck slab + white-box
//   superstructure + plain cylinder funnel) was still boxes. Loop #3
//   shapes the VISIBLE silhouette at PHONE SCALE: sheer 0.16->0.32,
//   stem rake 0.23->0.32, shaped bridge (raked front + two-tier stepped
//   roofline + angled window bands), tapered funnel with canted cap,
//   water opacity 0.32->0.20, ship scale 1.3x (group lowered -0.33 so
//   the waterline stripe stays on the waterline), camera dips to 11.4
//   during the ship beats. Verification: 3x-check rule (Charter 1-2) —
//   (1) full-res stills all angles vs reference photo, (2) ~360px
//   phone-scale stills, (3) fresh-eye judge (different agent, never
//   saw earlier versions). No "fixed" claim on fewer than 3 checks.
//   v4r2 (fix loop #3 ROUND 2, 2026-12-04): the fresh-eye judge FAILED
//   f394 (t=16.4) — "two stacked trapezoids plus a tube". Root cause:
//   the camera orbit ran to angle +0.07 (stern side) at the closest
//   distance, so the bow went edge-on and the flat transom dominated;
//   the glowing pocket at max emissive 2.6 washed to near-white and
//   its flat mid-body bottom edge read as a symmetric trapezoid.
//   Round 2: orbit CAPPED at broadside (angle 0.0 through t 13-17,
//   +0.03 at t=20), dist floor 11.4->11.6, transom narrowed (beam
//   0.68->0.52 at u=1), stern rocker up (hull keelStern 0.17->0.28,
//   pocket 0.13->0.26; hull keelBow 0.40->0.46, pocket 0.32->0.44),
//   stern sheer 0.08->0.12, glow cut (emissive 2.6->2.0, opacity
//   0.3+0.55*glow, interior light 4.5->3.5), bridge top tier shifted
//   0.06 forward + radar mast on the bridge top (asymmetry from all
//   angles). Pocket keel stays INSIDE the hull keel at every station
//   (margin >= 0.03). Still v4r2: qc-frames-v4r2/.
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
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape } from "three";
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
// v4 loop #3 — ship scale (f): the ship spanned only ~1/3 of frame width
// and its shaping was lost. SHIP_SCALE 1.3x widens it to ~2.21 world
// (~45% of frame width). A uniform scale would lift the waterline stripe
// 0.35 above the water, so the group is lowered by SHIP_Y_OFF = -0.33:
// stripe centre (local 1.00) -> 1.00*1.3-0.33 = 0.97 = settled waterline.
// Side effects of the offset, all intended: deck amidships stays 1.11
// world (same freeboard as v3), bow deck rises to 1.53, keel drops to
// 0.255 (draft 0.715, 83% of hull depth — a fully-loaded cargo ship),
// more underwater hull to see through the water. SHIP_X 1.15 -> 1.05 so
// the scaled stern (1.05+1.105=2.155) stays inside the tank wall (2.2)
// and the bow (1.05-1.105=-0.055) stays clear of the coin (-1.3).
const SHIP_X = 1.05;
const SHIP_SCALE = 1.3;
const SHIP_Y_OFF = -0.33;

// ---- Ship hull: PARAMETRIC LOFT (v3, fix loop #2) ----
// v2 (plan-form outline + ExtrudeGeometry) failed at the broadside: an
// extrusion has only TWO vertex rings, so the side walls are single flat
// quads — rake/rocker only slant the end edges and CANNOT curve the side
// profile. Bos paused the render at t=9.0 and said "masih kotak": flat
// deck, straight vertical sides, flat bottom. The fix is a true loft: a
// station grid (length x section) with, per station, a sheer curve (deck
// height), a rocker curve (keel height), a raked stem (bow-tip x varies
// with height) and a V-section (sides slope inward toward the keel).
// Coordinate frame (unchanged from v2): hull walls span local y 0.45
// (keel) .. 1.11 (deck) amidships, x -0.85 (bow tip) .. +0.85 (transom),
// beam half +/-0.5 amidships. Footprint ~1.7 x 1.0 and waterline/draft
// are unchanged (deck 1.11 amidships, keel 0.45 amidships).
// Reference: general cargo vessel Angon at Gdynia (Wikimedia Commons,
// CC BY-SA 4.0, photo by Niels Johannes) — sheer rising to the bow,
// raked stem, forefoot + rocker, flared V-section at the bow.

type Pt = [number, number, number]; // [x, y, z] in ship-group local space

const sstep = (x: number): number => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

// Plan-form half-beam SHAPE (normalised: 1.0 = half-beam amidships).
// EXACTLY the v2 outline, as a function of u in [-1, 1] (bow at -1):
// quadratic bow flare (bezier P0=(-1,0) P1=(-0.82,0.76) P2=(-0.62,0.95)),
// straight mid-body to u=0.35, quadratic stern taper to 0.52 at the flat
// transom (bezier P0=(0.35,1.0) P1=(0.75,1.0) P2=(1,0.52)).
// v4r2 loop #3 round 2: 0.68 -> 0.52 — the v4 transom was a wide flat
// vertical rectangle that dominated the stern-side view at t=16.4; a
// narrower transom + stronger stern rocker reads as a counter stern.
const beamShape = (u: number): number => {
  if (u <= -0.62) {
    // Bow bezier x(t) = -1 + 0.36t + 0.02t^2; invert for t, then b(t).
    const t = (-0.36 + Math.sqrt(0.1296 + 0.08 * (1 + u))) / 0.04;
    return 1.52 * t * (1 - t) + 0.95 * t * t;
  }
  if (u <= 0.35) return 0.95 + 0.05 * ((u + 0.62) / 0.97);
  // Stern bezier x(t) = 0.35 + 0.8t - 0.15t^2; invert for t, then b(t).
  const t = (-0.8 + Math.sqrt(0.64 + 0.6 * (0.35 - u))) / -0.3;
  return 1.0 - 0.48 * t * t;
};

// Loft parameters, one set per part. deckBase/keelBase are the amidships
// heights; deckBow/deckStern the sheer rise at bow/stern; keelBow/keelStern
// the rocker rise; stemRake the bow-tip x shift at keel level (0 at deck).
type LoftParams = {
  halfLen: number;
  halfBeam: number;
  deckBase: number;
  deckBow: number;
  deckStern: number;
  keelBase: number;
  keelBow: number;
  keelStern: number;
  stemRake: number;
};

const HULL_P: LoftParams = {
  halfLen: 0.85,
  halfBeam: 0.5,
  deckBase: 1.11,
  deckBow: 0.32, // v4 loop #3: 0.16 -> 0.32 — the v3 sheer was INVISIBLE at
  // phone scale; the bow deck must VISIBLY curve up (bow deck world
  // 1.53 after the 1.3x group scale, vs 1.11 amidships).
  deckStern: 0.12, // v4r2 round 2: 0.08 -> 0.12 — the stern deck must
  // visibly rise too, so the transom end reads as a ship stern, not a
  // flat box end, from the near-broadside angles.
  keelBase: 0.45,
  keelBow: 0.46, // v4r2: 0.40 -> 0.46 — stronger forefoot rocker, the
  // bottom edge curves up harder at the bow (legible at phone scale).
  keelStern: 0.28, // v4r2: 0.17 -> 0.28 — the stern bottom must visibly
  // curve up (counter-stern read); the v4 flat stern bottom + wide
  // transom made the t=16.4 underwater shape a flat-bottomed trapezoid.
  stemRake: 0.32, // v4: 0.23 -> 0.32 — the ABOVE-waterline stem must
  // clearly slope: at the settled waterline (y=0.97) the stem is 0.225
  // back from the deck tip over 0.46 of height (~26 deg from vertical).
};
const AIR_P: LoftParams = {
  halfLen: 0.72,
  halfBeam: 0.42,
  deckBase: 1.03, // hull deck - 0.08
  deckBow: 0.3, // v4r2: follows HULL_P (0.26 -> 0.30)
  deckStern: 0.1, // v4r2: 0.07 -> 0.10
  keelBase: 0.5, // hull keel + 0.05
  keelBow: 0.44, // v4r2: 0.32 -> 0.44 — the glowing pocket's bottom edge
  // must follow the hull's rocker (hull 0.46) so the glow silhouette
  // curves up at the bow instead of reading as a flat-bottomed
  // symmetric trapezoid. Pocket keel stays INSIDE the hull keel
  // (0.94 vs hull 0.91 at the bow tip; 0.76 vs 0.73 at the stern).
  keelStern: 0.26, // v4r2: 0.13 -> 0.26 — same, stern end of the glow.
  stemRake: 0.32, // v4: follows HULL_P (0.23 -> 0.32)
};

// Sheer (deck line) and rocker (keel line) at station u.
const deckYAt = (P: LoftParams, u: number): number =>
  P.deckBase + P.deckBow * sstep((-0.35 - u) / 0.65) + P.deckStern * sstep((u - 0.35) / 0.65);
const keelYAt = (P: LoftParams, u: number): number =>
  P.keelBase + P.keelBow * sstep((-0.2 - u) / 0.8) + P.keelStern * sstep((u - 0.5) / 0.5);

// V-section: depth fraction d (0 = deck, 1 = keel) -> half-beam fraction.
// Deck edge 1.0, upper bilge 0.78, lower bilge 0.38, keel 0 — the broadside
// is NOT a flat vertical wall.
const SECTION_D = [0, 1 / 3, 2 / 3, 1];
const zfracAt = (d: number): number => {
  if (d <= 1 / 3) return 1.0 - 0.22 * (d / (1 / 3));
  if (d <= 2 / 3) return 0.78 - 0.4 * ((d - 1 / 3) / (1 / 3));
  return 0.38 - 0.38 * ((d - 2 / 3) / (1 / 3));
};

// One section point of the loft at station u, depth fraction d, side +1/-1.
// y follows the section curve (d^0.9: slightly fuller low down); x gets the
// raked-stem shift near the bow (0 at deck, full stemRake at keel, smooth
// curve, fading out by u=-0.5 so the mid-body is untouched).
const loftPoint = (P: LoftParams, u: number, d: number, side: 1 | -1): Pt => {
  const deckY = deckYAt(P, u);
  const keelY = keelYAt(P, u);
  const y = deckY - (deckY - keelY) * Math.pow(d, 0.9);
  const z = side * P.halfBeam * beamShape(u) * zfracAt(d);
  const w = sstep((-0.5 - u) / 0.5);
  const x = u * P.halfLen + P.stemRake * w * Math.pow(d, 1.35);
  return [x, y, z];
};

// Build a BufferGeometry from a station grid: stations along u, points
// across the section. Winding 'a': tris (a,b,d),(b,c,d); 'b': (a,d,b),(b,d,c)
// with a=v[i][j], b=v[i+1][j], c=v[i+1][j+1], d=v[i][j+1]. The winding is
// chosen per grid so computeVertexNormals points OUTWARD (a wrongly wound
// grid renders black — check the stills).
const gridGeometry = (
  stations: number[],
  pointsAt: (u: number) => Pt[],
  winding: "a" | "b",
): BufferGeometry => {
  const pos: number[] = [];
  const idx: number[] = [];
  const m = pointsAt(stations[0]).length;
  for (const u of stations) {
    for (const p of pointsAt(u)) pos.push(p[0], p[1], p[2]);
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      const b = (i + 1) * m + j;
      const c = (i + 1) * m + j + 1;
      const d = i * m + j + 1;
      if (winding === "a") idx.push(a, b, d, b, c, d);
      else idx.push(a, d, b, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// Merge several grid/triangle geometries into one (vertices NOT shared
// across parts, so edges between parts stay crisp).
const mergeGeometries = (parts: BufferGeometry[]): BufferGeometry => {
  const pos: number[] = [];
  const idx: number[] = [];
  let base = 0;
  for (const g of parts) {
    const p = g.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
    const gi = g.getIndex();
    if (gi) for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + base);
    base += p.count;
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
};

// Flat transom cap at u=1: fan from the deck-centreline point E over the
// section (deck edge -> keel). Outward normal is +x (aft) for both halves.
const transomCap = (P: LoftParams, side: 1 | -1): BufferGeometry => {
  const u = 1;
  const A = loftPoint(P, u, 0, side);
  const B = loftPoint(P, u, 1 / 3, side);
  const C = loftPoint(P, u, 2 / 3, side);
  const D = loftPoint(P, u, 1, side);
  const E: Pt = [P.halfLen, deckYAt(P, u), 0];
  const tris: Pt[][] =
    side === 1
      ? [[E, A, B], [E, B, C], [E, C, D]]
      : [[E, B, A], [E, C, B], [E, D, C]];
  const pos: number[] = [];
  for (const t of tris) for (const p of t) pos.push(p[0], p[1], p[2]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
};

// Stations: cosine-spaced (denser at bow/stern where the curves run).
const STATIONS: number[] = Array.from({ length: 17 }, (_, i) => -Math.cos((Math.PI * i) / 16));

// Hull side shell of one half: section deck edge -> keel (4 pts).
// Front half (camera side, z >= 0): winding 'b' -> outward (+z, down-tilted).
// Back half (z <= 0): winding 'a' -> outward (-z, down-tilted).
const shellPoints = (side: 1 | -1) => (u: number): Pt[] =>
  SECTION_D.map((d) => loftPoint(HULL_P, u, d, side));

// Longitudinal cut face at z=0 (front half only): keel line -> deck
// centreline. This is the face the camera sees through the faded front
// half during the cutaway; winding 'a' -> normal +z (toward the camera).
const cutPoints = (u: number): Pt[] => {
  const deckY = deckYAt(HULL_P, u);
  const keelY = keelYAt(HULL_P, u);
  const w = sstep((-0.5 - u) / 0.5);
  return [
    [u * HULL_P.halfLen + HULL_P.stemRake * w, keelY, 0],
    [u * HULL_P.halfLen, deckY, 0],
  ];
};

// Static hull geometries (built once at module load). The loft closes at
// the keel (both halves meet at the keel line), so there is no bottom
// plate any more — GEO_BOTTOM is gone.
const GEO_HULL_FRONT = mergeGeometries([
  gridGeometry(STATIONS, shellPoints(1), "b"),
  gridGeometry(STATIONS, cutPoints, "a"),
  transomCap(HULL_P, 1),
]);
const GEO_HULL_BACK = mergeGeometries([
  gridGeometry(STATIONS, shellPoints(-1), "a"),
  transomCap(HULL_P, -1),
]);

// Air pocket inside the hull: full V-section (port deck -> keel -> starboard
// deck, 7 pts), winding 'a' -> outward. Top cap closes it (hidden under
// the deck, but keeps the solid honest from the cutaway angle).
const airSectionPoints = (u: number): Pt[] => [
  loftPoint(AIR_P, u, 0, -1),
  loftPoint(AIR_P, u, 1 / 3, -1),
  loftPoint(AIR_P, u, 2 / 3, -1),
  loftPoint(AIR_P, u, 1, 1), // keel (z=0 either side)
  loftPoint(AIR_P, u, 2 / 3, 1),
  loftPoint(AIR_P, u, 1 / 3, 1),
  loftPoint(AIR_P, u, 0, 1),
];
const airTopPoints = (u: number): Pt[] => {
  const b = AIR_P.halfBeam * beamShape(u);
  return [-1, -0.5, 0, 0.5, 1].map((f) => [u * AIR_P.halfLen, deckYAt(AIR_P, u), f * b] as Pt);
};
const GEO_AIR = mergeGeometries([
  gridGeometry(STATIONS, airSectionPoints, "a"),
  gridGeometry(STATIONS, airTopPoints, "b"),
]);

// Deck: top surface following the sheer at deckY+0.05 (0.05 rim above the
// hull top edge, same as v2's 1.10..1.16 rim) with a slight 1.04 overhang,
// plus flared side bands from the hull's deck edge (z=+/-b, deckY) up to
// the rim top (z=+/-1.04b, deckY+0.05) — the flare closes the seam between
// shell and deck. Transom band closes the stern end.
const deckTopPoints = (u: number): Pt[] => {
  const b = 1.04 * HULL_P.halfBeam * beamShape(u);
  return [-1, -0.5, 0, 0.5, 1].map((f) => [u * HULL_P.halfLen, deckYAt(HULL_P, u) + 0.05, f * b] as Pt);
};
const deckBandPoints = (side: 1 | -1) => (u: number): Pt[] => {
  const b = HULL_P.halfBeam * beamShape(u);
  const deckY = deckYAt(HULL_P, u);
  return [
    [u * HULL_P.halfLen, deckY, side * b],
    [u * HULL_P.halfLen, deckY + 0.05, side * 1.04 * b],
  ];
};
const deckTransom = (): BufferGeometry => {
  const u = 1;
  const b = 1.04 * HULL_P.halfBeam * beamShape(u);
  const y0 = deckYAt(HULL_P, u);
  const y1 = y0 + 0.05;
  const x = HULL_P.halfLen;
  const BL: Pt = [x, y0, -b];
  const BR: Pt = [x, y0, b];
  const TR: Pt = [x, y1, b];
  const TL: Pt = [x, y1, -b];
  const pos: number[] = [];
  for (const p of [BL, TR, BR, BL, TL, TR]) pos.push(p[0], p[1], p[2]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
};
const GEO_DECK = mergeGeometries([
  gridGeometry(STATIONS, deckTopPoints, "b"),
  gridGeometry(STATIONS, deckBandPoints(1), "a"),
  gridGeometry(STATIONS, deckBandPoints(-1), "b"),
  deckTransom(),
]);

// Waterline stripe: thin band at waterline height following the sheer
// (top edge 0.075 below deck, bottom edge 0.145 below deck — v2's
// 0.965..1.035 amidships), offset 1.02x proud of the hull surface and
// 1.02x longer so it pokes out at bow/stern like v2's 0.87 slab.
// Built as a closed solid: two side bands + top/bottom plan surfaces +
// transom band.
const STRIPE_TOP_OFF = 0.075;
const STRIPE_BOT_OFF = 0.145;
const stripeEdge = (u: number, yOff: number, side: 1 | -1): Pt => {
  const deckY = deckYAt(HULL_P, u);
  const keelY = keelYAt(HULL_P, u);
  const d = Math.pow(yOff / (deckY - keelY), 1 / 0.9);
  const z = side * 1.02 * HULL_P.halfBeam * beamShape(u) * zfracAt(d);
  const w = sstep((-0.5 - u) / 0.5);
  const x = u * 0.87 + HULL_P.stemRake * w * Math.pow(d, 1.35);
  return [x, deckY - yOff, z];
};
const stripeBandPoints = (side: 1 | -1) => (u: number): Pt[] => [
  stripeEdge(u, STRIPE_TOP_OFF, side),
  stripeEdge(u, STRIPE_BOT_OFF, side),
];
const stripePlanPoints = (yOff: number) => (u: number): Pt[] => {
  const e = stripeEdge(u, yOff, 1);
  return [-1, -0.5, 0, 0.5, 1].map((f) => [e[0], e[1], f * e[2]] as Pt);
};
const stripeTransom = (): BufferGeometry => {
  const u = 1;
  const top = stripeEdge(u, STRIPE_TOP_OFF, 1);
  const bot = stripeEdge(u, STRIPE_BOT_OFF, 1);
  const x = top[0];
  const BL: Pt = [x, bot[1], -bot[2]];
  const BR: Pt = [x, bot[1], bot[2]];
  const TR: Pt = [x, top[1], top[2]];
  const TL: Pt = [x, top[1], -top[2]];
  const pos: number[] = [];
  for (const p of [BL, TR, BR, BL, TL, TR]) pos.push(p[0], p[1], p[2]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
};
const GEO_STRIPE = mergeGeometries([
  gridGeometry(STATIONS, stripeBandPoints(1), "b"),
  gridGeometry(STATIONS, stripeBandPoints(-1), "a"),
  gridGeometry(STATIONS, stripePlanPoints(STRIPE_TOP_OFF), "b"),
  gridGeometry(STATIONS, stripePlanPoints(STRIPE_BOT_OFF), "a"),
  stripeTransom(),
]);

// ---- v4 (fix loop #3): shaped superstructure, NOT a box ----
// The v3 bridge was a literal white box + flat window strip + plain
// cylinder funnel — Bos: "masih kotak" (2nd rejection). The loft fixed
// only the UNDERWATER hull, which the viewer barely sees. Loop #3 shapes
// the VISIBLE silhouette: raked bridge front, two-tier stepped roofline,
// window bands angled to follow the rake, tapered funnel with a canted
// black cap, mast with a yard. All built from extruded side-profiles
// (full 3D, no tempelan) in ship-local coords, so the group scale
// applies to them like the rest of the ship. Bridge base y=1.10 is
// buried into the deck rim (deck 1.11..1.25 under the block) so no gap.

// Extrude a side-profile polygon (x-y plane) across z, centred on z=0.
const profileGeometry = (pts: [number, number][], depth: number): BufferGeometry => {
  const shape = new Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
};

// Main bridge block: raked front (25 deg back as it rises) + slightly
// raked back, so the side silhouette is a trapezoid, never a rectangle.
const GEO_BRIDGE = profileGeometry(
  [[-0.48, 1.1], [-0.3, 1.48], [0.28, 1.48], [0.36, 1.1]],
  0.58,
);
// Raised bridge top: smaller second tier, raked front again — the
// roofline steps instead of running flat. v4r2 round 2: shifted 0.06
// forward ([-0.40..0.14] vs bridge [-0.48..0.36]) so the step is
// visibly asymmetric from ALL angles — the v4 tier sat centred on the
// bridge and the superstructure read as a symmetric trapezoid from
// the stern-side view at t=16.4.
const GEO_BRIDGE_TOP = profileGeometry(
  [[-0.4, 1.48], [-0.28, 1.66], [0.08, 1.66], [0.14, 1.48]],
  0.44,
);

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
// v4 loop #3 (f): distance dips to 11.4 during the ship beats (t 8-13)
// so the bigger ship fills more of the frame; 11.4 keeps the tank walls
// (projected half-extent ~2.25 at angle 0.05) inside the half-width 2.33.
// Hook/coin beats (t 0-5) keep the v3 distance so the coin framing is
// untouched; the camera drifts back to 11.8 by t=20.
// v4r2 round 2: the v4 orbit ran -0.16 -> +0.12, so by t=16.4 the camera
// sat at angle +0.07 on the STERN side — the bow (pointing -x) went
// edge-on/foreshortened and the flat transom dominated, which is what
// the fresh-eye judge called BOXES. The orbit now STOPS at broadside:
// angle caps at 0.0 through the hull beat (t 13-17) and only reaches
// +0.03 at t=20, so every ship beat keeps a 3/4 bow view with the raked
// stem visible. Distance floor raised 11.4 -> 11.6 (the round-1 note's
// edge-crowding fix: stern sat at ~1028/1080px at t=16.4).
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera);
  const angle = interpolate(t, [0, 8, 13, 17, 20], [-0.16, -0.1, -0.03, 0.0, 0.03]);
  const dist = interpolate(t, [0, 5, 8, 13, 17, 20], [12.6, 12.3, 11.6, 11.6, 11.8, 11.9]);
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

      {/* Water volume: top follows surfaceY (displacement rise).
          v4 loop #3 (e): opacity 0.32 -> 0.20, first lever only — the
          underwater hull was washed out to a faint blue blob; the coin
          must stay clearly visible, so colour is untouched. */}
      <mesh position={[0, WATER_BOTTOM + waterH / 2, 0]} receiveShadow>
        <boxGeometry args={[4.4, waterH, 2.0]} />
        <meshStandardMaterial color={C.water} roughness={0.1} metalness={0} transparent opacity={0.2} />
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
          during the hull beat (the cutaway alone read as a pale grey box).
          v3 fix-loop-#2 glow fix: light moved DOWN to mid-pocket (0.68) so
          it lights the sloped V-section front face incl. the submerged
          lower half, and intensity raised — the lofted pocket's sloped face
          catches far less of a high light than v2's flat vertical face. */}
      <pointLight position={[SHIP_X, 0.68 + shipY(A, t), 0.42]} intensity={glow * 3.5} color="#66AAFF" distance={3.5} />

      {/* The steel ship: hollow hull enclosing air (the air is the point).
          v3 hull: PARAMETRIC LOFT (station grid, NOT boxes, NOT an extrusion)
          — sheer rising to the bow, rocker/forefoot, raked stem, V-section
          sides. The loft closes at the keel, so there is no bottom plate.
          The hull is split into a FRONT half (camera side) and a BACK half:
          the FRONT half is the cutaway — it fades to 25% opacity during the
          hull beat so the glowing air pocket inside becomes visible. All
          loft geometries are built in absolute ship-local coords, so every
          mesh sits at [0,0,0]. */}
      <group position={[SHIP_X, SHIP_Y_OFF + shipY(A, t), 0]} scale={SHIP_SCALE}>
        {/* hull walls: back half (opaque) + front half (cutaway fade) */}
        <mesh position={[0, 0, 0]} geometry={GEO_HULL_BACK} castShadow receiveShadow>
          <meshStandardMaterial color={C.steel} roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0, 0]} geometry={GEO_HULL_FRONT} castShadow receiveShadow>
          <meshStandardMaterial
            color={C.steel}
            roughness={0.35}
            metalness={0.65}
            transparent
            opacity={1 - 0.75 * glow}
          />
        </mesh>
        {/* waterline stripe (painted on the hull, rides with the ship) */}
        <mesh position={[0, 0, 0]} geometry={GEO_STRIPE} castShadow={false}>
          <meshStandardMaterial color="#B03A2E" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* air pocket inside the hull — glows during the hull beat.
            v3 fix-loop-#2 glow fix (round 2): renderOrder={-1} is the
            actual fix — the transparent front shell (depthWrite default
            true) rendered before the pocket and depth-rejected it, so
            the pocket contributed ZERO pixels at any brightness
            (proven: solid red, emissive 5, opacity 1 was invisible
            until renderOrder -1). Pocket now renders first (it IS the
            innermost surface), the faded shell + water blend over it.
            Emissive 0.9 -> 2.6, opacity 0.3+0.35*glow -> 0.3+0.65*glow:
            the sloped V-section face reads dim through the faded shell
            + water box, so the stronger view-independent emissive and
            higher opacity stop the dark interior bleeding through.
            v4r2 round 2: emissive 2.6 -> 2.0, opacity 0.3+0.55*glow,
            interior light 4.5 -> 3.5 — at full glow the pocket washed
            to near-white and ERASED the hull's shading + rocker, so the
            underwater shape read as a flat-bottomed symmetric trapezoid
            at t=16.4. The cut is small (the glow still peaks visibly);
            it only restores enough shading for the rocker to read.
            Opacity base stays 0.3 (original v3): the 30% pale-blue
            pocket IS the visible submerged hull at t=9 — dropping the
            base to 0 made the submerged hull vanish to plain water
            (proven by one-lever-at-a-time stills).
            side stays FrontSide (winding verified correct — DoubleSide
            test changed nothing). */}
        <mesh position={[0, 0, 0]} geometry={GEO_AIR} renderOrder={-1}>
          <meshStandardMaterial
            color={C.airPocket}
            roughness={0.15}
            metalness={0}
            transparent
            opacity={0.3 + glow * 0.55}
            emissive="#66AAFF"
            emissiveIntensity={glow * 2.0}
            depthWrite={false}
          />
        </mesh>
        {/* deck rim (loft, follows the sheer, 1.10..1.16 amidships) */}
        <mesh position={[0, 0, 0]} geometry={GEO_DECK} castShadow>
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
        {/* superstructure: SHAPED bridge (v4 loop #3), not a box.
            Main block = extruded trapezoid with a 25-deg raked front;
            raised bridge top = second tier with its own raked front;
            dark roof cap breaks the white top. Window bands follow the
            rake: the front band is a thin box rotated 1.129 rad to lie
            along the sloped front face; side bands sit on the +z/-z
            faces. From the camera (+z, slight orbit) the silhouette is
            trapezoid + step + cap, never a rectangle. */}
        <mesh position={[0, 0, 0]} geometry={GEO_BRIDGE} castShadow>
          <meshStandardMaterial color={C.hullWhite} roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0]} geometry={GEO_BRIDGE_TOP} castShadow>
          <meshStandardMaterial color={C.hullWhite} roughness={0.5} metalness={0.2} />
        </mesh>
        {/* dark roof cap on the bridge top (slight overhang) — v4r2:
            moved with the shifted tier (x -0.04 -> -0.10) */}
        <mesh position={[-0.1, 1.68, 0]} castShadow>
          <boxGeometry args={[0.4, 0.04, 0.46]} />
          <meshStandardMaterial color="#1B2A3A" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* radar mast on the bridge top (v4r2): thin vertical + crossbar
            breaks the trapezoid silhouette from every angle, including
            the stern-side view; base sits on the roof cap (top 1.70),
            top 1.94 stays below the pill band in frame. */}
        <mesh position={[-0.1, 1.82, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.24, 12]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[-0.1, 1.92, 0]}>
          <boxGeometry args={[0.025, 0.025, 0.26]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
        {/* window band on the raked bridge front: rotated to the face
            slope (face dir (0.18,0.38) -> 1.129 rad), centre 72% up the
            face, offset 0.012 along the outward normal (-0.905,0.428). */}
        <mesh position={[-0.361, 1.379, 0]} rotation={[0, 0, 1.129]}>
          <boxGeometry args={[0.24, 0.02, 0.5]} />
          <meshStandardMaterial color="#1B2A3A" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* window band on the raised bridge-top front (face dir (0.12,0.18)
            -> 0.983 rad), centre 70% up the face. v4r2: x -0.266 -> -0.326
            (moved with the shifted tier). */}
        <mesh position={[-0.326, 1.613, 0]} rotation={[0, 0, 0.983]}>
          <boxGeometry args={[0.13, 0.02, 0.36]} />
          <meshStandardMaterial color="#1B2A3A" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* side window bands (both faces, symmetric) */}
        {[-0.295, 0.295].map((z) => (
          <mesh key={z} position={[0, 1.4, z]}>
            <boxGeometry args={[0.55, 0.09, 0.02]} />
            <meshStandardMaterial color="#1B2A3A" roughness={0.4} metalness={0.3} />
          </mesh>
        ))}
        {/* funnel (v4 loop #3): tapered body (r 0.14 -> 0.09) + canted
            black cap (tilted 0.35 rad ~20 deg, sinks into the body so
            no gap) — a sloped black top, not a plain cylinder. */}
        <mesh position={[0.48, 1.44, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.14, 0.55, 24]} />
          <meshStandardMaterial color={C.funnel} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0.48, 1.7, 0]} rotation={[0, 0, 0.35]}>
          <cylinderGeometry args={[0.105, 0.105, 0.12, 24]} />
          <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* mast on the foredeck + yard (base sits on the deck rim 1.36) */}
        <mesh position={[-0.62, 1.66, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.6, 12]} />
          <meshStandardMaterial color={C.steelDark} roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[-0.62, 1.88, 0]}>
          <boxGeometry args={[0.03, 0.03, 0.34]} />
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

