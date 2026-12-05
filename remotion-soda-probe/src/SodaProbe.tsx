// SodaProbe — 5s realism probe: CO2 bubbles rising in a glass of soda.
// 1080x1920, 24fps, 120 frames, no audio. Visuals only.
// Question under test: do the bubbles read as REAL bubbles at phone scale
// (~360px) and at full res — not plastic balls, not glowing ovals (the P21
// steam failure: a stack of discrete hard-edged bright-white ovals with a
// blue glow halo). Every bubble must be INSIDE the liquid and anchored to
// a nucleation stream.
//
// Bubble technique switch (flip between still batches, do not rebuild):
//   'transmission' — MeshPhysicalMaterial transmission + thickness + ior.
//   'fresnel'      — custom fresnel-rim shader + in-shader specular lobe.
// v1 ships 'transmission' (task order); fall back to 'fresnel' if it is too
// slow / broken under swangle (SwiftShader software GL).
//
// Reused from the gold-coin sample (proven): PMREM studio env built
// synchronously in onCreated (+ extra advance), wood table textures,
// swangle + 120s delayRender timeout, shadows="soft" (PCF fallback).

import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { woodTextures } from "./textures";

export const FPS = 24;
export const W = 1080;
export const H = 1920;

const BUBBLE_TECH: "transmission" | "fresnel" = "fresnel"; // explicit union: tsc narrows a bare const literal and then flags the other branch

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ------------------------------------------------- living surface (Rule 14) ---
// The v3 probe's surface is a flat disc + a flat meniscus band — the exact
// tempelan defect the Bos flagged on LF02's sea (5 Dec 16:13). The living
// surface displaces a segmented disc with two travelling sine waves and
// recomputes the normals analytically, so the specular highlight moves with
// the waves (displacing vertices alone leaves flat normals and the surface
// still reads as a photograph). The same formula lives in JS (waveHeight)
// so the foam rides the waves instead of floating above the troughs.
// v2 (Bos 5 Dec 16:52 — circled area: surface + meniscus + rim "masih
// belum realistis"): WAVE_AMP 0.016 -> 0.02 + a third high-frequency ripple
// so the specular breaks into travelling glints ON the surface, + a dish
// concavity (real liquid in a glass is concave: the rim climbs the wall,
// the centre sits lower). The JS waveHeight must match the shader exactly
// (foam rides it).
const WAVE_AMP = 0.02;
const DISH_DEPTH = 0.06; // v3: 0.02 -> 0.06 (deeper concavity vs the hole read)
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

// Deterministic PRNG (same mulberry32 as the sample).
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
// Custom studio environment (copied from the coin sample — RoomEnvironment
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
  // Window glow, upper left.
  const glow = ctx.createRadialGradient(120, 110, 10, 120, 110, 240);
  glow.addColorStop(0, "rgba(255,244,214,0.85)");
  glow.addColorStop(0.5, "rgba(255,236,190,0.30)");
  glow.addColorStop(1, "rgba(255,236,190,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  // Sage tile backsplash band, lower third (behind the tabletop line).
  // Muted on purpose: the band must read as a kitchen, not a flat green wall.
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

// ------------------------------------------------------------ bubble model ---
// Glass: radius 1.05, height 2.7, bottom on the table (y=0).
// Liquid: radius 0.98, top at y=2.3 (surface), bottom y=0.06.
const GLASS_R = 1.05;
const GLASS_H = 2.7;
const LIQ_R = 0.98;
const LIQ_TOP = 2.3;
const LIQ_BOT = 0.06;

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
  // 4 bottom anchors (nucleation points on the glass floor).
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.25 + rnd() * 0.55;
    s.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y0: LIQ_BOT + 0.03 });
  }
  // 1 lower-wall anchor (bubbles also nucleate on the glass wall).
  s.push({ x: 0.86, z: -0.3, y0: 0.55 });
  return s;
})();

