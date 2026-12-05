// Part 22 — FULL 3D: soda sprays when the bottle is shaken (CO2, 4 atm).
// 1080x1920, 24fps, 22.00s (528 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - PET soda bottle (lathe profile — radially symmetric, so the silhouette
//   reads the same from EVERY camera angle, Rule 13): flat base, straight
//   body, curved shoulder, narrow neck, raised lip, red screw cap, white
//   label band reading "SODA". A real 600 ml PET bottle is ~3.5x taller
//   than wide; ours is 3.3 tall x 2.0 wide (same ratio at phone scale).
// - Amber soda inside (living surface + fresnel bubbles, inherited from the
//   proven soda-bubble probe v3 + living-liquid v3 — same technique, NOT
//   rebuilt: depthWrite:false + explicit renderOrder liquid 1 / bubbles 2 /
//   foam 3 / surface 4; MeshPhysicalMaterial surface specularIntensity 0.25,
//   specularColor amber #d8a050, roughness 0.4, color #6b3a0d, opacity 0.9,
//   env 0, dish 0.06).
// - The bottle SHAKES (rotation oscillation, no hand — the physics object
//   carries the video; a character costs more time than it adds here), the
//   cap twists off and flies onto the table, a spray jet of bubbles + foam
//   bursts from the neck, the liquid level drops, bubbles go frenzy then
//   settle. Second smaller fizz at the "Tutup dibuka" beat.
// - Kitchen context (warm cream wall + window glow + sage tiles + walnut
//   table, inherited from the probe) — never a black void.
//
// RULE 13 FIDELITY: the bottle is a lathe of a real PET bottle profile —
// base, body, shoulder curve, neck, lip, cap, label. Verified against a
// real PET bottle silhouette in local stills before the full render (see
// package §3): at 360 px the silhouette MUST read as a soda bottle (not a
// cylinder, not a vase) from the front AND the broadside (lathe symmetry
// makes every angle identical by construction).
//
// MATERIAL LESSONS from P19/P21 + the probes (do not regress):
// - metalness <= 0.7, roughness ~0.3-0.4, bright base colour, ambient >= 0.5.
// - Transparent materials: depthWrite FALSE + explicit renderOrder, or the
//   liquid/bubbles behind the PET wall vanish (probe v1 bug).
// - Foam/steam: white-only radial gradient, NO coloured halo, NO emissive,
//   peak opacity ~0.55/puff (P21 steam failure: hard white ovals + blue halo).

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { C, FPS, H, W, guard, type CamOverride, type P22Props, type Timeline } from "./timeline";
import { woodTextures } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Opacity window with 0.15 s fades (mirrors P18/P19/P21 win()).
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

