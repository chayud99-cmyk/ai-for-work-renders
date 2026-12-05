// LF02, PhysicAI Long-Form 02: "Kenapa Langit Biru? Hamburan Cahaya Dijelaskan"
// 1920x1080, 24fps, 338.875s (8133 frames). FULL 3D via Three.js / R3F,
// one composition LF02, 8 scenes SC-01..SC-08 selected by timeline anchors
// (one composition, the GitHub Actions matrix renders ONE composition over
// frame ranges; the package's "one composition per chapter" is realised as
// one scene function per chapter inside this composition).
// Camera: declarative CameraRig (dolly + orbit), NO useFrame(), NO zoom
// float, NO camera roll ever. Materials: metalness capped 0.65-0.7.
// Lighting: ambient 0.55, key directional 1.9 with shadows, cool rim 0.6,
// warm fill 0.5, fog for depth. NO plain black/dark void background, every
// scene has real context (sky dome + ground, deep blue + stars, sunset sky).
// On-screen text: HTML overlay (NOT in the 3D canvas), safe zones
// x 96-1824, y 60-900. Captions are NOT in Remotion, burned post-render
// from the Whisper .ass (numbers as digits).
// Honesty: atmosphere thickness, molecule size and beam lengths are drawn
// NOT to scale (disclosed in the description); 5,9x is the scattering
// ratio only; 38x is air path, not distance to the Sun.
// Quarantine objects (magnet, aluminium, copper pipe, brass ball, steel
// ring, coin, steel ship, ice, balloon, lightning, spoon, water) do NOT
// appear anywhere in this video.

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { BackSide, BufferAttribute, BufferGeometry, Color, SphereGeometry } from "three";
import { C, FPS, H, W, guard, type Anch, type LF02Props, type Timeline } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

// Deterministic pseudo-random from an index (no Math.random, every frame
// must render identically on every runner).
const rnd = (i: number, s: number): number => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Opacity window with 0.15 s fades (mirrors P19 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

type V3 = [number, number, number];

// ---- Sky dome: big BackSide sphere, vertex-colour gradient (zenith -> horizon).
// Pure three.js, no canvas texture, deterministic on every runner.
const SkyDome: React.FC<{ top: string; horizon: string }> = ({ top, horizon }) => {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const src = new SphereGeometry(34, 32, 20);
    const pos = src.attributes.position as BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cTop = new Color(top);
    const cHor = new Color(horizon);
    const tmp = new Color();
    for (let i = 0; i < pos.count; i++) {
      const y01 = clamp01((pos.getY(i) / 34 + 0.25) / 1.1);
      tmp.copy(cHor).lerp(cTop, Math.pow(y01, 1.4));
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute("position", pos);
    g.setAttribute("color", new BufferAttribute(colors, 3));
    g.setIndex(src.index);
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top, horizon]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors side={BackSide} fog={false} />
    </mesh>
  );
};

// ---- Stars: deterministic far-shell points (deep scenes only, never a void).
const Stars: React.FC = () => {
  const pts: V3[] = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 70; i++) {
      const a = rnd(i, 1) * Math.PI * 2;
      const e = rnd(i, 2) * 1.1 - 0.15;
      const r = 24 + rnd(i, 3) * 6;
      out.push([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + 2, Math.sin(a) * Math.cos(e) * r - 4]);
    }
    return out;
  }, []);
  return (
    <>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.07 + rnd(i, 4) * 0.06, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" fog={false} transparent opacity={0.55 + rnd(i, 5) * 0.4} />
        </mesh>
      ))}
    </>
  );
};

// ---- Cloud puff: cluster of soft white spheres, gentle breathing bob.
const Cloud: React.FC<{ position: V3; scale?: number; t: number; phase: number }> = ({
  position, scale = 1, t, phase,
}) => {
  const bob = 0.08 * Math.sin(t * 0.8 + phase);
  const blobs: [V3, number][] = [
    [[0, 0, 0], 0.55],
    [[-0.6, -0.08, 0.1], 0.42],
    [[0.6, -0.06, -0.1], 0.46],
    [[-0.25, 0.22, -0.15], 0.38],
    [[0.3, 0.2, 0.12], 0.4],
  ];
  return (
    <group position={[position[0], position[1] + bob, position[2]]} scale={scale}>
      {blobs.map(([p, r], i) => (
        <mesh key={i} position={p} castShadow={false}>
          <sphereGeometry args={[r, 20, 20]} />
          <meshStandardMaterial color={C.cloudWhite} roughness={0.9} metalness={0} />
        </mesh>
      ))}
    </group>
  );
};

// ---- Beam: glowing cylinder between two points in the XY plane (z const).
const Beam: React.FC<{ from: V3; to: V3; color: string; radius?: number; opacity?: number }> = ({
  from, to, color, radius = 0.07, opacity = 0.9,
}) => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2]];
  const rotZ = Math.atan2(dy, dx) - Math.PI / 2;
  return (
    <mesh position={mid} rotation={[0, 0, rotZ]}>
      <cylinderGeometry args={[radius, radius, len, 12, 1, true]} />
      <meshStandardMaterial
        color={color}
        roughness={0.3}
        metalness={0}
        transparent
        opacity={opacity}
        emissive={color}
        emissiveIntensity={1.4}
        depthWrite={false}
      />
    </mesh>
  );
};

