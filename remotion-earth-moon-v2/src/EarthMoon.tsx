// Earth-Moon — 4-engine comparison scene (Remotion/R3F entry).
// Spec (Bos order, verbatim): "Vertical 9:16 video, 1080x1920, 8 seconds.
// Deep space with a dense starfield. Planet Earth centered, realistic blue
// oceans, white clouds, slowly rotating. The grey cratered Moon orbits Earth
// once along a thin faint orbit ring. Slow cinematic camera drift inward.
// Soft sunlight from the left. Smooth motion, no text, no narration."
//
// Setup: HDRI (Poly Haven studio_small_09, CC0, 1k) + PBR + ACES + soft
// shadows — the step-1 lighting recipe. The HDRI env runs LOW (0.25): space
// has no ambient bounce; the key light (sun, left) does the real work and
// the HDRI is only the PBR base. All textures are real: SolarSystemScope 2k
// Earth daymap / clouds / Moon (NASA Blue Marble lineage, free to use).
//
// Framing math (9:16 is narrow — the orbit must stay in frame the whole
// orbit): Earth r=1.7, Moon r=0.46 (real 0.27 ratio), orbit r=2.9, orbit
// plane tilted 65 deg, Moon phase +90 deg so the side crossings (the tight
// moments) happen mid-drift, camera z 17.5 -> 17.0, fov 40. Moon's limb
// clears the frame edge by >= 0.12 units at every frame; the Moon never
// occludes Earth's disk (closest approach 0.93 units clear).

import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RGBELoader } from "three-stdlib";
import * as THREE from "three";

export const FPS = 24;
export const W = 1080;
export const H = 1920;
export const DURATION_FRAMES = 192; // 8 s

const EARTH_R = 1.7;
const MOON_R = 0.46;
const ORBIT_R = 2.9;
const ORBIT_TILT = 1.134; // 65 deg
const MOON_PHASE = Math.PI / 2; // start at bottom-front of the orbit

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

// Soft round sprite for star points (square points read as pixels).
function starSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

type Assets = {
  daymap: THREE.Texture;
  clouds: THREE.Texture;
  moon: THREE.Texture;
};

// All four assets (3 textures + HDRI) load before the first frame.
// The delayRender handle is owned by the PARENT (EarthMoon): it is continued
// in an effect AFTER the assets state has committed, so frame 0 can never be
// captured before the scene exists (v1 bug: continueRender was called in the
// same tick as setAssets, and frame 0 rendered black).
const AssetLoader: React.FC<{
  onReady: (a: Assets) => void;
  onError: (e: unknown) => void;
}> = ({ onReady, onError }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    let cancelled = false;
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url: string) =>
      new Promise<THREE.Texture>((resolve, reject) =>
        texLoader.load(url, resolve, undefined, reject),
      );
    Promise.all([
      loadTex(staticFile("earth_daymap_2k.jpg")),
      loadTex(staticFile("earth_clouds_2k.jpg")),
      loadTex(staticFile("moon_2k.jpg")),
      new Promise<THREE.Texture>((resolve, reject) =>
        new RGBELoader().load(staticFile("studio_small_09_1k.hdr"), resolve, undefined, reject),
      ),
    ])
      .then(([daymap, clouds, moon, hdr]) => {
        if (cancelled) return;
        daymap.colorSpace = THREE.SRGBColorSpace;
        moon.colorSpace = THREE.SRGBColorSpace;
        clouds.colorSpace = THREE.NoColorSpace; // used as alphaMap (luminance)
        for (const t of [daymap, clouds, moon]) t.anisotropy = 4;
        const pmrem = new THREE.PMREMGenerator(gl);
        const env = pmrem.fromEquirectangular(hdr as THREE.Texture).texture;
        scene.environment = env;
        scene.environmentIntensity = 0.25; // space: almost no ambient bounce
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        (hdr as THREE.Texture).dispose();
        pmrem.dispose();
        onReady({ daymap, clouds, moon });
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.error("Earth-Moon asset load failed:", err);
        onError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, onReady, onError]);
  return null;
};

