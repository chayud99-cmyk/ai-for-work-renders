// P21 kitchen textures + studio env — procedural canvas only, no external files.
// Adapted from the realism sample (remotion-realism-sample/src/textures.ts +
// CoinSample.tsx makeStudioEnv/setupEnv), retuned for a kitchen in the
// PhysicAI palette (#12291F base tone): light marble countertop (matches the
// reference-microwave-interior.jpg white marble counter), sage-green subway
// tile backsplash (keeps the green tone, never a flat void — Bos rule
// 5 Dec 10:38: educational content must have real background context).
// Env lessons from the sample (do not regress):
// - Build the PMREM env SYNCHRONOUSLY in onCreated + an extra advance():
//   @remotion/three sets frameloop='never', an effect-set env never appears
//   in stills (flat metal renders black).
// - Bright panels on all sides + centre panels on the camera axis, or a
//   camera-facing flat face reflects the dark wall behind the camera and
//   reads black (RoomEnvironment has the same hole).
// - setupEnv here sets ONLY environment + environmentIntensity: it must NOT
//   touch scene.background / scene.fog — P21 keeps bg #12291F and the JSX
//   fog (#12291F, 14..26).
import * as THREE from "three";
import type { RootState } from "@react-three/fiber";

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

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function toTexture(
  c: HTMLCanvasElement,
  srgb: boolean,
  repeat?: [number, number],
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  return tex;
}

// ------------------------------------------------------- marble counter ----
// Light marble: white-grey base, soft blotches, wavy grey veins, speckle.
// Matches the reference interior photo (white marble countertop).
function drawMarble(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "color" | "rough",
) {
  const rnd = mulberry32(2026);
  if (mode === "color") {
    ctx.fillStyle = "#E0DDD5";
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = "#8C8C8C"; // ~0.55 roughness base
    ctx.fillRect(0, 0, w, h);
  }
  // Every drawn element is stamped at 9 offsets (±w, ±h) so the canvas
  // tiles SEAMLESSLY — the first pass had a visible straight seam line
  // across the counter wherever the texture repeated (still-f192/f336).
  const wrap = (fn: (dx: number, dy: number) => void) => {
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h]) fn(dx, dy);
  };
  // soft large blotches (very subtle tone drift)
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 90 + rnd() * 260;
    const tint =
      mode === "color"
        ? rnd() > 0.5
          ? "rgba(205,203,196,0.35)"
          : "rgba(245,244,240,0.4)"
        : rnd() > 0.5
          ? "rgba(255,255,255,0.10)"
          : "rgba(0,0,0,0.08)";
    wrap((dx, dy) => {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, tint);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    });
  }
  // veins: wavy polylines, random walk — BOLD enough to survive at
  // 1080x1920 (the first pass read as a near-white void: veins too faint
  // at repeat 2,2 under the studio env).
  const veins = mode === "color" ? 46 : 18;
  for (let v = 0; v < veins; v++) {
    const bold = rnd() > 0.8;
    const alpha = mode === "color" ? (bold ? 0.65 : 0.28 + rnd() * 0.25) : 0.25;
    const width = bold ? 2.2 + rnd() * 1.4 : 0.8 + rnd() * 1.2;
    const pts: [number, number][] = [];
    let x = rnd() * w;
    let y = rnd() * h;
    let ang = rnd() * Math.PI * 2;
    pts.push([x, y]);
    const steps = 26 + Math.floor(rnd() * 30);
    for (let s = 0; s < steps; s++) {
      ang += (rnd() - 0.5) * 0.9;
      const len = 14 + rnd() * 26;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      pts.push([x, y]);
    }
    wrap((dx, dy) => {
      ctx.strokeStyle =
        mode === "color"
          ? `rgba(96,100,106,${alpha})`
          : `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px + dx, py + dy);
        else ctx.lineTo(px + dx, py + dy);
      });
      ctx.stroke();
    });
  }
  // fine speckle
  for (let i = 0; i < 2600; i++) {
    const a = 0.03 + rnd() * 0.05;
    ctx.fillStyle =
      mode === "color"
        ? rnd() > 0.5
          ? `rgba(120,124,128,${a})`
          : `rgba(255,255,255,${a})`
        : `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.6, 1.6);
  }
}

let marbleCache: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null = null;