// ---- Molecule field: small white spheres drifting slowly (schematic,
// a true 0,3 nm molecule next to a 450 nm wave is invisible; the video
// never implies the drawn size ratio is real).
const MoleculeField: React.FC<{ t: number; center?: V3; count?: number; spread?: number }> = ({
  t, center = [0, 0, 0], count = 42, spread = 4,
}) => {
  const items = useMemo(() => {
    const out: { p: V3; ph: number; sp: number; r: number }[] = [];
    for (let i = 0; i < count; i++) {
      out.push({
        p: [
          center[0] + (rnd(i, 1) - 0.5) * spread * 2,
          center[1] + (rnd(i, 2) - 0.5) * spread,
          center[2] + (rnd(i, 3) - 0.5) * 2.4,
        ],
        ph: rnd(i, 4) * Math.PI * 2,
        sp: 0.25 + rnd(i, 5) * 0.45,
        r: 0.07 + rnd(i, 6) * 0.05,
      });
    }
    return out;
  }, [center, count, spread]);
  return (
    <>
      {items.map((m, i) => (
        <mesh
          key={i}
          position={[
            m.p[0] + 0.35 * Math.sin(t * m.sp + m.ph),
            m.p[1] + 0.25 * Math.sin(t * m.sp * 0.8 + m.ph * 1.7),
            m.p[2],
          ]}
        >
          <sphereGeometry args={[m.r, 12, 12]} />
          <meshStandardMaterial color={C.molecule} roughness={0.4} metalness={0} transparent opacity={0.92} />
        </mesh>
      ))}
    </>
  );
};

// ---- Earth: blue sphere + green continent patches that HUG the surface
// (SphereGeometry patches at r*1.02, flat caps, never bumps) + thin
// transparent atmosphere shell (thickness EXAGGERATED for visibility,
// disclosed as not to scale in the description). Static (no spin): the
// continents must stay on the camera side for the whole video.
const Earth: React.FC<{ position: V3; r?: number; t: number }> = ({ position, r = 2.2, t }) => {
  void t;
  // phi ~0.5-2.6 faces the camera (+Z); theta from the north pole.
  const continents: { phi: number; phiLen: number; theta: number; thetaLen: number }[] = [
    { phi: 0.5, phiLen: 0.9, theta: 0.8, thetaLen: 0.7 },
    { phi: 1.6, phiLen: 1.0, theta: 1.3, thetaLen: 0.9 },
    { phi: 0.9, phiLen: 0.7, theta: 2.0, thetaLen: 0.6 },
    { phi: 2.1, phiLen: 0.6, theta: 0.6, thetaLen: 0.5 },
    { phi: 2.4, phiLen: 0.5, theta: 1.9, thetaLen: 0.5 },
  ];
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[r, 48, 48]} />
        <meshStandardMaterial color={C.earthBlue} roughness={0.6} metalness={0.05} />
      </mesh>
      {continents.map((c, i) => (
        <mesh key={i}>
          <sphereGeometry args={[r * 1.02, 24, 16, c.phi, c.phiLen, c.theta, c.thetaLen]} />
          <meshStandardMaterial color={C.earthGreen} roughness={0.8} metalness={0} />
        </mesh>
      ))}
      {/* atmosphere shell, thin, transparent, exaggerated thickness */}
      <mesh>
        <sphereGeometry args={[r * 1.12, 48, 48]} />
        <meshStandardMaterial
          color={C.atmosphere}
          roughness={0.2}
          metalness={0}
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// ---- Camera rig: declarative dolly + orbit, NO useFrame, NO zoom float,
// NO roll. Keyframes follow the chapter anchors.
const CameraRig: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const camera = useThree((s) => s.camera);
  const times = [0, A.earth_w, A.molecule_w, A.sunwhite_w, A.formula_w, A.violet_w, A.noon_w, A.cloud_w, A.close_w, A.end_last];
  const angle = interpolate(t, times, [0, -0.1, -0.05, 0.08, -0.06, 0.06, -0.12, 0.1, 0, 0]);
  const dist = interpolate(t, times, [14, 13, 9.5, 12, 11, 12, 13, 12, 14, 14]);
  const y = interpolate(t, times, [1.2, 0.9, 0.5, 0.7, 0.4, 0.6, 0.9, 0.6, 1.2, 1.2]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, 0.4, 0);
  return null;
};

// Shared lights (task spec): ambient 0.55, key 1.9 + shadows, cool rim 0.6, warm fill 0.5.
const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.55} />
    <directionalLight
      position={[4.5, 7, 5]}
      intensity={1.9}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-left={-8}
      shadow-camera-right={8}
      shadow-camera-top={8}
      shadow-camera-bottom={-8}
    />
    <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#7FB2FF" />
    <directionalLight position={[-2, 1, 6]} intensity={0.5} color="#FFE8C0" />
  </>
);

