// BlenderClass — 5s probe: "Blender quality at Remotion speed".
// 1080x1920, 24fps, 120 frames, no audio. Visuals only.
// Thesis under test: the quality gap vs Blender is NOT the renderer — it is
// (a) PBR materials + lighting, (b) detailed models instead of primitives,
// (c) character rigs/animation. All three run here inside Remotion/R3F.
//
// Character: Quaternius "Farmer" (Ultimate Animated Character Pack, CC0,
// no login — direct GLB via Poly Pizza CDN mirror of the Quaternius asset).
// 62-joint skeleton, 24 baked clips; we play "Walk" deterministically:
// action.time is set from the frame number every frame (pure function of
// frame), so the pose is identical on every render — no clock drift.
// Environment: Poly Haven "kiara_1_dawn" HDRI (CC0, direct download — the
// Poly Haven API was 522, the file CDN works) for PBR reflections/lighting,
// plus a synchronous procedural warm-dawn env as fallback (proven pattern:
// @remotion/three sets frameloop='never', so an effect-set env never appears
// in a captured still unless a delayRender handle blocks the capture).
// Tone mapping: ACES Filmic. Lights: 3-point + hemisphere. Shadows: soft.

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
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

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
// Every async asset is gated by an explicit delayRender handle, so Remotion
// never captures a frame before the asset is parsed and applied. (No
// useGLTF/useEnvironment Suspense — a suspended component can resolve after
// the still is captured under frameloop='never'.)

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
        // frame BEFORE the model is in the tree (the farmer was missing
        // from every round-2 still). The Scene effect below invalidates
        // and continues the render after the new tree has rendered.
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

function HdriEnv(): React.ReactElement | null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const [handle] = useState(() => delayRender("hdri-env"));
  useEffect(() => {
    let alive = true;
    const pmrem = new THREE.PMREMGenerator(gl);
    new RGBELoader()
      .loadAsync(staticFile("assets/kiara_1_dawn_1k.hdr"))
      .then((tex) => {
        if (!alive) return;
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const rt = pmrem.fromEquirectangular(tex);
        scene.environment = rt.texture;
        scene.environmentIntensity = 0.9;
        tex.dispose();
        pmrem.dispose();
        // Same race as the GLB: invalidate so the new env is rendered,
        // then continue after the render has happened.
        invalidate();
        window.setTimeout(() => {
          if (alive) continueRender(handle);
        }, 150);
      })
      .catch((e) => {
        console.error("HDRI load failed, keeping procedural env:", e);
        if (alive) continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [gl, scene, handle, invalidate]);
  return null;
}

// ------------------------------------------------------- procedural env -----
// Synchronous warm-dawn env (PMREM from emissive panels) — applied in
// onCreated so EVERY frame has a valid env even if the HDRI load fails.
function makeDawnEnv(): THREE.Scene {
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
  panel("#fff2dd", 7, [0, 7, 8], [14, 8]); // warm dawn key, high front
  panel("#ffd9a0", 3.5, [7, 4, -6], [7, 5]); // warm bounce, back right
  panel("#bcd4ff", 2.5, [-9, 3, 1], [7, 5]); // cool sky fill, left
  panel("#ffe8c8", 3, [-7, 1.5, 6], [7, 4]);
  panel("#ffe8c8", 3, [7, 1.5, 6], [7, 4]);
  panel("#8a6a42", 1.0, [0, -7, 0], [12, 12]); // ground bounce
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(36, 24, 36),
    new THREE.MeshBasicMaterial({ color: "#7a5a34", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeDawnEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.6;
  state.scene.fog = new THREE.Fog(0xf2c48f, 18, 42);
  state.advance(performance.now());
  pmrem.dispose();
}

// ------------------------------------------------------------- sky dome -----
function SkyDome(): React.ReactElement {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color("#5f9fdf") },
          mid: { value: new THREE.Color("#a8c8e8") },
          bot: { value: new THREE.Color("#ffd9a0") },
        },
        vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
          void main(){
            float h = normalize(vP).y;
            vec3 c = h > 0.12
              ? mix(mid, top, smoothstep(0.12, 0.65, h))
              : mix(bot, mid, smoothstep(-0.08, 0.12, h));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[45, 32, 20]} />
    </mesh>
  );
}

// -------------------------------------------------------------- character ---
// Farmer: 62-joint rig, baked "Walk" clip (~1.33 s). Pose is a pure function
// of the frame: action.time = (frame/24) mod clip duration, mixer.update(0).
// No clock, no drift — the same frame renders the same pose every time.
function Farmer({ gltf }: { gltf: GLTF }): React.ReactElement {
  const frame = useCurrentFrame();
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf]);
  const walk = useMemo(() => {
    const clip = THREE.AnimationClip.findByName(
      gltf.animations,
      "CharacterArmature|Walk",
    );
    if (!clip) return null;
    const action = mixer.clipAction(clip);
    action.play();
    return action;
  }, [gltf, mixer]);

  useEffect(() => {
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        // REQUIRED (measured in Node, test_gltf.mjs): Quaternius geometry
        // is centimeter-scale (bounding-sphere radius 0.002–0.009) under
        // a 100x armature scale. three.js frustum-culls skinned meshes
        // from that tiny sphere, so the whole character vanishes from
        // every still even though the pose is correct (Box3: 1.8 units
        // tall, feet on y=0). Disabling culling on the skinned meshes is
        // the standard fix for scaled-armature rigs.
        mesh.frustumCulled = false;
      }
    });
  }, [gltf]);

  useFrame(() => {
    if (walk && mixer) {
      walk.time = (frame / FPS) % walk.getClip().duration;
      mixer.update(0);
    }
  });

  // Walk path: x -1.8 -> +1.8, slight diagonal z 0.3 -> -0.3. Facing: the
  // Quaternius forward is +Z; rotation-y ~70 deg turns him toward +X with
  // a 3/4 view to the camera (pure profile hides the face; pure front
  // hides the walk). Verified/adjusted from stills.
  const x = interpolate(frame, [0, 119], [-1.8, 1.8]);
  const z = interpolate(frame, [0, 119], [0.3, -0.3]);
  return (
    <primitive
      object={gltf.scene}
      position={[x, 0, z]}
      rotation={[0, 1.22, 0]}
    />
  );
}