const BUBBLES: Bubble[] = (() => {
  const rnd = mulberry32(1337);
  const b: Bubble[] = [];
  STREAMS.forEach((_, si) => {
    const n = 11 + Math.floor(rnd() * 4); // 11–14 per stream
    for (let i = 0; i < n; i++) {
      b.push({
        stream: si,
        r0: 0.022 + rnd() * 0.024, // 0.022–0.046 at birth
        riseDur: 2.1 + rnd() * 1.1, // 2.1–3.2 s to reach the surface
        offset: rnd() * 3.2, // staggered ages so streams look continuous
        phase: rnd() * Math.PI * 2,
        wobbleAmp: 0.015 + rnd() * 0.03,
      });
    }
  });
  return b;
})();

// Foam at the surface: small bubbles clustered at the liquid top, bobbing.
const FOAM: { x: number; z: number; r: number; phase: number }[] = (() => {
  const rnd = mulberry32(99);
  const f: { x: number; z: number; r: number; phase: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.88;
    f.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: 0.028 + rnd() * 0.03, phase: rnd() * Math.PI * 2 });
  }
  return f;
})();

// Bubble state at time t: accelerating rise (buoyancy), growth with height,
// horizontal wobble that grows as the bubble rises. u in [0,1] along the rise.
function bubbleState(b: Bubble, t: number) {
  const age = (t + b.offset) % b.riseDur;
  const u = age / b.riseDur;
  const s = STREAMS[b.stream];
  const y = lerp(s.y0, LIQ_TOP - 0.02, Math.pow(u, 1.6)); // accelerating
  const r = b.r0 * (1 + 0.9 * u); // grows as it rises (pressure drops)
  const wob = b.wobbleAmp * u * Math.sin(age * 7 + b.phase);
  const wobZ = b.wobbleAmp * 0.6 * u * Math.cos(age * 6.3 + b.phase);
  return { x: s.x + wob, y, z: s.z + wobZ, r, u };
}

// ------------------------------------------------------- bubble materials ---
// Fresnel-rim shader (technique 2): bright rim + in-shader specular lobe,
// mostly transparent centre. No blue glow, no hard-edged oval.
const fresnelBubbleMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    rimColor: { value: new THREE.Color("#dcefff") },
    lightDir: { value: new THREE.Vector3(0.45, 0.75, 0.6).normalize() },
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
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      vec3 n = normalize(vN);
      vec3 v = normalize(vV);
      float fres = pow(1.0 - abs(dot(n, v)), 2.0);
      vec3 l = normalize((viewMatrix * vec4(lightDir, 0.0)).xyz);
      float spec = pow(max(dot(reflect(-l, n), v), 0.0), 60.0);
      vec3 col = rimColor * fres * 1.15 + vec3(1.0) * spec * 1.6;
      float a = 0.10 + fres * 0.72 + spec * 0.45;
      gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    }
  `,
});

const transmissionBubbleMaterial = new THREE.MeshPhysicalMaterial({
  transmission: 1.0,
  thickness: 0.12,
  roughness: 0.03,
  ior: 1.33, // water/CO2-ish
  metalness: 0,
  transparent: true,
  depthWrite: false,
  envMapIntensity: 1.4,
  specularIntensity: 1.2,
  color: "#ffffff",
  attenuationColor: new THREE.Color("#cfe8ff"),
  attenuationDistance: 1.5,
});

// ------------------------------------------------- living-surface materials --
// v3 ROUND 3 (LAST round — stills r2 read): r2 improved the numbers (palest
// strip B +62 -> +36) but the disc STILL reads as a pale hole at 360 px.
// And the r2 specular cut never applied: tsc proved `specularIntensity`
// does not exist on MeshStandardMaterial in three 0.187 (the CLI rendered
// anyway — the unknown prop was silently ignored). Round 3 uses the right
// tool: MeshPhysicalMaterial, which HAS specularIntensity + specularColor.
// specularIntensity 0.25 cuts the mirror to a quarter; specularColor is
// tinted amber (#d8a050) so whatever specular remains is amber, not white
// cream. Everything else stays at r2 values (color #6b3a0d, roughness 0.4,
// opacity 0.9, env 0, dish 0.06). If THIS still reads as a hole, the disc
// approach is dead — stop and report (bowl / transmission volume next).
function makeLivingSurfaceMaterial(uTime: { value: number }): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#6b3a0d",
    transparent: true,
    opacity: 0.9,
    roughness: 0.4,
    metalness: 0,
    envMapIntensity: 0,
    specularIntensity: 0.25,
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
       if (length(vSurfXY) > 0.98) discard;`,
    );
  };
  return mat;
}