// ---- SC-01: Sky dome (BAB 0-1). Blue sky dome, Sun disc high, white beam
// enters, clouds drift, green ground horizon. Camera slowly dollies in.
const SC01: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  // BEAT FIX (Panel run #1 / v2 gate: the pill moving to frame 0 removed the
  // opening pill fade-in beat, leaving a 13-interval run at 0-16s). The beam
  // now rushes in fast at hook_mid and the Sun's glow swells with it, so the
  // hook lands with a visible beat at ~2.2s, tied to the narration.
  const beamOp = 0.85 * clamp01((t - A.hook_mid) / 0.5);
  const flare =
    clamp01((t - A.hook_mid) / 0.35) * (1 - clamp01((t - (A.hook_mid + 0.45)) / 0.8));
  // Ground brightens as the beam arrives (sunlight hits the ground): the
  // beam + flare alone are white-on-pale and too weak to register as a
  // beat, the dark ground is the only high-contrast surface in SC-01.
  const light = clamp01((t - A.hook_mid) / 1.5);
  // BEAT FIX (v3 gate: 13-interval run at ~17-34s, idx 17 sits at 1.99, one
  // hundredth under the bar). At notsun_w the narration says the blue is
  // NOT just around the Sun, it is everywhere, so the sky itself deepens
  // toward blue as the idea lands: the blue spreads across the whole sky.
  const blueSpread = clamp01((t - A.notsun_w) / 1.5);
  const skyHor = lerpHex("#BFE3FF", "#8FB8E8", blueSpread);
  return (
    <>
      <fog attach="fog" args={[C.sky, 18, 40]} />
      <SkyDome top={C.skyDeep} horizon={skyHor} />
      {/* Sun disc high (z=-3: same plane as the beam, so the beam visibly
          starts at the Sun's edge instead of floating detached). */}
      <mesh position={[4.5, 3.6, -3]}>
        <sphereGeometry args={[1.1, 32, 32]} />
        <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} emissive={C.sunWhite} emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[4.5, 3.6, -3]}>
        <sphereGeometry args={[1.55, 32, 32]} />
        <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} transparent opacity={0.22 + 0.28 * flare} emissive={C.sunWhite} emissiveIntensity={0.8} depthWrite={false} />
      </mesh>
      {/* White beam enters from the Sun toward the viewer */}
      {beamOp > 0 && <Beam from={[4.2, 3.3, -3]} to={[-1.5, 0.4, -3]} color="#FFFFFF" radius={0.14} opacity={beamOp} />}
      {/* Ground horizon, the sky has somewhere to end (no void) */}
      <mesh position={[0, -3.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color={lerpHex(C.ground, "#4E8A56", light)} roughness={0.9} metalness={0} />
      </mesh>
      <Cloud position={[-5.5, 2.2, -4]} scale={1.3} t={t} phase={0} />
      <Cloud position={[1.5, 2.8, -6]} scale={1.0} t={t} phase={2.1} />
      <Cloud position={[6.5, 1.6, -3]} scale={0.85} t={t} phase={4.2} />
    </>
  );
};

// ---- SC-02: Earth + atmosphere shell + molecules (BAB 1 tail - 2 start).
const SC02: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const close = clamp01((t - A.molecule_w) / 3);
  return (
    <>
      <fog attach="fog" args={[C.skyDeep, 16, 38]} />
      <SkyDome top="#0B2A52" horizon="#7FB2FF" />
      <Stars />
      <Earth position={[-2.2 - close * 0.6, -0.3, -1.5]} t={t} />
      {/* Molecule close-up cluster, fades in with the molecule beat */}
      {close > 0 && (
        <group>
          <MoleculeField t={t} center={[2.3, 0.5, 0.5]} count={36} spread={2.6} />
          {/* White beam hits the molecules; blue fan scatters out */}
          <Beam from={[-1.2, 1.6, 0.5]} to={[1.6, 0.7, 0.5]} color="#FFFFFF" radius={0.08} opacity={0.9 * close} />
          <Beam from={[1.9, 0.6, 0.5]} to={[3.6, 2.0, 0.5]} color={C.rayBlue} radius={0.06} opacity={0.85 * close * win(t, A.scatter_w, A.sunwhite_w)} />
          <Beam from={[1.9, 0.6, 0.5]} to={[3.8, -0.8, 0.5]} color={C.rayBlue} radius={0.06} opacity={0.85 * close * win(t, A.scatter_w, A.sunwhite_w)} />
          <Beam from={[1.9, 0.6, 0.5]} to={[4.2, 0.6, 0.5]} color={C.rayRed} radius={0.06} opacity={0.9 * close * win(t, A.scatter_w, A.sunwhite_w)} />
        </group>
      )}
      <Cloud position={[5.5, 2.4, -5]} scale={0.9} t={t} phase={1.3} />
    </>
  );
};

