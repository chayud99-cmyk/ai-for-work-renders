// TexturedChar — Stage-1 Kaltun-level probe for PhysicAI.
// 1080x1920, 24fps, 120 frames, no audio. Visuals only.
// Question under test: can a TEXTURED rigged character + bloom/DoF
// post-processing run inside Remotion/R3F on the fast GH path, and does the
// character read as detailed (not flat colors) at 360px phone scale?
//
// Character: Quaternius "Wizard" (RPG Character Pack, CC0 1.0 — LICENSE in
// public/assets/QUATERNIUS-LICENSE.txt; source page
// https://quaternius.com/packs/rpgcharacters.html — "free to use in both
// personal and commercial projects"). 1024x1024 embedded PNG body texture,
// 512x512 staff texture, 15 baked clips. We play Idle (0-1.5s) then Spell2
// (cast gesture, arms raised — a demonstrator presenting something), looped
// to 5s, crossfaded 0.5s. Pose is a pure function of the frame (no clock).
//
// Post: raw `postprocessing` lib (EffectComposer + BloomEffect +
// DepthOfFieldEffect), driven manually in a priority-1 useFrame. The
// @react-three/postprocessing wrapper was REMOVED: its N8AO/SSR bundles
// reference THREE.WebGLMultipleRenderTargets, which three 0.187 deleted,
// so the Remotion webpack bundle failed even though Bloom/DoF never use it.
//
// Environment: a wizard's study — flagstone floor, stone-block back wall,
// wooden table with books + potion bottle, two wall torches (flickering
// point lights), a levitating glowing orb (the "physics object" the wizard
// demonstrates), drifting dust motes. No bare primitives: every surface has
// a procedural canvas texture or a real material treatment.
// Lighting: warm key + cool rim + hemisphere + torch/ orb point lights.
// Tone mapping: ACES Filmic. Shadows: soft.
//
// Proven pattern reused from the farmer probe (remotion-blender-class):
// GLB/.gltf loaded in the composition (NOT inside the Canvas), gated by a
// delayRender handle; advance(performance.now()) synchronously, THEN
// continueRender(handle). staticFile() for public assets.
// gl:'swangle' in remotion.config.ts. frameloop='never' via ThreeCanvas.

import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from "postprocessing";

export const FPS = 24;
export const W = 1080;
export const H = 1920;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ------------------------------------------------------------ asset gates --

export type GltfStatus = "idle" | "pending" | "loaded" | "failed";

function useGltf(url: string): {
  gltf: GLTF | null;
  handle: number;
  status: GltfStatus;
  error: string | null;
} {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [status, setStatus] = useState<GltfStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [handle] = useState(() => delayRender(`gltf:${url}`));
  useEffect(() => {
    let alive = true;
    setStatus("pending");
    new GLTFLoader()
      .loadAsync(url)
      .then((g) => {
        if (!alive) return;
        setStatus("loaded");
        // NOTE: do NOT continueRender here. setGltf schedules a React
        // re-render; with frameloop='never' the canvas only re-renders
        // after an explicit invalidate, so continuing here captures the
        // frame BEFORE the model is in the tree. The Scene effect below
        // invalidates and continues the render after the new tree has
        // rendered (advance + continueRender).
        setGltf(g);
      })
      .catch((e) => {
        console.error("GLTF load failed:", url, e);
        if (alive) {
          setStatus("failed");
          setError(String((e as Error)?.message ?? e));
          continueRender(handle);
        }
      });
    return () => {
      alive = false;
    };
  }, [url, handle]);
  return { gltf, handle, status, error };
}