// --------------------------------------------------------------- camera -----
function CameraRig({ charX }: { charX: number }): React.ReactElement | null {
  const camera = useThree((s) => s.camera);
  const frame = useCurrentFrame();
  const k = ss(frame / 119);
  camera.position.set(charX * 0.35, 1.75, 7.4 - 0.6 * k);
  camera.lookAt(charX * 0.65, 1.05, 0);
  return null;
}

// ------------------------------------------------------------ environment ---
// Procedural ground textures (canvas): a flat-color ground reads as a
// diagram. Mottled grass + dirt kill the flat look without any download.
function groundTextures(): { grass: THREE.CanvasTexture; dirt: THREE.CanvasTexture } {
  const make = (
    base: string,
    blotches: string[],
    size: number,
    count: number,
  ) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    const rnd = mulberry32(size);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = blotches[Math.floor(rnd() * blotches.length)];
      ctx.globalAlpha = 0.2 + rnd() * 0.3;
      const r = 2 + rnd() * 7;
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const grass = make("#79a05a", ["#6b8f4c", "#86ad66", "#5f8547"], 5, 2600);
  grass.repeat.set(6, 6);
  const dirt = make("#b98d5f", ["#a37a4e", "#c99f6e", "#8f6a42"], 9, 1800);
  dirt.repeat.set(5, 1);
  return { grass, dirt };
}