// ---------------------------------------------------------------- env ------
// Custom studio environment (copied from the soda probe — RoomEnvironment
// leaves camera-facing surfaces black). Built synchronously in onCreated:
// @remotion/three sets frameloop='never' while rendering, so an effect-set
// env never appears in a captured still.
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
  panel("#fff2dd", 6, [0, 6, 8], [12, 7]);
  panel("#cfe4ff", 2.5, [-9, 2, 1], [6, 4]);
  panel("#ffd9a0", 3, [6, 4, -6], [6, 5]);
  panel("#5a3a1a", 1.2, [0, -7, 0], [10, 10]);
  panel("#ffe8c8", 3, [-7, 1.5, 6], [7, 4]);
  panel("#ffe8c8", 3, [7, 1.5, 6], [7, 4]);
  panel("#ffe8c8", 2.5, [-7, 2, -6], [7, 4]);
  panel("#ffe8c8", 2.5, [7, 2, -6], [7, 4]);
  panel("#fff2dd", 3.5, [0, 1, 9], [10, 6]);
  panel("#fff2dd", 2.5, [0, 3, -9], [10, 6]);
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(34, 22, 34),
    new THREE.MeshBasicMaterial({ color: "#6b4a26", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

export function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeStudioEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.55;
  state.scene.background = new THREE.Color("#e8cfa0");
  state.scene.fog = new THREE.Fog(0xe8cfa0, 10, 22);
  state.advance(performance.now());
  pmrem.dispose();
}

// ------------------------------------------------------- kitchen backdrop ---
// Warm kitchen wall (NOT a black void): vertical cream gradient + soft
// window glow upper-left + a sage tile backsplash band behind the table.
// (Inherited from the soda probe — same kitchen, same table.)
function kitchenBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#f7ead0");
  g.addColorStop(0.55, "#ecd3a4");
  g.addColorStop(1, "#d3ac72");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const glow = ctx.createRadialGradient(120, 110, 10, 120, 110, 240);
  glow.addColorStop(0, "rgba(255,244,214,0.85)");
  glow.addColorStop(0.5, "rgba(255,236,190,0.30)");
  glow.addColorStop(1, "rgba(255,236,190,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#a8b89a";
  ctx.fillRect(0, 330, 512, 182);
  const rnd = mulberry32(7);
  for (let y = 330; y < 512; y += 36) {
    for (let x = 0; x < 512; x += 72) {
      const shade = 0.95 + rnd() * 0.1;
      ctx.fillStyle = `rgb(${Math.round(157 * shade)},${Math.round(176 * shade)},${Math.round(138 * shade)})`;
      ctx.fillRect(x + 2, y + 2, 68, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Label texture: white band, amber stripes, "SODA" twice (front + back —
// the cylinder wraps 360 deg, so one panel would leave the back blank).
// NO numbers on the label (every on-screen number must be spoken — P21
// lesson; the only number in the video is the "4×" pill, which IS spoken).
function labelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FBF7EE";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#E8A020";
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 230, 512, 26);
  ctx.fillStyle = "#1E7A46";
  ctx.font = "bold 72px 'DejaVu Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // CylinderGeometry u=0 (canvas x=0/512) faces the camera; u=0.5 (x=256)
  // is the back. TWO words only, front + back. Loop #3 math (measured):
  // canvas 512px = 2*pi*1.01 = 6.35 units, so 1px = 0.0124 units; "SODA"
  // at 72px is ~175px = 2.17 units wide, fits the front arc (3.17 units)
  // with margin. v2 drew FOUR words at 64px (spacing 128px < word width
  // ~150px): the neighbours OVERLAPPED into gibberish ("DSAO"). v1 drew
  // two words at 96px (~220px = 2.73 units): just inside the arc but the
  // outer strokes sat on the curving sides and clipped at the silhouette.
  // 72px is the fit. The 90-deg side shows the blank band between the two
  // words (a real label edge), not gibberish.
  ctx.fillText("SODA", 0, 128);
  ctx.fillText("SODA", 512, 128);
  ctx.fillText("SODA", 256, 128);
  // Small fizz dots under each word.
  ctx.fillStyle = "#E8A020";
  for (const cx of [0, 512, 256]) {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 32 + i * 16, 196, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft white radial gradient (foam / spray puffs) — white-only, no halo.
function foamTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.55, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ------------------------------------------------------------ bottle model ---
// PET bottle, lathe profile (radius, height). Real 600 ml PET: H/D ~3.5;
// ours 3.30 tall x 2.00 wide. Base y=0 sits on the table.
const BOTTLE_PROFILE: [number, number][] = [
  [0.0, 0.0], [0.7, 0.0], [0.88, 0.04], [0.97, 0.16], [1.0, 0.4],
  [1.0, 2.0], [0.98, 2.25], [0.9, 2.5], [0.7, 2.72], [0.5, 2.88],
  [0.4, 3.0], [0.38, 3.1], [0.38, 3.24], [0.42, 3.24], [0.42, 3.3],
];
const NECK_TOP = 3.3;
const LIQ_R = 0.92; // liquid radius inside the body
const LIQ_TOP0 = 2.2; // liquid level before the spray
const LIQ_TOP1 = 1.95; // liquid level after the spray (soda sprayed out)

// ------------------------------------------------------- living surface ----
// Inherited from living-liquid v3 (same numbers): WAVE_AMP 0.02, dish 0.06,
// MeshPhysicalMaterial specularIntensity 0.25, specularColor amber #d8a050,
// roughness 0.4, color #6b3a0d, opacity 0.9, env 0.
const WAVE_AMP = 0.02;
const DISH_DEPTH = 0.06;
function waveHeight(wx: number, wz: number, t: number): number {
  const x = wx;
  const y = -wz;
  const w1 = Math.sin(x * 4.0 + t * 1.9) * Math.sin(y * 3.0 + t * 1.3);
  const w2 = 0.6 * Math.sin(x * 7.0 - t * 2.6 + y * 5.0);
  const w3 = 0.35 * Math.sin(x * 11.0 + t * 3.4 + y * 9.0);
  const r2 = x * x + y * y;
  const dish = -DISH_DEPTH * (1 - r2 / (LIQ_R * LIQ_R));
  return WAVE_AMP * (w1 + w2 + w3) + dish;
}

function makeLivingSurfaceMaterial(uTime: { value: number }): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#6b3a0d",
    transparent: true,
    opacity: 0.9,
    roughness: 0.55,
    metalness: 0,
    envMapIntensity: 0,
    specularIntensity: 0.12,
    specularColor: "#d8a050",
    depthWrite: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = ("uniform float uTime;\nvarying vec2 vSurfXY;\n" + shader.vertexShader)
      .replace(
        "#include <common>",
        `#include <common>
         float waveH(vec2 p, float t) {
           float w1 = sin(p.x * 4.0 + t * 1.9) * sin(p.y * 3.0 + t * 1.3);
           float w2 = 0.6 * sin(p.x * 7.0 - t * 2.6 + p.y * 5.0);
           float w3 = 0.35 * sin(p.x * 11.0 + t * 3.4 + p.y * 9.0);
           return ${WAVE_AMP.toFixed(3)} * (w1 + w2 + w3);
         }
         float dishH(vec2 p) {
           return -${DISH_DEPTH.toFixed(3)} * (1.0 - dot(p, p) / ${(LIQ_R * LIQ_R).toFixed(4)});
         }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
         {
           vec2 p = position.xy;
           float t = uTime;
           float dhdx = ${WAVE_AMP.toFixed(3)} * (4.0 * cos(p.x * 4.0 + t * 1.9) * sin(p.y * 3.0 + t * 1.3) + 0.6 * 7.0 * cos(p.x * 7.0 - t * 2.6 + p.y * 5.0) + 0.35 * 11.0 * cos(p.x * 11.0 + t * 3.4 + p.y * 9.0));
           float dhdy = ${WAVE_AMP.toFixed(3)} * (3.0 * sin(p.x * 4.0 + t * 1.9) * cos(p.y * 3.0 + t * 1.3) + 0.6 * 5.0 * cos(p.x * 7.0 - t * 2.6 + p.y * 5.0) + 0.35 * 9.0 * cos(p.x * 11.0 + t * 3.4 + p.y * 9.0));
           dhdx += ${(2 * DISH_DEPTH).toFixed(2)} * p.x / ${(LIQ_R * LIQ_R).toFixed(4)};
           dhdy += ${(2 * DISH_DEPTH).toFixed(2)} * p.y / ${(LIQ_R * LIQ_R).toFixed(4)};
           objectNormal = normalize(vec3(-dhdx, -dhdy, 1.0));
         }`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vSurfXY = position.xy;
         transformed.z += waveH(position.xy, uTime) + dishH(position.xy);`,
      );
    shader.fragmentShader = ("varying vec2 vSurfXY;\n" + shader.fragmentShader).replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
       if (length(vSurfXY) > ${LIQ_R.toFixed(2)}) discard;`,
    );
  };
  return mat;
}

function makeLivingMeniscusMaterial(uTime: { value: number }): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: "#b5771f",
    transparent: true,
    opacity: 0.6,
    roughness: 0.06,
    metalness: 0,
    envMapIntensity: 1.3,
    depthWrite: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = ("uniform float uTime;\n" + shader.vertexShader).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       {
         float ang = atan(position.y, position.x);
         transformed.z += 0.015 * sin(ang * 3.0 + uTime * 2.2) + 0.006 * sin(ang * 7.0 - uTime * 3.1);
       }`,
    );
  };
  return mat;
}

// ------------------------------------------------------- bubble materials ---
// Fresnel-rim shader (probe v3, SHIPPED — reads at 360 px, unlike
// transmission). Two instances so the frenzy set can fade independently:
// each carries a uOpacity uniform updated per frame.
function makeFresnelMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      rimColor: { value: new THREE.Color("#dcefff") },
      lightDir: { value: new THREE.Vector3(0.45, 0.75, 0.6).normalize() },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 rimColor;
      uniform vec3 lightDir;
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(vV);
        float fres = pow(1.0 - abs(dot(n, v)), 2.0);
        vec3 l = normalize((viewMatrix * vec4(lightDir, 0.0)).xyz);
        float spec = pow(max(dot(reflect(-l, n), v), 0.0), 60.0);
        vec3 col = rimColor * fres * 1.15 + vec3(1.0) * spec * 1.6;
        float a = 0.16 + fres * 0.85 + spec * 0.45;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * uOpacity);
      }
    `,
  });
}

// ------------------------------------------------------------ bubble data ---
type Stream = { x: number; z: number; y0: number };
type Bubble = {
  stream: number;
  r0: number;
  riseDur: number;
  offset: number;
  phase: number;
  wobbleAmp: number;
};

const STREAMS: Stream[] = (() => {
  const rnd = mulberry32(42);
  const s: Stream[] = [];
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.2 + rnd() * 0.45;
    s.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y0: 0.13 });
  }
  s.push({ x: 0.78, z: -0.3, y0: 0.55 });
  return s;
})();