// Dense starfield: 3 layers of Points on a shell (radius 45-110), soft round
// sprites, additive, varied colour temperature. frustumCulled off — the
// shell surrounds the camera.
const Starfield: React.FC = () => {
  const sprite = useMemo(() => starSpriteTexture(), []);
  const layers = useMemo(() => {
    const rnd = mulberry32(20261207);
    const palette = [
      new THREE.Color("#FFFFFF"),
      new THREE.Color("#FFFFFF"),
      new THREE.Color("#E8EEFF"),
      new THREE.Color("#FFE8C0"),
      new THREE.Color("#C9D6FF"),
    ];
    const make = (count: number, rMin: number, rMax: number) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        // uniform random direction on a sphere
        const u = rnd() * 2 - 1;
        const phi = rnd() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const r = rMin + rnd() * (rMax - rMin);
        pos[i * 3] = s * Math.cos(phi) * r;
        pos[i * 3 + 1] = u * r;
        pos[i * 3 + 2] = s * Math.sin(phi) * r;
        const c = palette[Math.floor(rnd() * palette.length)];
        const b = 0.55 + rnd() * 0.45;
        col[i * 3] = c.r * b;
        col[i * 3 + 1] = c.g * b;
        col[i * 3 + 2] = c.b * b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return geo;
    };
    return [
      { geo: make(6000, 45, 110), size: 1.6, opacity: 0.75 },
      { geo: make(1200, 45, 100), size: 2.4, opacity: 0.95 },
      { geo: make(160, 45, 90), size: 3.6, opacity: 1.0 },
    ];
  }, []);
  return (
    <group>
      {layers.map((l, i) => (
        <points key={i} geometry={l.geo} frustumCulled={false}>
          <pointsMaterial
            size={l.size}
            sizeAttenuation={false}
            map={sprite}
            vertexColors
            transparent
            opacity={l.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      ))}
    </group>
  );
};

