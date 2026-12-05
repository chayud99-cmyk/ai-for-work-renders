// CoinSample — 5s realism showcase (1080x1920, 24fps, 120 frames).
// Subject: a polished gold coin spinning on its edge on a wooden table,
// wobbling as it slows, toppling, and settling flat.
//
// Motion model (deterministic, frame-based):
//   0.0–2.1s  spin on edge, angular velocity decays exponentially,
//             lean (tilt) grows as spin decays, precession direction rotates
//   2.1–2.7s  topple: lean goes to 90 deg, centre height follows the
//             edge-contact formula y = R*cos(L) + (h/2)*sin(L)
//   2.7–5.0s  flat: small damped bounce + decaying flat spin, still by ~4.2s
// Camera: slow dolly-in only (no zoom float).

import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import {
  woodTextures,
  coinFaceTexture,
  coinEdgeBump,
  coinRoughness,
  backdropTexture,
} from "./textures";

export const FPS = 24;
export const W = 1080;
export const H = 1920;

const R = 1.0; // coin radius
const H_COIN = 0.12; // coin thickness
const SPIN_END = 2.1;
const TOPPLE_END = 2.7;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- env ------
// Custom studio environment (no network): emissive panels + a dark shell,
// baked to a PMREM env map. RoomEnvironment left the coin face black — a
// vertical face toward the camera reflects the dark wall behind the camera,
// so the face needs a big bright softbox IN FRONT of it.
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
  // Horizon bounce cards all around: during the spin the face normal
  // sweeps every horizontal direction, so the room must be bright at
  // horizon level on ALL sides or the face reflects dark wall (v2 bug).
  panel("#ffe8c8", 3, [-7, 1.5, 6], [7, 4]); // front-left
  panel("#ffe8c8", 3, [7, 1.5, 6], [7, 4]); // front-right
  panel("#ffe8c8", 2.5, [-7, 2, -6], [7, 4]); // back-left
  panel("#ffe8c8", 2.5, [7, 2, -6], [7, 4]); // back-right
  // Centre panels on the camera axis: a flat face pointing at the camera
  // reflects straight back (+Z); a flat-lying face reflects up-back (-Z).
  // Without these, both read black (debug still proved it — the plain-gold
  // control plane was black too). These two panels are the face's light.
  // Kept DIMMER than the first attempt: at 4.5/4 the flat-lying face blew
  // out to near-white and the env's diffuse term bleached the wood table.
  panel("#fff2dd", 3.5, [0, 1, 9], [10, 6]); // behind camera
  panel("#fff2dd", 2.5, [0, 3, -9], [10, 6]); // centre-back
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(34, 22, 34),
    // Warm mid-brown: bright enough that no reflection direction reads
    // black, dark enough that the env's diffuse term doesn't bleach the
    // wood table (v4's #b08d57 shell washed the table to pale beige).
    new THREE.MeshBasicMaterial({ color: "#6b4a26", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

// Build the PMREM studio env and install it SYNCHRONOUSLY in onCreated.
// MUST NOT live in a useEffect: while Remotion renders, @remotion/three
// sets frameloop='never' and renders the scene once on creation, BEFORE any
// effect runs — so an effect-set env never appears in a captured still
// (that was the black-face bug: flat metal with no env reflects nothing;
// only the curved rim/edge caught direct-light specular). onCreated runs
// before the per-frame advance that produces the captured frame, so the
// env is present in it. The extra advance() re-renders with the env in.
export function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeStudioEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.5;
  state.scene.background = new THREE.Color("#140d07");
  state.scene.fog = new THREE.Fog(0x140d07, 9, 20);
  state.advance(performance.now());
  pmrem.dispose();
}

const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera);
  const k = ss(t / 5);
  camera.position.set(0.7 - 0.35 * k, 2.6 - 0.25 * k, 7.4 - 0.9 * k);
  camera.lookAt(0, 0.5, 0);
  return null;
};