function makeBubbles(seed: number, perStream: number, riseMin: number, riseSpan: number): Bubble[] {
  const rnd = mulberry32(seed);
  const b: Bubble[] = [];
  STREAMS.forEach((_, si) => {
    const n = perStream + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      b.push({
        stream: si,
        r0: 0.028 + rnd() * 0.027, // 0.028-0.055 at birth (v1 0.020-0.042 read as brown dots at phone scale)
        riseDur: riseMin + rnd() * riseSpan,
        offset: rnd() * riseMin,
        phase: rnd() * Math.PI * 2,
        wobbleAmp: 0.012 + rnd() * 0.025,
      });
    }
  });
  return b;
}
// Calm set: always visible (the soda is carbonated even before the shake).
const CALM_BUBBLES = makeBubbles(1337, 7, 2.1, 1.1);
// Frenzy set: fast risers, faded in by the shake, out as the fizz settles.
const FRENZY_BUBBLES = makeBubbles(777, 8, 0.9, 0.6);

function bubbleState(b: Bubble, t: number, top: number) {
  const age = (t + b.offset) % b.riseDur;
  const u = age / b.riseDur;
  const s = STREAMS[b.stream];
  const y = lerp(s.y0, top - 0.02, Math.pow(u, 1.6));
  const r = b.r0 * (1 + 0.9 * u);
  const wob = b.wobbleAmp * u * Math.sin(age * 7 + b.phase);
  const wobZ = b.wobbleAmp * 0.6 * u * Math.cos(age * 6.3 + b.phase);
  return { x: s.x + wob, y, z: s.z + wobZ, r, u };
}