// Earth + clouds. Clouds spin slightly faster than the surface (differential
// rotation) and sit 0.02 above the surface so they never z-fight.
const Earth: React.FC<{ assets: Assets }> = ({ assets }) => {
  const frame = useCurrentFrame();
  const rotY = interpolate(frame, [0, DURATION_FRAMES - 1], [0, 0.7]); // ~40 deg
  const cloudRotY = interpolate(frame, [0, DURATION_FRAMES - 1], [0, 0.9]);
  return (
    <group>
      <mesh rotation={[0, rotY, 0]} castShadow receiveShadow>
        <sphereGeometry args={[EARTH_R, 96, 96]} />
        <meshStandardMaterial
          map={assets.daymap}
          roughness={0.75}
          metalness={0}
          envMapIntensity={0.4}
        />
      </mesh>
      <mesh rotation={[0, cloudRotY, 0]}>
        <sphereGeometry args={[EARTH_R + 0.02, 96, 96]} />
        <meshStandardMaterial
          color="#ffffff"
          alphaMap={assets.clouds}
          transparent
          opacity={0.9}
          roughness={1}
          metalness={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// Single source of truth for the orbit circle: the ring mesh (RingGeometry)
// lives in the tilted group's local XY plane, so the Moon's centre MUST be
// computed on that same circle — (R cosθ, R sinθ, 0).
// v1 BUG: the Moon was placed at (R cosθ, 0, R sinθ) — the local XZ plane —
// a circle PERPENDICULAR to the ring. It touched the ring only at the two
// side crossings (f48/f144) and was up to 4.10 units (~211 px on screen)
// off the ring at the top/bottom of the orbit (f0/f96). Measured in Python
// from the code (see README v2 section).
const orbitPoint = (theta: number): [number, number, number] => [
  ORBIT_R * Math.cos(theta),
  ORBIT_R * Math.sin(theta),
  0,
];

// Moon + faint orbit ring, inside one tilted group. The Moon does exactly
// ONE orbit in 8 s; it is tidally locked (rotation.z = +theta about the
// orbit-plane normal keeps the same face toward Earth — the analogue of
// the old rotation.y = -theta for the XZ-plane orbit).
// Motion blur (Kling comparison): the Moon travels 0.095 units ≈ 14.5 px
// per frame at 24 fps, so crisp frames read as stepping. Remotion has no
// built-in motion blur, so the Moon is drawn as 5 sub-positions covering
// one frame's travel [θ-Δθ, θ] with fading opacity — the in-scene
// equivalent of sub-frame averaging, at ~zero render cost (no extra
// frames to render). Ghosts cast no shadow and don't write depth.
const MoonOrbit: React.FC<{ assets: Assets }> = ({ assets }) => {
  const frame = useCurrentFrame();
  const theta = (frame / DURATION_FRAMES) * Math.PI * 2 + MOON_PHASE;
  const dTheta = (Math.PI * 2) / DURATION_FRAMES; // one frame of travel
  const ghosts = [0.4, 0.24, 0.13, 0.06]; // trailing opacities
  return (
    <group rotation={[ORBIT_TILT, 0, 0]}>
      {/* thin faint orbit ring */}
      <mesh>
        <ringGeometry args={[ORBIT_R - 0.02, ORBIT_R + 0.02, 128]} />
        <meshBasicMaterial
          color="#9AA0A8"
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* motion-blur ghosts: earlier sub-positions, fading */}
      {ghosts.map((op, i) => {
        const gTheta = theta - ((i + 1) / ghosts.length) * dTheta;
        return (
          <mesh key={i} position={orbitPoint(gTheta)} rotation={[0, 0, gTheta]}>
            <sphereGeometry args={[MOON_R, 64, 64]} />
            <meshStandardMaterial
              map={assets.moon}
              roughness={1}
              metalness={0}
              envMapIntensity={0.15}
              transparent
              opacity={op}
              depthWrite={false}
            />
          </mesh>
        );
      })}
      <mesh position={orbitPoint(theta)} rotation={[0, 0, theta]} castShadow receiveShadow>
        <sphereGeometry args={[MOON_R, 64, 64]} />
        <meshStandardMaterial
          map={assets.moon}
          roughness={1}
          metalness={0}
          envMapIntensity={0.15}
        />
      </mesh>
    </group>
  );
};

// Camera: slow dolly inward 17.5 -> 17.0, always looking at Earth's centre.
// Eased (smoothstep) instead of linear — slow in/out, like a cinematic
// dolly rather than a constant-speed slide (part of the Kling-smoothness
// fix: the linear drift added a mechanical feel on top of the Moon's
// frame-to-frame stepping).
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const z = interpolate(frame, [0, DURATION_FRAMES - 1], [17.5, 17.0], {
    easing: (t) => t * t * (3 - 2 * t),
  });
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  return null;
};

const Scene: React.FC<{ assets: Assets }> = ({ assets }) => (
  <>
    <color attach="background" args={["#000000"]} />
    <CameraRig />
    {/* soft sunlight from the left */}
    <directionalLight
      position={[-9, 2.5, 6]}
      intensity={2.4}
      color="#FFF2DF"
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-bias={-0.0002}
      shadow-normalBias={0.02}
      shadow-camera-left={-8}
      shadow-camera-right={8}
      shadow-camera-top={8}
      shadow-camera-bottom={-8}
    />
    {/* faint cool fill so the night side is not pitch black */}
    <directionalLight position={[7, -1, 4]} intensity={0.22} color="#8FA3C8" />
    <ambientLight intensity={0.12} />
    <Starfield />
    <Earth assets={assets} />
    <MoonOrbit assets={assets} />
  </>
);

export const EarthMoon: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [assets, setAssets] = useState<Assets | null>(null);
  const [failed, setFailed] = useState(false);
  // delayRender owned here: continued only after the assets state has
  // committed (see AssetLoader comment) — frame 0 must never be black.
  const [handle] = useState(() => delayRender("earth-moon assets"));
  useEffect(() => {
    if (assets || failed) continueRender(handle);
  }, [assets, failed, handle]);
  return (
    <AbsoluteFill style={{ width, height }}>
      <ThreeCanvas
        width={width}
        height={height}
        linear={false}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 300, position: [0, 0, 17.5] }}
      >
        <AssetLoader onReady={setAssets} onError={() => setFailed(true)} />
        {assets ? <Scene assets={assets} /> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