// Meniscus v2 (Bos 5 Dec 16:52: v1 reads as a THICK ORANGE RUBBER BAND):
// thin (tube 0.012, ~4 px at 360 px) + subtle + SAME material family as the
// liquid (#b5771f, not saturated orange) + hugging the glass wall (r 0.975,
// y just above the surface) so it reads as the liquid climbing the glass,
// not a separate object floating above it. Undulation amplitude matched to
// the v2 surface rim (±0.039) so the ring stays glued to the surface edge.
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
         transformed.z += 0.027 * sin(ang * 3.0 + uTime * 2.2) + 0.012 * sin(ang * 7.0 - uTime * 3.1);
       }`,
    );
  };
  return mat;
}

const CameraRig: React.FC<{ t: number; dur: number; living: boolean }> = ({ t, dur, living }) => {
  const camera = useThree((s) => s.camera);
  // Slow dolly-in, no zoom float. Non-living keeps the EXACT v3 numbers
  // (0.1 drift, 5s) so the 5s probe still renders identically; living gets
  // a slightly longer drift + a gentle lateral sway so the frame is never
  // static over 10s. Living camera sits +0.5 higher (round-1 lesson): at
  // y=2.3 the camera is BELOW the liquid surface (y=2.35) so the surface
  // disc is seen edge-on and the waves are invisible except at the rim.
  // At y~2.8 the view looks ~11 deg down onto the surface, so the disc,
  // its travelling specular, and the undulating meniscus are all visible.
  // v2: camera +0.25 higher again (yBase 3.05, ~13 deg down) so more of the
  // surface itself is visible — the v1 11 deg view foreshortens the disc so
  // much the waves only read at the rim (Bos 5 Dec 16:52).
  const k = ss(t / dur);
  const drift = living ? 0.12 : 0.1;
  const sway = living ? 0.05 * Math.sin(t * 0.45) : 0;
  const yBase = living ? 3.05 : 2.3;
  camera.position.set(0.25 - drift * k + sway, yBase - 0.1 * k, 8.2 - 0.5 * k);
  camera.lookAt(0, 1.25, 0);
  return null;
};

const Scene: React.FC<{ living: boolean }> = ({ living }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const wood = woodTextures();
  const backdrop = React.useMemo(() => kitchenBackdropTexture(), []);
  // Shared time ref for the wave shaders (living only; created always so
  // hooks stay unconditional — the materials are only used when living).
  const uTime = React.useMemo(() => ({ value: 0 }), []);
  const livingSurfaceMat = React.useMemo(() => makeLivingSurfaceMaterial(uTime), [uTime]);
  const livingMeniscusMat = React.useMemo(() => makeLivingMeniscusMaterial(uTime), [uTime]);
  uTime.value = t;
  const bubbleMat = {
    transmission: transmissionBubbleMaterial,
    fresnel: fresnelBubbleMaterial,
  }[BUBBLE_TECH]; // record lookup, not a comparison: tsc narrows the const literal and flags `=== "transmission"` as TS2367
  return (
    <>
      <CameraRig t={t} dur={living ? 10 : 5} living={living} />
      {/* key light: warm, casts the shadow */}
      <directionalLight
        position={[4, 6, 3]}
        intensity={2.4}
        color="#ffe3c0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-bias={-0.0002}
        shadow-radius={4}
      />
      <directionalLight position={[-5, 3, 2]} intensity={0.4} color="#cfe4ff" />
      <directionalLight position={[0, 4, -6]} intensity={0.9} color="#ffd9a0" />
      <pointLight position={[0, 2, 5]} intensity={8} distance={12} decay={2} color="#ffdfae" />
      <hemisphereLight args={["#3a2c20", "#1a120c", 0.35]} />

      {/* kitchen wall backdrop (warm, real context — never a black void) */}
      <mesh position={[0, 5.5, -6.5]}>
        <planeGeometry args={[30, 17]} />
        <meshBasicMaterial map={backdrop} />
      </mesh>

      {/* wooden table — indexed attaches (R3F does not auto-array multiple
          materials; the last one wins without attach="material-N").
          v3: deeper walnut (was #4a2c15) so the transparent glass base
          reads against the wood instead of melting into it. */}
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

      {/* v3: dark slate coaster under the glass — the contrast fix. The
          glass base sat straight on light wood and its lower edge vanished
          (Bos 5 Dec 14:36: "gelasnya juga terlalu nyatu ke kayu"). A dark
          disc under the glass gives the transparent base something dark to
          read against. Opaque, so no renderOrder/depthWrite worries. The
          soda group sits +0.05 so the glass bottom rests on the coaster. */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <cylinderGeometry args={[1.5, 1.52, 0.05, 64]} />
        <meshStandardMaterial color="#262b30" roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh receiveShadow position={[0, 0.008, 0]}>
        <cylinderGeometry args={[1.56, 1.56, 0.016, 64]} />
        <meshStandardMaterial color="#1b1f22" roughness={0.6} metalness={0.05} />
      </mesh>

      {/* soft contact shadow grounding the glass (v3: on the coaster top) */}
      <ContactShadows
        position={[0, 0.052, 0]}
        opacity={0.8}
        scale={5}
        blur={1.8}
        far={2.2}
        resolution={1024}
        color="#000000"
      />

      {/* ---- the soda ---- */}
      <group position={[0, 0.05, 0]}>
        {/* liquid: amber-brown, transparent standard material (NOT
            transmission — it must appear inside the transmission buffer so
            the glass and transmission bubbles refract amber, not backdrop).
            depthWrite FALSE + renderOrder 1: the glass front wall (transmission
            pass) writes depth first — with depthWrite true the liquid's
            fragments behind the wall would fail the depth test and vanish
            (that was the v1 bug: the liquid and surface were invisible). */}
        <mesh
          position={[0, LIQ_BOT + (LIQ_TOP - LIQ_BOT) / 2, 0]}
          renderOrder={1}
        >
          <cylinderGeometry args={[LIQ_R, LIQ_R, LIQ_TOP - LIQ_BOT, 64, 1, false]} />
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
        {/* liquid top surface: LIVING when living=true — a 48x48 segmented
            disc displaced by two travelling sine waves (vertex shader) with
            analytic normals, so the specular moves with the waves; the disc
            is cut circular in the fragment shader (discard outside r=0.98).
            The v3 flat circle is kept for the 5s probe (living=false). */}
        {living ? (
          <mesh position={[0, LIQ_TOP, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4} material={livingSurfaceMat}>
            <planeGeometry args={[LIQ_R * 2, LIQ_R * 2, 48, 48]} />
          </mesh>
        ) : (
          <mesh position={[0, LIQ_TOP, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
            <circleGeometry args={[LIQ_R, 64]} />
            <meshStandardMaterial color="#8a4d12" transparent opacity={0.7} roughness={0.05} metalness={0} envMapIntensity={1.1} depthWrite={false} />
          </mesh>
        )}
        {/* meniscus ring where the liquid meets the glass: LIVING undulates
            around the ring (angle sines, ±0.026 — matched to the surface rim)
            instead of sitting as a flat band. */}
        {living ? (
          <mesh position={[0, LIQ_TOP + 0.008, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4} material={livingMeniscusMat}>
            <torusGeometry args={[LIQ_R - 0.005, 0.012, 8, 64]} />
          </mesh>
        ) : (
          <mesh position={[0, LIQ_TOP + 0.015, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
            <torusGeometry args={[LIQ_R - 0.02, 0.035, 10, 64]} />
            <meshStandardMaterial color="#c07f2e" transparent opacity={0.65} roughness={0.1} metalness={0} depthWrite={false} />
          </mesh>
        )}

        {/* glass wall: transmission, thin, ior 1.5. depthWrite FALSE — see
            the liquid comment: the front wall must not depth-kill the
            liquid, surface, or bubbles behind it. */}
        <mesh position={[0, GLASS_H / 2, 0]}>
          <cylinderGeometry args={[GLASS_R, GLASS_R * 0.96, GLASS_H, 64, 1, true]} />
          <meshPhysicalMaterial
            transmission={1.0}
            thickness={0.05}
            roughness={0.04}
            ior={1.5}
            metalness={0}
            transparent
            side={THREE.DoubleSide}
            envMapIntensity={1.5}
            specularIntensity={1.0}
            depthWrite={false}
          />
        </mesh>
        {/* glass bottom disc */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[GLASS_R * 0.96, 64]} />
          <meshPhysicalMaterial
            transmission={1.0}
            thickness={0.08}
            roughness={0.05}
            ior={1.5}
            metalness={0}
            transparent
            envMapIntensity={1.0}
            depthWrite={false}
          />
        </mesh>
        {/* glass rim v2 (Bos 5 Dec 16:52: the rim must read as glass WITH
            THICKNESS, not a single flat white line): two thin edge tori
            (outer + inner wall edge) + a flat annulus for the wall-top face,
            so the top edge reads as a glass wall with two surfaces. */}
        <mesh position={[0, GLASS_H, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
          <torusGeometry args={[GLASS_R, 0.009, 8, 64]} />
          <meshStandardMaterial color="#e8f2ff" transparent opacity={0.35} roughness={0.05} metalness={0} envMapIntensity={1.6} depthWrite={false} />
        </mesh>
        <mesh position={[0, GLASS_H, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
          <torusGeometry args={[GLASS_R - 0.035, 0.009, 8, 64]} />
          <meshStandardMaterial color="#d8e8f8" transparent opacity={0.3} roughness={0.05} metalness={0} envMapIntensity={1.4} depthWrite={false} />
        </mesh>
        <mesh position={[0, GLASS_H, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <ringGeometry args={[GLASS_R - 0.035, GLASS_R, 64]} />
          <meshStandardMaterial color="#dce8f5" transparent opacity={0.22} roughness={0.05} metalness={0} envMapIntensity={1.4} depthWrite={false} />
        </mesh>
        {/* v3: base-edge highlight — a bright ring at the glass bottom
            corner so the base reads as a separate object against the dark
            coaster (the v2 failure: the lower edge disappeared into the
            wood). Same trick as the rim torus, at the bottom. r2: thinner
            + fainter + lower (true bottom corner) — r1's 0.02/0.6 ring at
            the liquid-bottom line read as a painted white halo. */}
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
          <torusGeometry args={[GLASS_R * 0.97, 0.012, 10, 64]} />
          <meshStandardMaterial color="#d8e8f8" transparent opacity={0.32} roughness={0.05} metalness={0} envMapIntensity={1.2} depthWrite={false} />
        </mesh>

        {/* rising bubbles — one shared sphere geometry, per-bubble scale.
            Technique is BUBBLE_TECH (transmission v1, fresnel fallback). */}
        {BUBBLES.map((b, i) => {
          const s = bubbleState(b, t);
          return (
            <mesh key={i} position={[s.x, s.y, s.z]} scale={[s.r, s.r, s.r]} material={bubbleMat} renderOrder={2}>
              <sphereGeometry args={[1, 24, 18]} />
            </mesh>
          );
        })}

        {/* foam cluster at the surface: tiny bubbles bobbing on the liquid.
            Living: foam rides the surface waves (waveHeight at its x/z) so
            it never floats above a wave trough. */}
        {FOAM.map((f, i) => {
          const bob = 0.012 * Math.sin(t * 3.1 + f.phase) + (living ? waveHeight(f.x, f.z, t) : 0);
          return (
            <mesh
              key={`f${i}`}
              position={[f.x, LIQ_TOP + 0.015 + bob, f.z]}
              scale={[f.r, f.r * 0.8, f.r]}
              material={bubbleMat}
              renderOrder={3}
            >
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
          );
        })}
      </group>
    </>
  );
};

export const SodaProbe: React.FC<{ living?: boolean }> = ({ living = false }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#e8cfa0" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="soft"
        gl={{ antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 60, position: [0.25, 2.3, 8.2] }}
        style={{ backgroundColor: "#e8cfa0" }}
        onCreated={setupEnv}
      >
        <Scene living={living} />
      </ThreeCanvas>
      {/* photographic vignette (CSS gradient, not an image) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 42%, transparent 60%, rgba(0,0,0,0.22) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// 10s "living liquid" sample (Rule 14 proof, Bos order 5 Dec 16:18):
// same glass/bubbles/coaster as the 5s probe, but the liquid surface and
// meniscus are alive (vertex waves + analytic normals) and the camera
// drifts for the full 10s. 240 frames.
export const LivingLiquid: React.FC = () => <SodaProbe living />;