// Foam at the surface: small bubbles clustered at the liquid top, bobbing.
const FOAM: { x: number; z: number; r: number; phase: number }[] = (() => {
  const rnd = mulberry32(99);
  const f: { x: number; z: number; r: number; phase: number }[] = [];
  for (let i = 0; i < 20; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.8;
    f.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: 0.026 + rnd() * 0.028, phase: rnd() * Math.PI * 2 });
  }
  return f;
})();

// Spray particles: burst from the neck at spray_w (and a smaller one at
// open_w). Each has a fixed angle + speeds; position is analytic in
// burst time, so no per-frame state.
const SPRAY: { a: number; v: number; vh: number; r0: number; ph: number }[] = (() => {
  const rnd = mulberry32(2026);
  const p: { a: number; v: number; vh: number; r0: number; ph: number }[] = [];
  for (let i = 0; i < 36; i++) {
    p.push({
      a: (i / 36) * Math.PI * 2 + rnd() * 0.5,
      v: 2.2 + rnd() * 1.8,
      vh: 0.5 + rnd() * 0.9,
      r0: 0.03 + rnd() * 0.04,
      ph: rnd() * Math.PI * 2,
    });
  }
  return p;
})();
const SPRAY2: { a: number; v: number; vh: number; r0: number; ph: number }[] = (() => {
  const rnd = mulberry32(515);
  const p: { a: number; v: number; vh: number; r0: number; ph: number }[] = [];
  for (let i = 0; i < 18; i++) {
    p.push({
      a: (i / 18) * Math.PI * 2 + rnd() * 0.6,
      v: 1.2 + rnd() * 0.8,
      vh: 0.3 + rnd() * 0.5,
      r0: 0.025 + rnd() * 0.03,
      ph: rnd() * Math.PI * 2,
    });
  }
  return p;
})();