// ---- SC-03: Spectrum bar (BAB 2). Sun sphere glowing white behind a
// floating 400-700 nm spectrum bar; deep blue + stars for depth.
const SC03: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const segColors = ["#8B5CF6", "#4F46E5", "#3A86FF", "#22C55E", "#EAB308", "#F97316", "#EF4444"];
  const barIn = clamp01((t - A.spectrum_w) / 1.5);
  const mark = clamp01((t - A.markers_w) / 1.0);
  return (
    <>
      <fog attach="fog" args={["#16294D", 18, 42]} />
      <SkyDome top="#0B1E33" horizon="#1B4F9C" />
      <Stars />
      {/* Sun sphere, glowing white, behind the bar, high (y 3.6) so the
          pill at top ~300 px never covers the disc. */}
      <mesh position={[0, 3.6, -4]}>
        <sphereGeometry args={[1.35, 32, 32]} />
        <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} emissive={C.sunWhite} emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0, 3.6, -4]}>
        <sphereGeometry args={[1.9, 32, 32]} />
        <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} transparent opacity={0.2} emissive={C.sunWhite} emissiveIntensity={0.7} depthWrite={false} />
      </mesh>
      {/* Spectrum bar 400-700 nm, slides in at spectrum_w */}
      <group position={[0, -0.6 + (1 - barIn) * 1.2, 0]}>
        {segColors.map((c, i) => (
          <mesh key={i} position={[-3.3 + i * 1.1, 0, 0]} castShadow={false}>
            <boxGeometry args={[1.08, 0.55, 0.3]} />
            <meshStandardMaterial color={c} roughness={0.35} metalness={0} emissive={c} emissiveIntensity={0.55} transparent opacity={barIn} />
          </mesh>
        ))}
        {/* Markers at 450 nm (blue, 2nd segment) and 700 nm (red, last) */}
        {mark > 0 && (
          <>
            <mesh position={[-2.2, 0.55, 0]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0} transparent opacity={mark} emissive="#FFFFFF" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[3.3, 0.55, 0]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0} transparent opacity={mark} emissive="#FFFFFF" emissiveIntensity={0.6} />
            </mesh>
          </>
        )}
      </group>
    </>
  );
};

// ---- SC-04: Rayleigh scattering demo (BAB 3). White beam hits a molecule
// field; blue rays fan out, red passes straight. Deep blue + stars.
const SC04: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const fan = win(t, A.blue59_w, A.molescale_w);
  const demo = clamp01((t - A.formula_w) / 1.5);
  const fanAngles = [62, 32, 4, -28, -58];
  return (
    <>
      <fog attach="fog" args={["#16294D", 18, 42]} />
      <SkyDome top="#0B1E33" horizon="#1B4F9C" />
      <Stars />
      <MoleculeField t={t} center={[0, 0.3, 0]} count={40} spread={3.4} />
      {/* White beam in from the left */}
      <Beam from={[-6.5, 0.9, 0]} to={[-0.6, 0.5, 0]} color="#FFFFFF" radius={0.1} opacity={0.95 * demo} />
      {/* Blue fan: scattered in all directions (grows with the 5,9x beat) */}
      {fanAngles.map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const len = 3.2 + rnd(i, 9) * 1.2;
        return (
          <Beam
            key={i}
            from={[0, 0.5, 0]}
            to={[Math.cos(a) * len, 0.5 + Math.sin(a) * len * 0.7, 0]}
            color={C.rayBlue}
            radius={0.06}
            opacity={0.9 * fan}
          />
        );
      })}
      {/* Red beam: passes straight through, unscattered */}
      <Beam from={[0, 0.5, 0]} to={[6.5, 0.5, 0]} color={C.rayRed} radius={0.09} opacity={0.95 * demo} />
      {/* Faint blue glow at the scattering centre */}
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.55, 20, 20]} />
        <meshStandardMaterial color={C.rayBlue} roughness={0.3} metalness={0} transparent opacity={0.3 * fan} emissive={C.rayBlue} emissiveIntensity={1.2} depthWrite={false} />
      </mesh>
    </>
  );
};