function Farm(): React.ReactElement {
  const ground = useMemo(() => groundTextures(), []);
  const tufts = useMemo(() => {
    const rnd = mulberry32(11);
    const out: { x: number; z: number; s: number; c: string }[] = [];
    for (let i = 0; i < 16; i++) {
      const x = -5.5 + rnd() * 11;
      let z = -3.5 + rnd() * 5.5;
      if (Math.abs(z) < 1.4) z = z < 0 ? -1.4 - rnd() : 1.4 + rnd(); // keep off the path
      out.push({
        x,
        z,
        s: 0.7 + rnd() * 0.7,
        c: rnd() > 0.5 ? "#5d8a42" : "#6d9a4e",
      });
    }
    return out;
  }, []);
  const flowers = useMemo(() => {
    const rnd = mulberry32(23);
    const cols = ["#e87a9a", "#f2c14e", "#f5f0e6", "#e87a9a", "#f2c14e"];
    return cols.map((c, i) => ({
      x: -3.4 + i * 1.35 + (rnd() - 0.5) * 0.4,
      z: 1.55 + (rnd() - 0.5) * 0.3,
      c,
    }));
  }, []);

  return (
    <>
      {/* grass ground */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial map={ground.grass} roughness={1} metalness={0} />
      </mesh>
      {/* dirt path the farmer walks on */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[16, 2.4]} />
        <meshStandardMaterial map={ground.dirt} roughness={1} metalness={0} />
      </mesh>

      {/* fence along the back */}
      <group position={[0, 0, -3.5]}>
        {[-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6].map((x) => (
          <mesh key={x} castShadow position={[x, 0.575, 0]}>
            <boxGeometry args={[0.14, 1.15, 0.14]} />
            <meshStandardMaterial color="#8a5a2e" roughness={0.85} metalness={0} />
          </mesh>
        ))}
        {[0.55, 0.95].map((y) => (
          <mesh key={y} castShadow position={[0, y, 0]}>
            <boxGeometry args={[12.5, 0.1, 0.06]} />
            <meshStandardMaterial color="#9a6a38" roughness={0.85} metalness={0} />
          </mesh>
        ))}
      </group>

      {/* hay bales */}
      {[
        { p: [-2.6, 0.55, -2.6] as const, r: 0.2 },
        { p: [2.7, 0.55, -2.7] as const, r: -0.15 },
        { p: [-3.4, 0.55, -1.6] as const, r: 0.5 },
      ].map((b, i) => (
        <mesh
          key={i}
          castShadow
          receiveShadow
          position={[b.p[0], b.p[1], b.p[2]]}
          rotation={[0, 0, Math.PI / 2 + b.r]}
        >
          <cylinderGeometry args={[0.55, 0.55, 0.9, 20]} />
          <meshStandardMaterial color="#d9b64a" roughness={0.95} metalness={0} />
        </mesh>
      ))}

      {/* barrel with metal bands */}
      <group position={[2.5, 0, -1.9]}>
        <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.45, 0.5, 1.0, 20]} />
          <meshStandardMaterial color="#7a4a22" roughness={0.8} metalness={0} />
        </mesh>
        {[0.25, 0.75].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.48, 0.03, 8, 24]} />
            <meshStandardMaterial color="#3a3a3a" roughness={0.5} metalness={0.7} />
          </mesh>
        ))}
      </group>

      {/* crates */}
      <group position={[-2.3, 0, -1.4]}>
        <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color="#a9743c" roughness={0.85} metalness={0} />
        </mesh>
        <mesh castShadow position={[0.1, 1.08, 0.05]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.55, 0.55, 0.55]} />
          <meshStandardMaterial color="#96682f" roughness={0.85} metalness={0} />
        </mesh>
      </group>

      {/* tree */}
      <group position={[-3.0, 0, -4.6]}>
        <mesh castShadow position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.18, 0.28, 1.8, 10]} />
          <meshStandardMaterial color="#6b4a26" roughness={0.95} metalness={0} />
        </mesh>
        <mesh castShadow position={[0, 2.5, 0]}>
          <sphereGeometry args={[1.15, 20, 16]} />
          <meshStandardMaterial color="#55853d" roughness={0.95} metalness={0} />
        </mesh>
        <mesh castShadow position={[-0.7, 2.0, 0.2]}>
          <sphereGeometry args={[0.85, 20, 16]} />
          <meshStandardMaterial color="#4a7a36" roughness={0.95} metalness={0} />
        </mesh>
        <mesh castShadow position={[0.7, 2.1, -0.2]}>
          <sphereGeometry args={[0.8, 20, 16]} />
          <meshStandardMaterial color="#5d9445" roughness={0.95} metalness={0} />
        </mesh>
      </group>

      {/* farmhouse, back right — depth, not a void */}
      <group position={[2.0, 0, -5.5]} rotation={[0, -0.15, 0]}>
        <mesh castShadow receiveShadow position={[0, 1.05, 0]}>
          <boxGeometry args={[2.8, 2.1, 2.6]} />
          <meshStandardMaterial color="#f2e3c8" roughness={0.9} metalness={0} />
        </mesh>
        <mesh castShadow position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.35, 1.3, 4]} />
          <meshStandardMaterial color="#a34a2e" roughness={0.9} metalness={0} />
        </mesh>
        <mesh position={[0, 0.6, 1.31]}>
          <planeGeometry args={[0.7, 1.2]} />
          <meshStandardMaterial color="#6b3a1e" roughness={0.85} metalness={0} />
        </mesh>
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} position={[x, 1.4, 1.31]}>
            <planeGeometry args={[0.55, 0.55]} />
            <meshStandardMaterial color="#cfe8f5" roughness={0.2} metalness={0.1} />
          </mesh>
        ))}
        <mesh castShadow position={[0.95, 3.15, -0.4]}>
          <boxGeometry args={[0.4, 0.9, 0.4]} />
          <meshStandardMaterial color="#8a5a3c" roughness={0.9} metalness={0} />
        </mesh>
      </group>

      {/* grass tufts */}
      {tufts.map((t, i) => (
        <mesh key={i} position={[t.x, 0.16 * t.s, t.z]} scale={[t.s, t.s, t.s]}>
          <coneGeometry args={[0.09, 0.32, 6]} />
          <meshStandardMaterial color={t.c} roughness={1} metalness={0} />
        </mesh>
      ))}

      {/* flowers along the path edge */}
      {flowers.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]}>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.35, 6]} />
            <meshStandardMaterial color="#4a7a36" roughness={1} metalness={0} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={f.c} roughness={0.6} metalness={0} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ scene ---