// Foam column puffs (P21 steam pattern, white-only, no halo).
const FOAM_PUFFS = [
  { x: -0.05, z: 0.1, ph: 0.0 },
  { x: 0.04, z: 0.14, ph: 0.14 },
  { x: -0.02, z: 0.06, ph: 0.29 },
  { x: 0.06, z: 0.12, ph: 0.43 },
  { x: -0.03, z: 0.08, ph: 0.57 },
  { x: 0.02, z: 0.16, ph: 0.71 },
];

// ------------------------------------------------------------- camera rig ---
// Keyframe times come from the ANCHORS (not fixed numbers) so the camera
// beats follow the narration: the angle holds through the hook sentence
// (hook_end), the dolly pushes in for the bubble close-up (bubble_w to
// bubble_end), holds through the opening beat (open_end), and pulls back to
// the wide end pose across the transition (trans_w to trans_end).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; cam?: CamOverride; A: Record<string, number> }> = ({ t, cam, A }) => {
  const camera = useThree((s) => s.camera);
  const angle = cam
    ? cam.angle
    : interpolate(t, [0, A.hook_end, 8, 12, 15, 22], [-0.08, -0.08, -0.02, 0.0, 0.03, -0.05]);
  const dist = cam
    ? (cam.dist ?? 11.0)
    : interpolate(t, [0, A.bubble_w, A.bubble_end, A.open_end, A.trans_w, A.trans_end, 22],
        [11.0, 10.6, 9.6, 9.9, 10.4, 11.0, 11.0]);
  const y = cam
    ? (cam.y ?? 4.0)
    : interpolate(t, [0, A.bubble_w, A.trans_end, 22], [4.0, 3.4, 4.0, 4.0]);
  const lookY = cam
    ? (cam.lookY ?? 1.8)
    : interpolate(t, [0, A.bubble_w, A.trans_end, 22], [1.8, 2.0, 1.8, 1.8]);
  const lookZ = cam ? (cam.lookZ ?? 0) : 0;
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, lookY, lookZ);
  return null;
};

// Shake envelope 0..1: ramps up at shake_w, holds until just before the
// spray, dies out just after the cap pops.
const shakeAmp = (A: Record<string, number>, t: number): number => {
  if (t < A.shake_w) return 0;
  if (t < A.shake_w + 0.3) return sstep((t - A.shake_w) / 0.3);
  if (t < A.spray_w - 0.2) return 1;
  if (t < A.spray_w + 0.6) return 1 - sstep((t - (A.spray_w - 0.2)) / 0.8);
  return 0;
};

// Frenzy envelope 0..1 for the fast-bubble set: in with the shake, full
// through the spray + bubble beats, settling to a 0.25 fizz by the end.
const frenzy01 = (A: Record<string, number>, t: number): number => {
  if (t < A.shake_w) return 0;
  if (t < A.spray_w) return sstep((t - A.shake_w) / (A.spray_w - A.shake_w));
  if (t < A.open_end) return 1;
  if (t < A.end_last) return 1 - 0.75 * sstep((t - A.open_end) / (A.end_last - A.open_end));
  return 0.25;
};

// Spray intensity 0..1: sharp in at spray_w, gone by spray_w + 2.2 s.
const spray01 = (A: Record<string, number>, t: number): number => {
  const dt = t - A.spray_w;
  if (dt < 0 || dt > 2.2) return 0;
  if (dt < 0.15) return dt / 0.15;
  return 1 - sstep((dt - 0.15) / 2.05);
};

// Second fizz at the "Tutup dibuka" beat: 0..1 over 1.2 s.
const fizz01 = (A: Record<string, number>, t: number): number => {
  const dt = t - A.open_w;
  if (dt < 0 || dt > 1.2) return 0;
  if (dt < 0.1) return dt / 0.1;
  return 1 - sstep((dt - 0.1) / 1.1);
};

// Liquid level: full until the spray, drops as soda leaves the bottle.
const liquidLevel = (A: Record<string, number>, t: number): number => {
  if (t < A.spray_w) return LIQ_TOP0;
  if (t < A.spray_w + 2.0) return lerp(LIQ_TOP0, LIQ_TOP1, sstep((t - A.spray_w) / 2.0));
  return LIQ_TOP1;
};