export function marbleTextures() {
  if (marbleCache) return marbleCache;
  const { c: c1, ctx: x1 } = makeCanvas(1024, 1024);
  drawMarble(x1, 1024, 1024, "color");
  const { c: c2, ctx: x2 } = makeCanvas(1024, 1024);
  drawMarble(x2, 1024, 1024, "rough");
  marbleCache = {
    map: toTexture(c1, true, [3, 3]),
    roughnessMap: toTexture(c2, false, [3, 3]),
  };
  return marbleCache;
}

// -------------------------------------------------- backsplash (subway) ----
// Sage-green subway tiles, UNIFORM base (no baked vertical gradient — the
// first pass baked one into the canvas, and with repeat [6, 2.4] the
// gradient restarted every tile and read as a dark horizontal stripe
// across the wall in every still). The top-of-wall darkening toward the
// #12291F palette now comes from a separate transparent gradient overlay
// plane (wallGradientTexture, in front of the wall), which is smooth and
// cannot band. The tile canvas itself is periodic by construction (128x64
// tiles divide 512 evenly, offset rows alternate), so it tiles seamlessly.
function drawBacksplash(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(515);
  // grout background (dark lines show through the 4px gaps)
  ctx.fillStyle = "#2E3E36";
  ctx.fillRect(0, 0, w, h);
  const tw = 128;
  const th = 64;
  const gap = 4;
  let row = 0;
  for (let y = 0; y < h; y += th, row++) {
    const off = row % 2 === 0 ? 0 : -tw / 2;
    for (let x = off; x < w; x += tw) {
      const v = (rnd() - 0.5) * 0.3;
      const base: [number, number, number] = [74, 94, 83];
      const shade = (c: number) =>
        Math.max(0, Math.min(255, Math.round(c * (1 + v))));
      ctx.fillStyle = `rgb(${shade(base[0])},${shade(base[1])},${shade(base[2])})`;
      ctx.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap);
      // soft top-light on each tile (subtle bevel)
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x + gap / 2, y + gap / 2, tw - gap, 5);
      ctx.fillStyle = "rgba(0,0,0,0.10)";
      ctx.fillRect(x + gap / 2, y + th - gap / 2 - 5, tw - gap, 5);
    }
  }
  // speckle
  for (let i = 0; i < 1800; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
}

let backsplashCache: THREE.CanvasTexture | null = null;

export function backsplashTexture() {
  if (backsplashCache) return backsplashCache;
  const { c, ctx } = makeCanvas(512, 512);
  drawBacksplash(ctx, 512, 512);
  backsplashCache = toTexture(c, true, [6, 2.4]);
  return backsplashCache;
}

// ------------------------------------------------- cavity liner (P21) ----
// Fix pass #2 (5 Dec): the v1 liner was a FLAT uniform #3F454B — no lamp,
// no texture, no falloff, so the open cavity read as an empty grey box.
// Brushed powder-coat steel: vertical brushed streaks + speckle + large
// soft mottling, so the walls have visible detail under the interior lamp
// instead of one flat grey. Base kept mid-grey; the lamp + stronger point
// light (P21.tsx) supply the falloff.
function drawCavity(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(2105);
  ctx.fillStyle = "#6B7176";
  ctx.fillRect(0, 0, w, h);
  // large soft mottling (tonal drift, not flat)
  for (let i = 0; i < 22; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 60 + rnd() * 180;
    const tint = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, tint);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // vertical brushed streaks
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y0 = rnd() * h;
    const len = 20 + rnd() * 120;
    const a = 0.03 + rnd() * 0.07;
    ctx.strokeStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.lineWidth = 1 + rnd() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + (rnd() - 0.5) * 3, y0 + len);
    ctx.stroke();
  }
  // speckle
  for (let i = 0; i < 1400; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
}

let cavityCache: THREE.CanvasTexture | null = null;

export function cavityTexture() {
  if (cavityCache) return cavityCache;
  const { c, ctx } = makeCanvas(512, 512);
  drawCavity(ctx, 512, 512);
  cavityCache = toTexture(c, true);
  return cavityCache;
}