// ------------------------------------------------------- procedural env -----
// Synchronous warm-interior env (PMREM from emissive panels) — applied in
// onCreated so EVERY frame has a valid env. No HDRI here: the scene is
// indoors (a study), a dawn-sky HDRI would be wrong, and the farmer probe
// already showed the HDRI's visual contribution was never isolated.
function makeInteriorEnv(): THREE.Scene {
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
  panel("#ffb36b", 6, [3, 5, 5], [10, 7]); // warm torch key, front right
  panel("#ff9a3c", 3.5, [-4, 3, 4], [6, 5]); // warm fill, front left
  panel("#7fd4ff", 1.6, [-2, 2, -5], [6, 4]); // cool magic glow, back
  panel("#5a6a8a", 1.2, [0, 6, -4], [10, 6]); // cool top
  panel("#6a4a28", 1.0, [0, -6, 0], [12, 12]); // floor bounce
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(30, 20, 30),
    new THREE.MeshBasicMaterial({ color: "#3a2a18", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeInteriorEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.55;
  state.scene.fog = new THREE.Fog(0x191009, 9, 26);
  state.advance(performance.now());
  pmrem.dispose();
}

// -------------------------------------------------------------- character ---
// Wizard: ~3.0 units tall in model space (feet y=0). Scaled 0.62 -> ~1.86.
// Clips: Idle 3.12s, Spell2 1.46s (cast, arms raised). Blend is a pure
// function of frame: Idle 0-1.5s, crossfade 1.5-2.0s, Spell2 looped 2.0-5.0s.
const WIZ_SCALE = 0.62;
const SPELL_START = 1.5; // s
const SPELL_FADE = 0.5; // s

function Wizard({ gltf }: { gltf: GLTF }): React.ReactElement {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf]);
  const clips = useMemo(() => {
    const idle = THREE.AnimationClip.findByName(gltf.animations, "Idle");
    const spell = THREE.AnimationClip.findByName(gltf.animations, "Spell2");
    const idleAction = idle ? mixer.clipAction(idle) : null;
    const spellAction = spell ? mixer.clipAction(spell) : null;
    idleAction?.play();
    spellAction?.play();
    return { idle: idleAction, spell: spellAction, idleDur: idle?.duration ?? 3.12, spellDur: spell?.duration ?? 1.46 };
  }, [gltf, mixer]);

  // Staff-tip glow orb: parented to the staff mesh itself so it follows the
  // cast. Staff mesh local bounds: z -1.36..+0.79 (a long cylinder along
  // local Z); the tip is the -Z end — verified visually in stills round 1.
  const staffTipRef = React.useRef<THREE.Group>(null);
  const staffMesh = useMemo(() => {
    let found: THREE.Object3D | null = null;
    gltf.scene.traverse((o) => {
      if (o.name === "Wizard_Staff") found = o;
    });
    return found;
  }, [gltf]);

  useEffect(() => {
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        // Same Quaternius scaled-armature rig as the farmer: skinned-mesh
        // bounding spheres are centimeter-scale, so disable culling.
        mesh.frustumCulled = false;
      }
    });
  }, [gltf]);

  // Spell strength 0..1, pure function of frame (drives the glows too).
  const spellW = ss((t - SPELL_START) / SPELL_FADE);

  useFrame(() => {
    if (clips.idle) {
      clips.idle.time = t % clips.idleDur;
      clips.idle.setEffectiveWeight(1 - spellW);
    }
    if (clips.spell) {
      clips.spell.time =
        t < SPELL_START ? 0 : (t - SPELL_START) % clips.spellDur;
      clips.spell.setEffectiveWeight(spellW);
    }
    mixer.update(0);
  });

  // The wizard stands right of center (x +0.7), facing the camera 3/4
  // (Quaternius forward is +Z; rotation-y ~0.35 turns him slightly to his
  // left so we see his face and the staff in his right hand).
  return (
    <group position={[0.7, 0, 0.1]} rotation={[0, 0.35, 0]} scale={WIZ_SCALE}>
      <primitive object={gltf.scene} />
      {/* staff-tip glow: attached to the staff mesh node */}
      {staffMesh ? (
        <primitive object={staffMesh}>
          <group position={[0, 0, -1.28]}>
            <mesh>
              <sphereGeometry args={[0.09, 16, 12]} />
              <meshBasicMaterial
                color={new THREE.Color("#ffd27f").multiplyScalar(1.2 + spellW * 2.2)}
                toneMapped={false}
              />
            </mesh>
            <pointLight
              color="#ffb84d"
              intensity={1.5 + spellW * 14}
              distance={5}
              decay={2}
            />
          </group>
        </primitive>
      ) : null}
    </group>
  );
}

// --------------------------------------------------------------- camera -----
function CameraRig(): React.ReactElement | null {
  const camera = useThree((s) => s.camera);
  const frame = useCurrentFrame();
  const k = ss(frame / 119);
  camera.position.set(0.3 - 0.25 * k, 1.62 - 0.1 * k, 6.7 - 0.3 * k);
  camera.lookAt(0.1, 1.1, 0);
  return null;
}