// ---- SC-05: Violet vs eye (BAB 4). Same molecule field; violet beam
// scatters widest, then a stylised eye: violet fades at the eye, blue stays.
const SC05: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const eyeIn = clamp01((t - A.eye_w) / 1.2);
  const violetFade = 1 - 0.75 * eyeIn; // violet rays dim as they reach the eye
  // BEAT FIX (Panel run #1: 15s without a big beat from ~184s): the Sun
  // emits less violet from sunviolet_w, so the violet fan dims sharply
  // there; then a bright blue pulse fires toward the eye just before it
  // appears. Both are large-area changes tied to the narration beats.
  const violetDim = 1 - 0.65 * clamp01((t - A.sunviolet_w) / 0.8);
  const bluePulse =
    clamp01((t - (A.eye_w - 1.7)) / 0.4) * (1 - clamp01((t - (A.eye_w - 0.6)) / 0.6));
  return (
    <>
      <fog attach="fog" args={["#16294D", 18, 42]} />
      <SkyDome top="#0B1E33" horizon="#1B4F9C" />
      <Stars />
      <MoleculeField t={t} center={[-1.5, 0.3, 0]} count={36} spread={3.0} />
      {/* Violet beam in, widest fan (9,4x) */}
      <Beam from={[-6.5, 1.4, 0]} to={[-2.2, 0.8, 0]} color={C.rayViolet} radius={0.09} opacity={0.95} />
      {[-70, -40, -12, 18, 48, 72].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const len = 3.0 + rnd(i, 7) * 1.4;
        return (
          <Beam
            key={i}
            from={[-2.2, 0.8, 0]}
            to={[-2.2 + Math.cos(a) * len, 0.8 + Math.sin(a) * len * 0.65, 0]}
            color={C.rayViolet}
            radius={0.055}
            opacity={0.85 * violetFade * violetDim * win(t, A.violet_w, A.ozone_w)}
          />
        );
      })}
      {/* Blue rays stay bright toward the eye */}
      <Beam from={[-2.2, 0.8, 0]} to={[2.2, 0.4, 0]} color={C.rayBlue} radius={0.08} opacity={0.9 * win(t, A.eye_w, A.ozone_w)} />
      {/* Blue pulse: bright flash toward the eye just before it appears (beat) */}
      {bluePulse > 0 && (
        <Beam from={[-2.2, 0.8, 0]} to={[2.2, 0.4, 0]} color={C.rayBlue} radius={0.13} opacity={0.95 * bluePulse} />
      )}
      {/* Stylised eye (sphere + iris + pupil), fades in at eye_w */}
      {eyeIn > 0 && (
        <group position={[3.4, 0.3, 0]} scale={eyeIn}>
          <mesh scale={[1.5, 0.95, 0.55]}>
            <sphereGeometry args={[0.85, 32, 32]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} metalness={0} />
          </mesh>
          <mesh position={[0, 0, 0.42]}>
            <sphereGeometry args={[0.38, 24, 24]} />
            <meshStandardMaterial color="#2E6FD8" roughness={0.25} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0, 0.62]}>
            <sphereGeometry args={[0.17, 16, 16]} />
            <meshStandardMaterial color="#0B1E33" roughness={0.2} metalness={0.1} />
          </mesh>
        </group>
      )}
      {/* Ozone band: thin faint high band glowing at ozone_w (was a thick
          grey plank, now 0.14 thick, higher, more transparent). */}
      <mesh position={[0, 4.3, -2]}>
        <boxGeometry args={[11, 0.14, 0.2]} />
        <meshStandardMaterial color="#7FB2FF" roughness={0.4} metalness={0} transparent opacity={0.28 * win(t, A.ozone_w, A.noon_w)} emissive="#7FB2FF" emissiveIntensity={0.7} depthWrite={false} />
      </mesh>
    </>
  );
};