// NOTE (round 3 finding): the GLB load MUST happen in the composition,
// OUTSIDE the R3F Canvas. When useGltf lived inside Scene (a Canvas
// child), the farmer never appeared in any still and the delayRender
// handles never showed in --log=verbose — the load either never started
// or its handle was invisible to the renderer. Loading in the composition
// (the pattern the other projects use) makes the gate visible before the
// Canvas mounts. The loaded GLTF is passed in as a prop.
function Scene({
  gltf,
  gltfHandle,
}: {
  gltf: GLTF | null;
  gltfHandle: number;
}): React.ReactElement {
  const frame = useCurrentFrame();
  const advance = useThree((s) => s.advance);
  const charX = interpolate(frame, [0, 119], [-1.8, 1.8]);
  // Gate the frame on the model actually being rendered. The previous
  // version called invalidate() (async, via requestAnimationFrame) and
  // continued the render 150ms later — the capture still showed the OLD
  // canvas (red box, no farmer) even though the DOM overlay said
  // "loaded": the rAF render had not happened yet when continueRender
  // fired. advance() renders the canvas SYNCHRONOUSLY with the new tree,
  // so continueRender only fires after the farmer is actually drawn.
  useEffect(() => {
    if (!gltf) return undefined;
    advance(performance.now());
    continueRender(gltfHandle);
    return undefined;
  }, [gltf, gltfHandle, advance]);
  return (
    <>
      <CameraRig charX={charX} />
      <HdriEnv />
      {/* key sun: warm, casts the soft shadow */}
      <directionalLight
        position={[4, 7, 4]}
        intensity={2.6}
        color="#ffe0b0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-bias={-0.0002}
        shadow-radius={4}
      />
      {/* cool sky fill */}
      <directionalLight position={[-5, 3, 3]} intensity={0.5} color="#bcd4ff" />
      {/* warm back rim */}
      <directionalLight position={[0, 5, -7]} intensity={0.8} color="#ffd9a0" />
      <hemisphereLight args={["#bcd8ff", "#7a5a35", 0.45]} />

      <SkyDome />
      {/* sun disc in the sky */}
      <mesh position={[-7, 12, -32]}>
        <circleGeometry args={[1.1, 32]} />
        <meshBasicMaterial color="#fff2bd" fog={false} />
      </mesh>

      <Farm />
      {gltf ? <Farmer gltf={gltf} /> : null}
    </>
  );
}

export const BlenderClass: React.FC = () => {
  const { width, height } = useVideoConfig();
  // Asset load lives HERE (composition level), not inside the Canvas.
  const { gltf, handle: gltfHandle } = useGltf(
    staticFile("assets/Farmer.glb"),
  );
  return (
  <AbsoluteFill>
    <ThreeCanvas
      width={width}
      height={height}
      dpr={1}
      shadows="soft"
      camera={{ fov: 40, near: 0.1, far: 90, position: [0, 1.75, 7.4] }}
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