// --------------------------------------------- glass turntable (P21) ----
// Fix pass #2: the v1 turntable was a flat semi-transparent grey disc.
// Real glass turntables have concentric ridges + a centre hub. Rings are
// drawn on the disc's top face so the empty cavity shows a glass platter
// with structure, not a grey pancake.
function drawTurntable(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(2105);
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = "#DCE9F2";
  ctx.fillRect(0, 0, w, h);
  // concentric ridges, stronger toward the rim
  for (let r = 18; r < w / 2; r += 14) {
    const a = 0.10 + (r / (w / 2)) * 0.16;
    ctx.strokeStyle = `rgba(90,110,130,${a})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + (r / (w / 2)) * 0.12})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // faint radial spokes (moulded glass)
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2 + rnd() * 0.05;
    ctx.strokeStyle = `rgba(90,110,130,${0.05 + rnd() * 0.05})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 26, cy + Math.sin(ang) * 26);
    ctx.lineTo(cx + Math.cos(ang) * (w / 2 - 4), cy + Math.sin(ang) * (w / 2 - 4));
    ctx.stroke();
  }
  // centre hub shading
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
  g.addColorStop(0, "rgba(70,90,110,0.35)");
  g.addColorStop(1, "rgba(70,90,110,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - 30, cy - 30, 60, 60);
}

let turntableCache: THREE.CanvasTexture | null = null;

export function turntableTexture() {
  if (turntableCache) return turntableCache;
  const { c, ctx } = makeCanvas(512, 512);
  drawTurntable(ctx, 512, 512);
  turntableCache = toTexture(c, true);
  return turntableCache;
}

// ------------------------------------------------------ food mound (P21) ----
// Fix pass #2: the v1 mound was ONE flat #C67A2E — a smooth textureless
// dome. Real hot food (mashed / sauced mound) has colour variation:
// golden patches, darker toasted spots, sauce sheen variation, flecks.
// Blotchy warm canvas mapped on the displaced mound so it reads as FOOD
// first and the molecule dipoles sit on it as a detail.
function drawFood(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(2105);
  ctx.fillStyle = "#C67A2E";
  ctx.fillRect(0, 0, w, h);
  // large golden / brown blotches
  const blotch = (tint: string, n: number, rMin: number, rMax: number, aMax: number) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = rMin + rnd() * (rMax - rMin);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, tint.replace("A", String(0.25 + rnd() * aMax)));
      g.addColorStop(1, tint.replace("A", "0"));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  blotch("rgba(240,180,92,A)", 26, 30, 110, 0.45); // golden highlights
  blotch("rgba(168,95,31,A)", 30, 24, 90, 0.5); // darker toasted
  blotch("rgba(138,78,22,A)", 16, 14, 46, 0.5); // deep brown spots
  blotch("rgba(255,214,140,A)", 14, 10, 34, 0.4); // pale glossy spots
  // small dark flecks (crust / seasoning)
  for (let i = 0; i < 700; i++) {
    const a = 0.10 + rnd() * 0.25;
    ctx.fillStyle = rnd() > 0.6 ? `rgba(90,50,20,${a})` : `rgba(60,35,15,${a})`;
    const s = 1 + rnd() * 3;
    ctx.fillRect(rnd() * w, rnd() * h, s, s);
  }
  // fine speckle
  for (let i = 0; i < 1600; i++) {
    const a = 0.03 + rnd() * 0.05;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,220,150,${a})` : `rgba(80,45,15,${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.6, 1.6);
  }
}

let foodCache: THREE.CanvasTexture | null = null;

export function foodTexture() {
  if (foodCache) return foodCache;
  const { c, ctx } = makeCanvas(512, 256);
  drawFood(ctx, 512, 256);
  foodCache = toTexture(c, true);
  return foodCache;
}

// ----------------------------------------------------------- steam (P21) ----
// Fix pass #2: the v1 steam was solid SPHERES with emissive white — they
// shaded as grey balls in a vertical column. Real steam is a soft sprite:
// bright core fading radially to transparent, no hard edge, no shading.
// One radial-gradient alpha texture, reused by every steam sprite.
let steamCache: THREE.CanvasTexture | null = null;

export function steamTexture() {
  if (steamCache) return steamCache;
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.5, "rgba(255,255,255,0.5)");
  g.addColorStop(0.8, "rgba(255,255,255,0.15)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  steamCache = toTexture(c, false);
  return steamCache;
}