// ---- SC-06: Sunset long-path geometry (BAB 5). Side view: Earth + shell,
// Sun noon (short vertical path) vs horizon (long slanting wedge, ~38x).
// Beam changes white -> orange -> red along the long path.
// Hex colour lerp for the dusk shift (BEAT FIX, Panel run #1: the gate's
// real dead window is ~230-249s, not 184s, see SC06 dusk below).
function lerpHex(a: string, b: string, f: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const pc = pa.map((v, i) => Math.round(v + (pb[i] - v) * f));
  return `#${pc.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const SC06: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  // Sun drops from noon-high to horizon across noon_w -> bluegone_w.
  const drop = clamp01((t - A.noon_w) / (A.bluegone_w - A.noon_w));
  const sunX = interpolate(drop, [0, 1], [2.6, 6.2]);
  const sunY = interpolate(drop, [0, 1], [3.4, -0.6]);
  const sunColor = drop < 0.5 ? C.sunWhite : C.sunOrange;
  const longOp = win(t, A.horizon_w, A.onerule_w);
  const shortOp = win(t, A.noon_w, A.horizon_w);
  // BEAT FIX (Panel run #1: longest run without a big beat is 15 gate
  // intervals at video ~230-249s, SC-06: the Sun sits at the horizon and
  // nothing changes). Once the Sun reaches the horizon (bluegone_w) the
  // sky deepens into dusk over 3s, the blue scatter rays fade out (blue is
  // gone, scattered away), and the red long-path beam glows brighter.
  // Full-frame colour shift = a guaranteed big beat, tied to the narration.
  const dusk = clamp01((t - A.bluegone_w) / 3.0);
  const skyTop = lerpHex("#3A5A8C", "#2E4A75", dusk);
  const skyHor = lerpHex("#F5A55C", "#E8853A", dusk);
  return (
    <>
      <fog attach="fog" args={["#E8722A", 20, 46]} />
      <SkyDome top={skyTop} horizon={skyHor} />
      <Earth position={[-3.2, -1.2, -2]} r={2.5} t={t} />
      {/* Sun: noon high -> horizon low */}
      <mesh position={[sunX, sunY, -2]}>
        <sphereGeometry args={[1.0, 32, 32]} />
        <meshStandardMaterial color={sunColor} roughness={0.4} metalness={0} emissive={sunColor} emissiveIntensity={1.7} />
      </mesh>
      {/* Short noon path: thin vertical beam through the shell */}
      {shortOp > 0 && <Beam from={[2.6, 3.4, -2]} to={[-1.6, 1.0, -2]} color="#FFFFFF" radius={0.08} opacity={0.9 * shortOp} />}
      {/* Long horizon path: glowing wedge through the shell (~38x air) */}
      {longOp > 0 && (
        <group>
          <Beam from={[6.2, -0.6, -2]} to={[-1.2, -0.6, -2]} color={C.sunOrange} radius={0.22} opacity={(0.55 + 0.2 * dusk) * longOp} />
          <Beam from={[6.2, -0.6, -2]} to={[-1.2, -0.6, -2]} color={C.sunsetRed} radius={0.1} opacity={(0.9 + 0.1 * dusk) * longOp} />
          {/* Blue rays scatter OUT of the long beam, they fade out as dusk falls: blue is gone */}
          <Beam from={[2.5, -0.6, -2]} to={[3.4, 1.6, -2]} color={C.rayBlue} radius={0.055} opacity={0.85 * longOp * (1 - dusk)} />
          <Beam from={[2.5, -0.6, -2]} to={[3.6, -2.2, -2]} color={C.rayBlue} radius={0.055} opacity={0.85 * longOp * (1 - dusk)} />
          <Beam from={[0.5, -0.6, -2]} to={[1.2, 1.4, -2]} color={C.rayBlue} radius={0.055} opacity={0.85 * longOp * (1 - dusk)} />
        </group>
      )}
      {/* No ground plane: this is a side view from space, the Earth floats
          in the sunset sky (the dome gradient is the horizon). A ground
          plane made the planet read as a ball sitting on a table. */}
    </>
  );
};

// ---- SC-07: Clouds + Mars (BAB 6). Left: white cloud puffs, rainbow fan in
// = white fan out (Mie). Right: Mars, butterscotch shell, Sun sets, blue halo.
const SC07: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const marsSet = clamp01((t - A.marsset_w) / (A.flip_w - A.marsset_w));
  const marsSunY = interpolate(marsSet, [0, 1], [2.6, 0.1]);
  const haloOp = win(t, A.marsset_w, A.close_w);
  const rainbow = ["#EF4444", "#F97316", "#EAB308", "#22C55E", "#3A86FF", "#8B5CF6"];
  return (
    <>
      <fog attach="fog" args={["#EFD9A7", 20, 46]} />
      <SkyDome top="#7FB2FF" horizon="#EFD9A7" />
      {/* Left: cloud puffs */}
      <Cloud position={[-3.6, 1.4, 0]} scale={1.25} t={t} phase={0.6} />
      <Cloud position={[-5.2, 0.6, -1]} scale={0.9} t={t} phase={2.4} />
      {/* Rainbow fan IN (all colours) -> white fan OUT (Mie: equal mix) */}
      {rainbow.map((c, i) => (
        <Beam key={i} from={[-6.8, 1.4 - i * 0.22, 0]} to={[-4.4, 1.2, 0]} color={c} radius={0.045} opacity={0.8 * win(t, A.cloud_w, A.mie_w)} />
      ))}
      <Beam from={[-2.6, 1.2, 0]} to={[-0.6, 1.8, 0]} color="#FFFFFF" radius={0.09} opacity={0.85 * win(t, A.cloud_w, A.mie_w)} />
      <Beam from={[-2.6, 1.2, 0]} to={[-0.6, 0.5, 0]} color="#FFFFFF" radius={0.09} opacity={0.85 * win(t, A.cloud_w, A.mie_w)} />
      {/* Right: Mars, rust sphere + thin dusty butterscotch shell */}
      <mesh position={[3.4, 0, -0.5]} castShadow receiveShadow>
        <sphereGeometry args={[1.8, 48, 48]} />
        <meshStandardMaterial color={C.marsRust} roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh position={[3.4, 0, -0.5]}>
        <sphereGeometry args={[2.02, 48, 48]} />
        <meshStandardMaterial color={C.marsDust} roughness={0.5} metalness={0} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {/* Mars Sun drops to the horizon BESIDE Mars (was behind it, so Mars
          occluded the Sun and its blue halo); blue halo appears around it. */}
      <mesh position={[5.8, marsSunY, -1.5]}>
        <sphereGeometry args={[0.55, 24, 24]} />
        <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} emissive={C.sunWhite} emissiveIntensity={1.5} />
      </mesh>
      {haloOp > 0 && (
        <mesh position={[5.8, marsSunY, -1.5]}>
          <sphereGeometry args={[1.05, 24, 24]} />
          <meshStandardMaterial color={C.rayBlue} roughness={0.3} metalness={0} transparent opacity={0.4 * haloOp} emissive={C.rayBlue} emissiveIntensity={1.1} depthWrite={false} />
        </mesh>
      )}
      {/* Dusty ground */}
      <mesh position={[0, -3.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color="#8A6A48" roughness={0.95} metalness={0} />
      </mesh>
    </>
  );
};

// ---- SC-08: Closing loop (BAB 7). Same sky dome + framing as SC-01.
const SC08: React.FC<{ t: number; A: Anch }> = ({ t }) => (
  <>
    <fog attach="fog" args={[C.sky, 18, 40]} />
    <SkyDome top={C.skyDeep} horizon="#BFE3FF" />
    <mesh position={[4.5, 3.6, -3]}>
      <sphereGeometry args={[1.1, 32, 32]} />
      <meshStandardMaterial color={C.sunWhite} roughness={0.4} metalness={0} emissive={C.sunWhite} emissiveIntensity={1.6} />
    </mesh>
    <Beam from={[4.2, 3.3, -3]} to={[-1.5, 0.4, -3]} color="#FFFFFF" radius={0.09} opacity={0.7} />
    <mesh position={[0, -3.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[60, 24]} />
      <meshStandardMaterial color={C.ground} roughness={0.9} metalness={0} />
    </mesh>
    <Cloud position={[-5.5, 2.2, -4]} scale={1.3} t={t} phase={0} />
    <Cloud position={[1.5, 2.8, -6]} scale={1.0} t={t} phase={2.1} />
    <Cloud position={[6.5, 1.6, -3]} scale={0.85} t={t} phase={4.2} />
  </>
);

const Scene: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const scene =
    t < A.earth_w ? 1
    : t < A.sunwhite_w ? 2
    : t < A.formula_w ? 3
    : t < A.violet_w ? 4
    : t < A.noon_w ? 5
    : t < A.cloud_w ? 6
    : t < A.close_w ? 7
    : 8;
  return (
    <>
      <Lights />
      {scene === 1 && <SC01 t={t} A={A} />}
      {scene === 2 && <SC02 t={t} A={A} />}
      {scene === 3 && <SC03 t={t} A={A} />}
      {scene === 4 && <SC04 t={t} A={A} />}
      {scene === 5 && <SC05 t={t} A={A} />}
      {scene === 6 && <SC06 t={t} A={A} />}
      {scene === 7 && <SC07 t={t} A={A} />}
      {scene === 8 && <SC08 t={t} A={A} />}
      <CameraRig t={t} A={A} />
    </>
  );
};

// Background colour per scene (ThreeCanvas style + AbsoluteFill).
const sceneBg = (t: number, A: Anch): string => {
  if (t < A.earth_w) return C.sky;
  if (t < A.sunwhite_w) return C.skyDeep;
  if (t < A.formula_w) return "#16294D";
  if (t < A.violet_w) return "#16294D";
  if (t < A.noon_w) return "#16294D";
  if (t < A.cloud_w) return "#E8722A";
  if (t < A.close_w) return "#EFD9A7";
  return C.sky;
};

const Labels: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  // On-screen text layers (HTML overlay, NOT in the 3D canvas).
  // Every layer is a {t0, t1} segment so check_anchors_layers.py validates it.
  // All text inside x=96-1824, y=60-900 (16:9 long-form safe zones).
  // Numbers match package §1 exactly: 5,9x; 9,4x; 38x; 1/100; 0,3 nm; 400-700 nm; 1871.
  const LAYERS: { t0: number; t1: number; id: string; text: string; kind: "title" | "pill" | "big" }[] = [
    { t0: A.hook_start, t1: A.hook_end, id: "title-sky", text: "LANGIT BIRU", kind: "title" },
    { t0: A.hook_start, t1: A.hook_end, id: "pill-myth", text: "BUKAN LAUT. BUKAN CAT.", kind: "pill" }, // frame 0: paradox visible in the hook frame (Panel run #1 judge split)
    { t0: A.paradox_w, t1: A.notsun_w, id: "pill-alldir", text: "BIRU KE SEGALA ARAH", kind: "pill" },
    { t0: A.notsun_w, t1: A.evenblue_w, id: "pill-notpoint", text: "BUKAN DARI SATU TITIK", kind: "pill" },
    { t0: A.evenblue_w, t1: A.sunbeam_w, id: "pill-whiteair", text: "CAHAYA PUTIH → UDARA", kind: "pill" },
    { t0: A.sunbeam_w, t1: A.molecule_w, id: "pill-journey", text: "WARNA DIBUAT DI PERJALANAN", kind: "pill" },
    { t0: A.molecule_w, t1: A.scatter_w, id: "pill-mol", text: "MOLEKUL UDARA ~0,3 nm", kind: "pill" },
    { t0: A.scatter_w, t1: A.sunwhite_w, id: "pill-scatter", text: "DIHAMBURKAN, BUKAN DIPANTULKAN", kind: "pill" },
    { t0: A.sunwhite_w, t1: A.iss_w, id: "pill-sunwhite", text: "MATAHARI ITU PUTIH", kind: "pill" },
    { t0: A.spectrum_w, t1: A.markers_w, id: "pill-range", text: "400 nm - 700 nm", kind: "pill" },
    { t0: A.markers_w, t1: A.rayleigh_w, id: "pill-markers", text: "BIRU 450 nm - MERAH 700 nm", kind: "pill" },
    { t0: A.rayleigh_w, t1: A.formula_w, id: "pill-rayleigh", text: "LORD RAYLEIGH · 1871", kind: "pill" },
    { t0: A.formula_w, t1: A.div_w, id: "big-formula", text: "S ∝ 1/λ⁴", kind: "big" },
    { t0: A.div_w, t1: A.pow4_w, id: "big-div", text: "700 ÷ 450 = 1,56", kind: "big" },
    { t0: A.blue59_w, t1: A.redfan_w, id: "big-59", text: "BIRU 5,9× MERAH", kind: "big" },
    { t0: A.redfan_w, t1: A.molescale_w, id: "pill-redstraight", text: "MERAH TERUS LURUS", kind: "pill" },
    { t0: A.molescale_w, t1: A.violet_w, id: "pill-scale", text: "0,3 nm ≪ 450 nm", kind: "pill" },
    { t0: A.violet_w, t1: A.violet94_w, id: "pill-violet", text: "UNGU 400 nm: 9,4×", kind: "pill" },
    { t0: A.violet94_w, t1: A.sunviolet_w, id: "pill-whyviolet", text: "KENAPA TIDAK UNGU?", kind: "pill" },
    { t0: A.sunviolet_w, t1: A.eye_w, id: "pill-sunviolet", text: "MATAHARI: UNGU < BIRU", kind: "pill" },
    { t0: A.eye_w, t1: A.ozone_w, id: "pill-eye", text: "MATA: 400 nm ≈ 1/100 × 450 nm", kind: "pill" },
    { t0: A.ozone_w, t1: A.noon_w, id: "pill-ozone", text: "OZON IKUT MENYERAP UNGU", kind: "pill" },
    { t0: A.noon_w, t1: A.horizon_w, id: "pill-noon", text: "SIANG: JALUR PENDEK", kind: "pill" },
    { t0: A.horizon_w, t1: A.bluegone_w, id: "pill-horizon", text: "SORE: ~38× LEBIH JAUH", kind: "pill" },
    { t0: A.bluegone_w, t1: A.onerule_w, id: "pill-bluegone", text: "BIRU HABIS DIHAMBURKAN", kind: "pill" },
    { t0: A.onerule_w, t1: A.cloud_w, id: "pill-onerule", text: "SATU ATURAN, DUA WARNA", kind: "pill" },
    { t0: A.cloud_w, t1: A.mie_w, id: "pill-cloud", text: "AWAN: SEMUA WARNA SAMA KUAT", kind: "pill" },
    { t0: A.mie_w, t1: A.mars_w, id: "pill-mie", text: "HAMBURAN MIE", kind: "pill" },
    { t0: A.mars_w, t1: A.marsset_w, id: "pill-mars", text: "MARS: LANGIT BUTTERSCOTCH", kind: "pill" },
    { t0: A.marsset_w, t1: A.flip_w, id: "pill-marsset", text: "MATAHARI TERBENAM MARS: BIRU", kind: "pill" },
    { t0: A.flip_w, t1: A.close_w, id: "pill-flip", text: "FISIKA YANG SAMA, PARTIKEL YANG BERBEDA", kind: "pill" },
    { t0: A.close_w, t1: A.formula2_w, id: "pill-close", text: "BUKAN LAUT. BUKAN CAT.", kind: "pill" },
    { t0: A.formula2_w, t1: A.sub_w, id: "big-formula2", text: "S ∝ 1/λ⁴ = 5,9×", kind: "big" },
    { t0: A.sub_w, t1: A.end_last, id: "pill-sub", text: "SUBSCRIBE: SATU PARADOKS SETIAP HARI", kind: "pill" },
    { t0: A.tease_w, t1: A.end_last, id: "pill-tease", text: "BERIKUTNYA: KENAPA LANGIT MENGHITAM DI ATAS", kind: "pill" },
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
  const title: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    top: 110,
    transform: "translateX(-50%)",
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 110,
    color: "#FFFFFF",
    textShadow: "0 3px 16px rgba(0,0,0,0.8), 0 0 2px #000",
    whiteSpace: "nowrap",
  };
  const big: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    top: 470,
    transform: "translateX(-50%)",
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 92,
    color: C.amber,
    textShadow: "0 3px 14px rgba(0,0,0,0.8)",
    whiteSpace: "nowrap",
  };
  const styleFor = (kind: string): React.CSSProperties =>
    kind === "title" ? title : kind === "big" ? big : { ...pill, top: 300, fontSize: 44 };
  // Counting number: 1,56^4 counts up to 5,9 during pow4_w -> blue59_w.
  const countOp = win(t, A.pow4_w, A.blue59_w);
  const countVal = interpolate(t, [A.pow4_w, A.blue59_w], [1, 5.9], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // Ratio bars: blue bar grows 60 -> 590 px (5,9x the red 100 px) during pow4_w -> blue59_w, holds to molescale_w.
  const barsOp = win(t, A.pow4_w, A.molescale_w);
  const blueW = interpolate(t, [A.pow4_w, A.blue59_w], [60, 590], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      {LAYERS.map((L) => (
        <div key={L.id} style={{ ...styleFor(L.kind), opacity: op(L.id) }}>
          {L.text}
        </div>
      ))}
      {countOp > 0 && (
        <div style={{ ...big, top: 600, opacity: countOp }}>
          {`1,56⁴ ≈ ${countVal.toFixed(1).replace(".", ",")}`}
        </div>
      )}
      {barsOp > 0 && (
        <div style={{ position: "absolute", left: "50%", top: 750, transform: "translateX(-50%)", opacity: barsOp, width: 760 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <span style={{ fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 32, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)", width: 110 }}>BIRU</span>
            <div style={{ width: blueW, height: 34, backgroundColor: C.rayBlue, borderRadius: 8 }} />
            <span style={{ fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 32, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>5,9×</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 32, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)", width: 110 }}>MERAH</span>
            <div style={{ width: 100, height: 34, backgroundColor: C.rayRed, borderRadius: 8 }} />
            <span style={{ fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 32, color: "#FFFFFF", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>1×</span>
          </div>
        </div>
      )}
    </>
  );
};

export const LF02: React.FC<LF02Props> = ({ tl }) => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const bg = tl.anchors && Object.keys(tl.anchors).length > 0 ? sceneBg(t, guard(tl.anchors)) : C.sky;
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 80, position: [0, 1.2, 14] }}
        style={{ backgroundColor: bg }}
      >
        <Scene tl={tl} />
      </ThreeCanvas>
      <Labels tl={tl} />
    </AbsoluteFill>
  );
};