// ------------------------------------------------------------ environment ---
// Procedural canvas textures: flat colors read as diagrams, mottled +
// structured textures don't. All seeded (deterministic).

function canvasTexture(
  draw: (ctx: CanvasRenderingContext2D, rnd: () => number) => void,
  repeat: [number, number],
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  draw(ctx, mulberry32(c.width + c.height));
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

function Study(): React.ReactElement {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const spellW = ss((t - SPELL_START) / SPELL_FADE);

  const textures = useMemo(() => {
    // Flagstone floor: irregular stones + grout + speckle.
    const floor = canvasTexture((ctx, rnd) => {
      ctx.fillStyle = "#3d3831";
      ctx.fillRect(0, 0, 512, 512);
      const cols = 4;
      const rows = 4;
      for (let r = 0; r < rows; r++) {
        for (let cI = 0; cI < cols; cI++) {
          const g = 58 + Math.floor(rnd() * 26);
          ctx.fillStyle = `rgb(${g + 8},${g},${g - 6})`;
          const x = cI * 128 + (r % 2) * 32;
          const y = r * 128;
          ctx.fillRect(x + 3, y + 3, 122, 122);
          for (let i = 0; i < 90; i++) {
            ctx.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.12})`;
            ctx.fillRect(x + rnd() * 122, y + rnd() * 122, 2 + rnd() * 3, 2 + rnd() * 3);
          }
        }
      }
    }, [5, 5]);
    // Stone-block wall: offset courses + mortar + speckle.
    const wall = canvasTexture((ctx, rnd) => {
      ctx.fillStyle = "#2e2a25";
      ctx.fillRect(0, 0, 512, 512);
      const bh = 64;
      for (let r = 0; r < 8; r++) {
        const off = r % 2 ? 64 : 0;
        for (let cI = -1; cI < 5; cI++) {
          const g = 66 + Math.floor(rnd() * 30);
          ctx.fillStyle = `rgb(${g + 10},${g + 2},${g - 8})`;
          ctx.fillRect(cI * 128 + off + 3, r * bh + 3, 122, bh - 6);
          for (let i = 0; i < 40; i++) {
            ctx.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.1})`;
            ctx.fillRect(cI * 128 + off + rnd() * 122, r * bh + rnd() * (bh - 6), 2 + rnd() * 3, 2 + rnd() * 3);
          }
        }
      }
    }, [4, 2]);
    // Wood planks: horizontal bands + grain streaks + knots.
    const wood = canvasTexture((ctx, rnd) => {
      ctx.fillStyle = "#5a3a1c";
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 8; r++) {
        const base = 82 + Math.floor(rnd() * 22);
        ctx.fillStyle = `rgb(${base + 18},${base - 12},${base - 44})`;
        ctx.fillRect(0, r * 64 + 2, 512, 60);
        for (let i = 0; i < 26; i++) {
          ctx.strokeStyle = `rgba(40,20,8,${0.12 + rnd() * 0.2})`;
          ctx.lineWidth = 1 + rnd() * 1.5;
          ctx.beginPath();
          const y = r * 64 + 6 + rnd() * 52;
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(170, y + (rnd() - 0.5) * 8, 340, y + (rnd() - 0.5) * 8, 512, y);
          ctx.stroke();
        }
      }
    }, [2, 1]);
    return { floor, wall, wood };
  }, []);

  const motes = useMemo(() => {
    const rnd = mulberry32(77);
    return Array.from({ length: 42 }, () => ({
      x: -3 + rnd() * 6,
      y: 0.3 + rnd() * 3.2,
      z: -2.5 + rnd() * 4.5,
      s: 0.012 + rnd() * 0.02,
      ph: rnd() * Math.PI * 2,
      sp: 0.05 + rnd() * 0.12,
    }));
  }, []);

  // Orb (the demonstrated object): bobs + spins, brightens with the spell.
  const orbY = 1.18 + 0.09 * Math.sin(t * 1.4);
  const orbGlow = 1.0 + spellW * 1.6;
  const torchFlicker = (ph: number) => 1 + 0.16 * Math.sin(t * 5.1 + ph) + 0.08 * Math.sin(t * 11.7 + ph * 2);

  return (
    <>
      {/* floor */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial map={textures.floor} roughness={0.95} metalness={0} />
      </mesh>
      {/* back wall */}
      <mesh receiveShadow position={[0, 2.2, -3.4]}>
        <planeGeometry args={[16, 5.2]} />
        <meshStandardMaterial map={textures.wall} roughness={0.95} metalness={0} />
      </mesh>
      {/* side walls (implied depth, keep the void out) */}
      <mesh receiveShadow position={[-4.6, 2.2, -0.6]} rotation={[0, Math.PI / 2.6, 0]}>
        <planeGeometry args={[9, 5.2]} />
        <meshStandardMaterial map={textures.wall} roughness={0.95} metalness={0} />
      </mesh>
      <mesh receiveShadow position={[4.6, 2.2, -0.6]} rotation={[0, -Math.PI / 2.6, 0]}>
        <planeGeometry args={[9, 5.2]} />
        <meshStandardMaterial map={textures.wall} roughness={0.95} metalness={0} />
      </mesh>

      {/* torches on the back wall */}
      {[
        { x: -1.55, ph: 0 },
        { x: 1.55, ph: 2.1 },
      ].map((tc) => (
        <group key={tc.x} position={[tc.x, 0, -3.25]}>
          <mesh castShadow position={[0, 1.55, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 0.7, 10]} />
            <meshStandardMaterial color="#4a2c12" roughness={0.9} metalness={0} />
          </mesh>
          <mesh position={[0, 2.02, 0]} scale={[1, torchFlicker(tc.ph), 1]}>
            <coneGeometry args={[0.16, 0.55, 10]} />
            <meshBasicMaterial color="#ff9a3c" toneMapped={false} />
          </mesh>
          <mesh position={[0, 2.02, 0]} scale={[0.55, torchFlicker(tc.ph) * 0.8, 0.55]}>
            <coneGeometry args={[0.12, 0.4, 10]} />
            <meshBasicMaterial color="#ffe9a8" toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, 2.05, 0.35]}
            color="#ff9a3c"
            intensity={10 * torchFlicker(tc.ph)}
            distance={8}
            decay={2}
          />
        </group>
      ))}

      {/* wooden table, wizard's left */}
      <group position={[-0.85, 0, 0.35]}>
        <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
          <boxGeometry args={[1.7, 0.09, 0.95]} />
          <meshStandardMaterial map={textures.wood} roughness={0.85} metalness={0} />
        </mesh>
        {[
          [-0.75, -0.38],
          [0.75, -0.38],
          [-0.75, 0.38],
          [0.75, 0.38],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} castShadow position={[x, 0.38, z]}>
            <boxGeometry args={[0.09, 0.76, 0.09]} />
            <meshStandardMaterial color="#4a2e14" roughness={0.9} metalness={0} />
          </mesh>
        ))}
        {/* books on the table */}
        {[
          { p: [0.45, 0.86, -0.2] as const, r: 0.15, c: "#7a2e2e" },
          { p: [0.42, 0.95, -0.18] as const, r: -0.1, c: "#2e4a6b" },
          { p: [-0.55, 0.86, 0.22] as const, r: 0.5, c: "#3d5a2e" },
        ].map((b, i) => (
          <mesh key={i} castShadow position={[b.p[0], b.p[1], b.p[2]]} rotation={[0, b.r, 0]}>
            <boxGeometry args={[0.42, 0.09, 0.3]} />
            <meshStandardMaterial color={b.c} roughness={0.8} metalness={0} />
          </mesh>
        ))}
        {/* potion bottle: glass-ish body + emissive liquid */}
        <group position={[-0.1, 0.82, 0.28]}>
          <mesh castShadow position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.09, 0.11, 0.28, 14]} />
            <meshStandardMaterial color="#cfe8d8" roughness={0.15} metalness={0} transparent opacity={0.55} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.075, 0.09, 0.16, 14]} />
            <meshBasicMaterial color={new THREE.Color("#7fe0a8").multiplyScalar(1.1)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.035, 0.05, 0.08, 10]} />
            <meshStandardMaterial color="#6b4a26" roughness={0.8} metalness={0} />
          </mesh>
        </group>
      </group>

      {/* levitating orb — the demonstrated object */}
      <group position={[-0.85, orbY, 0.35]}>
        <mesh rotation={[0, t * 0.5, 0]}>
          <sphereGeometry args={[0.17, 24, 18]} />
          <meshBasicMaterial color={new THREE.Color("#7fd4ff").multiplyScalar(orbGlow)} toneMapped={false} />
        </mesh>
        <mesh rotation={[0.6, t * 0.8, 0]}>
          <torusGeometry args={[0.26, 0.012, 8, 40]} />
          <meshBasicMaterial color={new THREE.Color("#a8e4ff").multiplyScalar(0.8 + spellW)} toneMapped={false} />
        </mesh>
        <pointLight color="#7fd4ff" intensity={2.5 + spellW * 9} distance={6} decay={2} />
      </group>

      {/* dust motes drifting in the torchlight */}
      {motes.map((m, i) => (
        <mesh
          key={i}
          position={[
            m.x + 0.25 * Math.sin(t * m.sp * 2 + m.ph),
            m.y + 0.18 * Math.sin(t * m.sp + m.ph * 2),
            m.z,
          ]}
        >
          <sphereGeometry args={[m.s, 6, 6]} />
          <meshBasicMaterial color="#ffe0b0" transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

// Post: bloom (glow) + depth of field (wizard sharp, wall soft), driven by
// the RAW postprocessing lib (not the @react-three/postprocessing wrapper:
// the wrapper 2.16.3's N8AO/SSR bundles reference
// THREE.WebGLMultipleRenderTargets, which three 0.187 removed, so the
// Remotion webpack bundle fails even though Bloom/DoF never touch it.
// The raw lib has no such reference — verified by grep.)
// Manual composer in a priority-1 useFrame (takeover render): with
// frameloop='never' the composer's render runs when advance() fires.
function PostFX(): React.ReactElement | null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const composer = useMemo(() => {
    const c = new EffectComposer(gl, {
      multisampling: 0, // SwiftShader MSAA is slow; bloom softens edges
      frameBufferType: THREE.HalfFloatType,
    });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      intensity: 0.8,
      luminanceThreshold: 0.5,
      luminanceSmoothing: 0.25,
      radius: 0.7,
    });
    const dof = new DepthOfFieldEffect(camera, {
      focusDistance: 6.4,
      focusRange: 1.2,
      bokehScale: 5.0,
    });
    // NOTE (final, after round 3): NO target — rounds 1-2 WITH target showed
    // zero blur; round 3 WITHOUT target (range 0.4 / bokeh 10) blurred the
    // wall AND the wizard. The wizard's depth span is ~0.8 units, so
    // focusRange 1.2 (slab 5.8-7.0 around focus 6.4) keeps his whole body
    // sharp while the wall (9.8, 3.4 beyond focus) still blurs. No more
    // stills rounds per the probe's max-3 rule — the DoF is verified from
    // the rendered clip's extracted frames instead.
    c.addPass(new EffectPass(camera, bloom, dof));
    return c;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame(() => {
    composer.render();
  }, 1);

  return null;
}

// ------------------------------------------------------------------ scene ---
function Scene({
  gltf,
  gltfHandle,
}: {
  gltf: GLTF | null;
  gltfHandle: number;
}): React.ReactElement {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (!gltf) return undefined;
    advance(performance.now());
    continueRender(gltfHandle);
    return undefined;
  }, [gltf, gltfHandle, advance]);
  return (
    <>
      <CameraRig />
      {/* key: warm torch-like, casts the soft shadow */}
      <directionalLight
        position={[3, 5, 4]}
        intensity={2.2}
        color="#ffd9a0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0002}
        shadow-radius={4}
      />
      {/* cool rim from the back (the magic glow side) */}
      <directionalLight position={[-4, 3, -5]} intensity={0.7} color="#9db8ff" />
      <hemisphereLight args={["#8a97b8", "#4a3421", 0.35]} />

      <Study />
      {gltf ? <Wizard gltf={gltf} /> : null}

      {/* POST: bloom + DoF via the manual composer (see PostFX). */}
      <PostFX />
    </>
  );
}

export const TexturedChar: React.FC = () => {
  const { width, height } = useVideoConfig();
  const { gltf, handle: gltfHandle } = useGltf(
    staticFile("assets/Wizard.gltf"),
  );
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="soft"
        camera={{ fov: 40, near: 0.1, far: 90, position: [0.3, 1.62, 6.7] }}
        onCreated={setupEnv}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <Scene gltf={gltf} gltfHandle={gltfHandle} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