// ---------------------------------------------------------------- coin ------
const Coin: React.FC = () => {
  const faceTex = coinFaceTexture();
  const edgeBump = coinEdgeBump();
  const roughTex = coinRoughness();
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {/* reeded edge */}
      <mesh castShadow>
        <cylinderGeometry args={[R, R, H_COIN, 96, 1, true]} />
        <meshStandardMaterial
          color="#d8b25a"
          metalness={1}
          roughness={0.32}
          bumpMap={edgeBump}
          bumpScale={0.6}
          envMapIntensity={1.15}
        />
      </mesh>
      {/* top face */}
      <mesh castShadow position={[0, H_COIN / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R * 0.995, 96]} />
        <meshStandardMaterial
          map={faceTex}
          metalness={1}
          roughness={1}
          roughnessMap={roughTex}
          envMapIntensity={0.9}
        />
      </mesh>
      {/* bottom face (same design) */}
      <mesh castShadow position={[0, -H_COIN / 2 - 0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R * 0.995, 96]} />
        <meshStandardMaterial
          map={faceTex}
          metalness={1}
          roughness={1}
          roughnessMap={roughTex}
          envMapIntensity={0.9}
        />
      </mesh>
      {/* raised rims */}
      {[H_COIN / 2 - 0.002, -H_COIN / 2 + 0.002].map((y) => (
        <mesh key={y} castShadow position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.93, 0.028, 12, 96]} />
          <meshStandardMaterial
            color="#e8c268"
            metalness={1}
            roughness={0.18}
            envMapIntensity={1.25}
          />
        </mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------- motion -------
function coinState(t: number) {
  // lean from vertical (0 = upright on edge, PI/2 = flat)
  const leanSpin = 0.05 + 0.38 * (1 - Math.exp(-Math.min(t, SPIN_END) / 1.1));
  const wobble = 0.045 * Math.sin(t * 9) * Math.exp(-t * 0.7);
  let lean = leanSpin + wobble;
  let spinAngle: number;
  let prec: number;
  if (t <= SPIN_END) {
    // spin angle: omega0 * tau * (1 - exp(-t/tau))
    spinAngle = 13 * 1.5 * (1 - Math.exp(-t / 1.5));
    prec = 1.9 * t;
  } else {
    spinAngle = 13 * 1.5 * (1 - Math.exp(-SPIN_END / 1.5));
    prec = 1.9 * SPIN_END;
    const u = ss((t - SPIN_END) / (TOPPLE_END - SPIN_END));
    lean = lerp(leanSpin, Math.PI / 2, u);
  }
  // centre height from edge-contact geometry
  let y = R * Math.cos(lean) + (H_COIN / 2) * Math.sin(lean);
  // damped landing bounce
  if (t > TOPPLE_END) {
    const dt = t - TOPPLE_END;
    y += 0.045 * Math.exp(-dt * 4.5) * Math.abs(Math.sin(dt * 20));
  }
  // flat spin after landing (outer Y rotation)
  const flatSpin = t > TOPPLE_END ? 1.6 * (1 - Math.exp(-(t - TOPPLE_END) * 1.4)) : 0;
  // small x drift, then a short slide on landing
  const xDrift = 0.22 * Math.sin(Math.min(t, TOPPLE_END) * 0.55) * Math.exp(-Math.min(t, TOPPLE_END) * 0.25);
  const x = xDrift + (t > TOPPLE_END ? 0.1 * (1 - Math.exp(-(t - TOPPLE_END) * 2)) : 0);
  return { lean, spinAngle, prec, y, flatSpin, x };
}

// -------------------------------------------------------------- scene -------
const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const { lean, spinAngle, prec, y, flatSpin, x } = coinState(t);
  const wood = woodTextures();
  const backdrop = backdropTexture();
  return (
    <>
      <CameraRig t={t} />
      {/* key light: warm, casts the long shadow */}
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
      {/* cool fill from the left */}
      <directionalLight position={[-5, 3, 2]} intensity={0.4} color="#cfe4ff" />
      {/* warm rim from behind */}
      <directionalLight position={[0, 4, -6]} intensity={0.9} color="#ffd9a0" />
      {/* small warm glint light near the camera */}
      <pointLight position={[0, 2, 5]} intensity={8} distance={12} decay={2} color="#ffdfae" />
      <hemisphereLight args={["#3a2c20", "#1a120c", 0.35]} />

      {/* backdrop: dark warm gradient behind the table */}
      <mesh position={[0, 5, -6]}>
        <planeGeometry args={[30, 16]} />
        <meshBasicMaterial map={backdrop} />
      </mesh>

      {/* wooden table — materials use indexed attaches: R3F does NOT
          auto-array multiple <meshStandardMaterial> children (the last one
          wins), which is why the top face rendered as flat #4a2c15 with no
          wood grain in v1–v3. attach="material-N" maps to BoxGeometry's
          6 groups in [+x, -x, +y, -y, +z, -z] order. */}
      <mesh receiveShadow position={[0, -0.3, 0]}>
        <boxGeometry args={[14, 0.6, 14]} />
        <meshStandardMaterial attach="material-0" color="#4a2c15" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-1" color="#4a2c15" roughness={0.85} metalness={0} />
        <meshStandardMaterial
          attach="material-2"
          map={wood.map}
          roughnessMap={wood.roughnessMap}
          roughness={1}
          bumpMap={wood.map}
          bumpScale={0.015}
          metalness={0}
        />
        <meshStandardMaterial attach="material-3" color="#3a2210" roughness={0.9} metalness={0} />
        <meshStandardMaterial attach="material-4" color="#4a2c15" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-5" color="#4a2c15" roughness={0.85} metalness={0} />
      </mesh>

      {/* soft contact shadow grounding the coin */}
      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.7}
        scale={6}
        blur={1.8}
        far={2.2}
        resolution={1024}
        color="#000000"
      />

      {/* the coin — NESTED groups so the Euler order is explicit.
          A single rotation={[lean, prec, 0]} group is WRONG: three.js XYZ
          order composes Rx(lean)*Ry(prec), so at lean=90deg the axis ends
          up 41deg off flat (coin half-buried, as seen in still f100 v1).
          Nested: precession about world Y, then topple about local X, then
          spin about the coin axis. At lean=90deg the axis is vertical
          regardless of precession. */}
      <group position={[x, y, 0]} rotation={[0, flatSpin, 0]}>
        <group rotation={[0, prec, 0]}>
          <group rotation={[lean, 0, 0]}>
            <group rotation={[0, 0, spinAngle]}>
              <Coin />
            </group>
          </group>
        </group>
      </group>
    </>
  );
};

export const CoinSample: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#140d07" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="soft"
        gl={{ antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 60, position: [0.7, 2.6, 7.4] }}
        style={{ backgroundColor: "#140d07" }}
        onCreated={setupEnv}
      >
        <Scene />
      </ThreeCanvas>
      {/* photographic vignette (CSS gradient, not an image) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(0,0,0,0.32) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