// Cap pose (relative to the bottle top, inside the shake group):
// on the neck until the spray, then it twists off and flies onto the table
// to the left, landing on its side — and STAYS there (the visible
// consequence; the bottle itself returns to rest like frame 0).
const capPose = (A: Record<string, number>, t: number): {
  pos: [number, number, number];
  rot: [number, number, number];
} => {
  if (t < A.spray_w - 0.4) return { pos: [0, NECK_TOP + 0.17, 0], rot: [0, 0, 0] };
  if (t < A.spray_w) {
    const u = (t - (A.spray_w - 0.4)) / 0.4;
    return { pos: [0, NECK_TOP + 0.17 + 0.06 * u, 0], rot: [0, -u * Math.PI * 2, 0] };
  }
  if (t < A.spray_w + 0.9) {
    const u = (t - A.spray_w) / 0.9;
    return {
      pos: [-1.55 * u, lerp(NECK_TOP + 0.23, 0.42, u) + 1.6 * Math.sin(Math.PI * u), -0.5 * u],
      rot: [0, -Math.PI * 2 * (1 - u) + 0.3 * u, (Math.PI / 2) * u],
    };
  }
  // v2 landing: back-left (-1.55, 0.42, -0.5), axis along X so the ridged
  // side faces the camera. v1 landed at (-1.6, 0.42, 0.8) with rot [pi/2, 0,
  // 0.6] — axis along Z, flat circular face toward the camera: it read as
  // a giant red disc half out of frame.
  return { pos: [-1.55, 0.42, -0.5], rot: [0, 0.3, Math.PI / 2] };
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const amp = shakeAmp(A, t);
  const rotZ = 0.13 * amp * Math.sin(t * 21);
  const rotX = 0.05 * amp * Math.sin(t * 17 + 1.3);
  const posX = 0.06 * amp * Math.sin(t * 23);
  const level = liquidLevel(A, t);
  const frenzy = frenzy01(A, t);
  const spray = spray01(A, t);
  const fizz = fizz01(A, t);
  const cap = capPose(A, t);
  const camAngle = interpolate(t, [0, A.hook_end, 8, 12, 15, 22], [-0.08, -0.08, -0.02, 0.0, 0.03, -0.05]);

  const wood = woodTextures();
  const backdrop = useMemo(() => kitchenBackdropTexture(), []);
  const labelTex = useMemo(() => labelTexture(), []);
  const foamTex = useMemo(() => foamTexture(), []);
  const uTime = useMemo(() => ({ value: 0 }), []);
  const surfaceMat = useMemo(() => makeLivingSurfaceMaterial(uTime), [uTime]);
  const meniscusMat = useMemo(() => makeLivingMeniscusMaterial(uTime), [uTime]);
  const calmMat = useMemo(() => makeFresnelMaterial(), []);
  const frenzyMat = useMemo(() => makeFresnelMaterial(), []);
  uTime.value = t;
  (calmMat.uniforms.uOpacity as { value: number }).value = 1;
  (frenzyMat.uniforms.uOpacity as { value: number }).value = frenzy;
  const bottleGeo = useMemo(() => {
    const pts = BOTTLE_PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  return (
    <>
      <fog attach="fog" args={["#e8cfa0", 10, 22]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4, 6, 3]}
        intensity={2.2}
        color="#ffe3c0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[-5, 3, 2]} intensity={0.4} color="#cfe4ff" />
      <directionalLight position={[0, 4, -6]} intensity={0.8} color="#ffd9a0" />
      <pointLight position={[0, 2, 5]} intensity={6} distance={12} decay={2} color="#ffdfae" />
      <hemisphereLight args={["#3a2c20", "#1a120c", 0.35]} />

      {/* kitchen wall backdrop (warm, real context — never a black void) */}
      <mesh position={[0, 5.5, -6.5]}>
        <planeGeometry args={[30, 17]} />
        <meshBasicMaterial map={backdrop} />
      </mesh>

      {/* wooden table — indexed attaches (R3F does not auto-array multiple
          materials; the last one wins without attach="material-N").
          Deeper walnut (probe v3) so the bottle base reads against it. */}
      <mesh receiveShadow position={[0, -0.3, 0]}>
        <boxGeometry args={[14, 0.6, 14]} />
        <meshStandardMaterial attach="material-0" color="#3a2110" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-1" color="#3a2110" roughness={0.85} metalness={0} />
        <meshStandardMaterial
          attach="material-2"
          map={wood.map}
          roughnessMap={wood.roughnessMap}
          roughness={1}
          bumpMap={wood.map}
          bumpScale={0.015}
          metalness={0}
        />
        <meshStandardMaterial attach="material-3" color="#2c1a0c" roughness={0.9} metalness={0} />
        <meshStandardMaterial attach="material-4" color="#3a2110" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-5" color="#3a2110" roughness={0.85} metalness={0} />
      </mesh>
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.75}
        scale={5}
        blur={1.8}
        far={2.2}
        resolution={1024}
        color="#000000"
      />

      {/* ---- the soda bottle (shake group) ---- */}
      <group position={[posX, 0, 0]} rotation={[rotX, 0, rotZ]}>
        {/* PET wall: transmission, thin, ior 1.5. depthWrite FALSE — the
            front wall must not depth-kill the liquid, surface, or bubbles
            behind it (probe v1 bug). */}
        <mesh geometry={bottleGeo} renderOrder={5} castShadow>
          <meshPhysicalMaterial
            transmission={1.0}
            thickness={0.05}
            roughness={0.04}
            ior={1.5}
            metalness={0}
            transparent
            side={THREE.DoubleSide}
            envMapIntensity={1.2}
            specularIntensity={1.0}
            depthWrite={false}
          />
        </mesh>
        {/* dark opening seen down the neck once the cap is off (unlit: reads
            as a dark hole from any angle; the lit standard material read as
            a pale grey "lid" in stills). */}
        <mesh position={[0, 3.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.37, 32]} />
          <meshBasicMaterial color="#140d02" />
        </mesh>
        {/* label band around the body */}
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[1.01, 1.01, 1.15, 64, 1, true]} />
          <meshStandardMaterial map={labelTex} roughness={0.5} metalness={0} />
        </mesh>

        {/* liquid body: amber, transparent standard material (NOT
            transmission — it must appear inside the transmission buffer so
            the PET refracts amber, not backdrop). renderOrder 1. Height
            follows the level via scale (unit-height cylinder). */}
        <mesh
          position={[0, 0.1 + (level - 0.1) / 2, 0]}
          scale={[1, level - 0.1, 1]}
          renderOrder={1}
        >
          <cylinderGeometry args={[LIQ_R, LIQ_R, 1, 64, 1, true]} />
          <meshStandardMaterial
            color="#a8641a"
            transparent
            opacity={0.55}
            roughness={0.08}
            metalness={0}
            envMapIntensity={0.9}
            depthWrite={false}
          />
        </mesh>
        {/* bottom disc closing the open-ended body (camera never looks up
            from below, this only guards the hollow-bottom read). */}
        <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[LIQ_R, 64]} />
          <meshStandardMaterial color="#a8641a" transparent opacity={0.55} roughness={0.08} metalness={0} envMapIntensity={0.9} depthWrite={false} />
        </mesh>
        {/* living surface (waves + dish + analytic normals) + meniscus.
            The group tilts against the shake (slosh) around the surface
            centre. renderOrder 4. */}
        <group position={[0, level, 0]} rotation={[-rotZ * 0.25, 0, rotX * 0.25]}>
          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4} material={surfaceMat}>
            <planeGeometry args={[LIQ_R * 2, LIQ_R * 2, 48, 48]} />
          </mesh>
          <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4} material={meniscusMat}>
            <torusGeometry args={[LIQ_R - 0.005, 0.008, 8, 64]} />
          </mesh>
        </group>

        {/* calm bubbles (always) + frenzy bubbles (shake-driven) */}
        {CALM_BUBBLES.map((b, i) => {
          const s = bubbleState(b, t, level);
          return (
            <mesh key={i} position={[s.x, s.y, s.z]} scale={[s.r, s.r, s.r]} material={calmMat} renderOrder={2}>
              <sphereGeometry args={[1, 24, 18]} />
            </mesh>
          );
        })}
        {frenzy > 0.01 &&
          FRENZY_BUBBLES.map((b, i) => {
            const s = bubbleState(b, t, level);
            return (
              <mesh key={`z${i}`} position={[s.x, s.y, s.z]} scale={[s.r, s.r, s.r]} material={frenzyMat} renderOrder={2}>
                <sphereGeometry args={[1, 24, 18]} />
              </mesh>
            );
          })}

        {/* foam at the surface: rides the waves (waveHeight at its x/z) */}
        {FOAM.map((f, i) => {
          const bob = 0.012 * Math.sin(t * 3.1 + f.phase) + waveHeight(f.x, f.z, t);
          return (
            <mesh
              key={`f${i}`}
              position={[f.x, level + 0.015 + bob, f.z]}
              scale={[f.r, f.r * 0.8, f.r]}
              material={calmMat}
              renderOrder={3}
            >
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
          );
        })}

        {/* spray burst from the neck (cap-pop payoff) */}
        {spray > 0.01 &&
          SPRAY.map((p, i) => {
            const dt = t - A.spray_w;
            const y = NECK_TOP + p.v * dt - 3.2 * dt * dt;
            const rr = p.vh * dt;
            const sc = p.r0 * (1 + dt * 1.5);
            const o = spray * (1 - dt / 2.2);
            if (y < NECK_TOP - 0.1 || o <= 0.01) return null;
            return (
              <mesh
                key={`s${i}`}
                position={[Math.cos(p.a) * rr, y, Math.sin(p.a) * rr]}
                scale={[sc, sc, sc]}
                material={calmMat}
                renderOrder={2}
              >
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
            );
          })}
        {/* foam column above the neck during the spray (white-only puffs) */}
        {spray > 0.01 &&
          FOAM_PUFFS.map((p, i) => {
            const cycle = ((t * 0.9 + p.ph * 1.4) % 1.4) / 1.4;
            const y = NECK_TOP + 0.15 + cycle * 1.5;
            const o = spray * 0.55 * Math.sin(Math.PI * cycle);
            if (o <= 0.01) return null;
            const s = 0.3 + cycle * 0.25;
            return (
              <mesh key={`p${i}`} position={[p.x, y, p.z]} rotation={[0, camAngle, 0]} renderOrder={2}>
                <planeGeometry args={[s, s * 1.6]} />
                <meshBasicMaterial map={foamTex} color="#FFFFFF" transparent opacity={o} depthWrite={false} />
              </mesh>
            );
          })}
        {/* second fizz at the "Tutup dibuka" beat */}
        {fizz > 0.01 &&
          SPRAY2.map((p, i) => {
            const dt = t - A.open_w;
            const y = NECK_TOP + p.v * dt - 3.2 * dt * dt;
            const rr = p.vh * dt;
            const sc = p.r0 * (1 + dt * 1.2);
            const o = fizz * (1 - dt / 1.2);
            if (y < NECK_TOP - 0.1 || o <= 0.01) return null;
            return (
              <mesh
                key={`q${i}`}
                position={[Math.cos(p.a) * rr, y, Math.sin(p.a) * rr]}
                scale={[sc, sc, sc]}
                material={calmMat}
                renderOrder={2}
              >
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
            );
          })}

        {/* red screw cap (twists off at the spray, flies to the table) */}
        <group position={cap.pos} rotation={cap.rot}>
          <mesh castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.34, 32]} />
            <meshStandardMaterial color={C.capRed} roughness={0.35} metalness={0.1} envMapIntensity={0.8} />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43]} rotation={[0, -a, 0]}>
                <boxGeometry args={[0.05, 0.3, 0.04]} />
                <meshStandardMaterial color="#8E1B20" roughness={0.4} metalness={0.1} />
              </mesh>
            );
          })}
        </group>
      </group>

      <CameraRig t={t} cam={cam} A={A} />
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
  // Every on-screen number is spoken: the ONLY number is "4×" (narration
  // "empat kali udara luar" — the pill reads "4× UDARA LUAR"). No "4 ATM"
  // pill: "ATM" is never spoken, and P21's Panel defect #3 (unspoken pill
  // number) must not repeat. No year "1803" on screen either — Henry's law
  // (1803) lives in the description only.
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.spray_w, id: "labels-hook" },
    { t0: A.number_w, t1: A.number_end, id: "pill-pressure" },
    { t0: A.bubble_w, t1: A.bubble_end, id: "pill-bubbles" },
    { t0: A.open_w, t1: A.open_end, id: "pill-drop" },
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
      <div style={{ ...tag, left: 150, opacity: op("labels-hook") }}>BOTOL DIAM</div>
      <div style={{ ...tag, left: 600, opacity: op("labels-hook") }}>MENYEMBUR</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-pressure") }}>
        4× UDARA LUAR
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-bubbles") }}>
        GELEMBUNG MUNCUL
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-drop") }}>
        TEKANAN JATUH
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        SEMBUR atau TENANG?
      </div>
    </>
  );
};

export const P22: React.FC<P22Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 60, position: [0, 4.0, 11.0] }}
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