// Wisp variant for the P21 steam column (fix pass #4c): white core with a
// soft cool-grey-blue outer ring, in ONE texture (coloured gradient
// stops). Measured reason: a white-only wisp CANNOT read against the
// white base band / counter directly above the mound (~210-230 luminance
// — max possible white delta is +35 in a ~25 px core, and my eye test of
// the 4b still failed it at a fast glance: the column's lower segment
// vanished, so the visible upper segment read as cavity glow again, not
// steam FROM the food). The ring goes DARKER than the white band (visible
// soft edge) while the white core carries the segment against the mid-grey
// cavity — so the column reads continuously from the mound top up. Ring
// v2: the first ring (lum ~170, alpha 0.55) measured ~0 delta in the
// white-band zone — too weak at puff opacity 0.43-0.81. Now alpha 0.75,
// cooler/darker blue (140,165,185, lum ~160), expected delta ~-40 against
// white. The column stays NARROW (0.3-0.58 world units); the fog-bank
// failure was width (1.8u puffs), not tint.
let steamWispCache: THREE.CanvasTexture | null = null;

export function steamWispTexture() {
  if (steamWispCache) return steamWispCache;
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.9)");
  g.addColorStop(0.55, "rgba(140,165,185,0.75)");
  g.addColorStop(0.8, "rgba(140,165,185,0.28)");
  g.addColorStop(1, "rgba(140,165,185,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  steamWispCache = toTexture(c, false);
  return steamWispCache;
}

// Vertical gradient overlay for the wall: dark #12291F at the top fading
// to transparent — smooth, single-instance (no repeat), so it cannot band.
let wallGradientCache: THREE.CanvasTexture | null = null;

export function wallGradientTexture() {
  if (wallGradientCache) return wallGradientCache;
  const { c, ctx } = makeCanvas(16, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(18,41,31,0.9)");
  g.addColorStop(0.65, "rgba(18,41,31,0)");
  g.addColorStop(1, "rgba(18,41,31,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
  wallGradientCache = toTexture(c, true);
  return wallGradientCache;
}

// ------------------------------------------------------------------ env ----
// Custom studio environment (no network): emissive panels + a dark shell,
// baked to a PMREM env map. Same layout as the realism sample; the shell is
// a muted dark green-grey (#33413A) so reflections keep the PhysicAI green
// tone instead of the sample's warm brown.
export function makeStudioEnv(): THREE.Scene {
  const scene = new THREE.Scene();
  const panel = (
    color: string,
    intensity: number,
    pos: [number, number, number],
    size: [number, number],
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel("#fff2dd", 6, [0, 6, 8], [12, 7]); // big warm softbox, front-top
  panel("#cfe4ff", 2.5, [-9, 2, 1], [6, 4]); // cool fill, left
  panel("#ffd9a0", 3, [6, 4, -6], [6, 5]); // warm rim, back-right
  panel("#5a3a1a", 1.2, [0, -7, 0], [10, 10]); // dim warm floor bounce
  // Horizon bounce cards all around (a face normal sweeping horizontally
  // must never reflect a dark wall).
  panel("#ffe8c8", 3, [-7, 1.5, 6], [7, 4]); // front-left
  panel("#ffe8c8", 3, [7, 1.5, 6], [7, 4]); // front-right
  panel("#ffe8c8", 2.5, [-7, 2, -6], [7, 4]); // back-left
  panel("#ffe8c8", 2.5, [7, 2, -6], [7, 4]); // back-right
  // Centre panels on the camera axis: a flat face pointing at the camera
  // reflects straight back (+Z); a flat-lying face reflects up-back (-Z).
  panel("#fff2dd", 3.5, [0, 1, 9], [10, 6]); // behind camera
  panel("#fff2dd", 2.5, [0, 3, -9], [10, 6]); // centre-back
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(34, 22, 34),
    new THREE.MeshBasicMaterial({ color: "#33413A", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

// Install the PMREM studio env SYNCHRONOUSLY in onCreated + an extra
// advance(). MUST NOT live in a useEffect (see header). Sets ONLY
// environment + environmentIntensity — background and fog stay as the JSX
// declares them (#12291F).
export function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeStudioEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.5;
  state.advance(performance.now());
  pmrem.dispose();
}
