// LF03, PhysicAI Long-Form 03: "Kenapa Langit Makin Gelap Kalau Kamu Naik?"
// 1920x1080, 24fps, 469.208s (11261 frames). FULL 3D via Three.js / R3F,
// one composition LF03, 8 scenes SC-01..SC-08 selected by timeline anchors.
// The video IS a sky ramp: bright blue #2E6FD8 at the surface deepening to
// black #050A14 in space. Camera: declarative CameraRig (dolly + orbit),
// NO useFrame(), NO zoom float, NO camera roll ever. Materials: metalness
// capped 0.65-0.7. Lighting: ambient 0.55, key directional 1.9 with
// shadows, cool rim 0.6, warm fill 0.5. NO plain black/dark void
// background, every scene has real context (sky dome + ground, mountain
// ridge, clouds, Earth limb, ISS). On-screen text: HTML overlay (NOT in
// the 3D canvas), safe zones x 96-1824, y 60-900. Captions are NOT in
// Remotion, burned post-render from the Whisper .ass (numbers as digits).
// Honesty: atmosphere thickness, molecule size and beam lengths are drawn
// exaggerated for legibility; altitudes, pressures and speeds on screen
// are the verified numbers from the package (101.325 Pa, 8,5 km scale
// height, 5,5 km halving, 22% at 11 km, 5% at 20 km, 1% at 30 km, 99%
// below 30 km, 19 km Armstrong, 39 km Baumgartner, 1.357 km/jam Mach
// 1,25, 100 km Karman, 400 km ISS, -56,5 C, 37 C).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { C, FONT_S, FPS, LF03Props, REQUIRED, guard } from "./timeline";

// ---------- helpers ----------
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const easeOut = (x: number): number => 1 - (1 - x) * (1 - x);
const rnd = (seed: number): number => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// opacity window [t0, t1] in seconds, with 0.15s fades at both ends.
const win = (t: number, t0: number, t1: number, fade = 0.15): number =>
  clamp01((t - t0) / fade) * clamp01((t1 - t) / fade);
const lerpHex = (a: string, b: string, k: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
type V3 = [number, number, number];

// ---------- shared 3D pieces ----------
const SkyDome: React.FC<{ top: string; horizon: string; r?: number }> = ({ top, horizon, r = 48 }) => (
  <mesh position={[0, 0, -6]}>
    <sphereGeometry args={[r, 32, 24]} />
    <meshBasicMaterial color={top} side={2} />
    <mesh position={[0, 0, 6]}>
      <sphereGeometry args={[r * 0.98, 32, 24]} />
      <meshBasicMaterial color={horizon} side={2} transparent opacity={0.55} />
    </mesh>
  </mesh>
);

const Stars: React.FC<{ count?: number; seed?: number; minY?: number }> = ({ count = 160, seed = 7, minY = -2 }) => {
  const pts: V3[] = [];
  for (let i = 0; i < count; i++) {
    const th = rnd(seed + i * 3) * Math.PI * 2;
    const ph = Math.acos(rnd(seed + i * 3 + 1) * 0.9);
    const r = 40;
    pts.push([r * Math.sin(ph) * Math.cos(th), Math.max(minY, r * Math.cos(ph)), r * Math.sin(ph) * Math.sin(th) - 10]);
  }
  return (
    <>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.09 + rnd(i + seed) * 0.12, 6, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      ))}
    </>
  );
};

const Cloud: React.FC<{ p: V3; s?: number; speed?: number; t: number; seed?: number }> = ({ p, s = 1, speed = 0.15, t, seed = 3 }) => {
  const x = p[0] + Math.sin(t * speed + seed) * 1.2;
  const y = p[1] + Math.sin(t * 0.5 + seed * 2) * 0.12;
  return (
    <group position={[x, y, p[2]]}>
      {[
        { dx: -1.3, dy: 0, r: 0.8 },
        { dx: -0.65, dy: 0.35, r: 0.95 },
        { dx: 0, dy: 0.1, r: 1.0 },
        { dx: 0.65, dy: 0.4, r: 0.9 },
        { dx: 1.3, dy: 0.05, r: 0.75 },
      ].map((c, i) => (
        <mesh key={i} position={[c.dx * s, c.dy * s, 0]}>
          <sphereGeometry args={[c.r * s, 12, 10]} />
          <meshStandardMaterial color={C.cloudWhite} roughness={1} metalness={0} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
};

const Beam: React.FC<{ p: V3; color?: string; opacity?: number; len?: number; rotZ?: number }> = ({
  p, color = C.sunWhite, opacity = 0.6, len = 7, rotZ = 0.6,
}) => (
  <mesh position={p} rotation={[0, 0, rotZ]}>
    <boxGeometry args={[0.35, len, 0.35]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} />
  </mesh>
);

const MoleculeField: React.FC<{ count: number; seed: number; area: [number, number, number]; yRange: [number, number]; t: number; drift?: number }> = ({
  count, seed, area, yRange, t, drift = 0.05,
}) => (
  <>
    {Array.from({ length: count }).map((_, i) => {
      const x = (rnd(seed + i * 7) - 0.5) * area[0] + Math.sin(t * drift + i) * 0.08;
      const y = yRange[0] + rnd(seed + i * 13) * (yRange[1] - yRange[0]) + Math.sin(t * 0.3 + i * 2) * 0.06;
      const z = (rnd(seed + i * 17) - 0.5) * area[2];
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.07 + rnd(seed + i * 3) * 0.05, 8, 8]} />
          <meshBasicMaterial color={C.molecule} transparent opacity={0.9} />
        </mesh>
      );
    })}
  </>
);

const Earth: React.FC<{ p: V3; r: number; t: number }> = ({ p, r, t }) => (
  <group position={p}>
    <mesh rotation={[0.15, t * 0.01, 0]}>
      <sphereGeometry args={[r, 48, 32]} />
      <meshStandardMaterial color={C.earthBlue} roughness={0.6} metalness={0.05} />
    </mesh>
    {[
      { p: [0.6, 0.5, r * 0.99], s: [1.6, 0.8, 0.1] },
      { p: [-0.7, -0.2, r * 0.99], s: [1.3, 0.9, 0.1] },
      { p: [0.1, -0.8, r * 0.99], s: [1.1, 0.6, 0.1] },
    ].map((c, i) => (
      <mesh key={i} position={c.p as V3} scale={c.s as V3}>
        <sphereGeometry args={[0.5, 12, 10]} />
        <meshStandardMaterial color={C.earthGreen} roughness={0.9} metalness={0} />
      </mesh>
    ))}
    <mesh>
      <sphereGeometry args={[r * 1.05, 48, 32]} />
      <meshBasicMaterial color={C.atmosphere} transparent opacity={0.3} side={2} />
    </mesh>
  </group>
);

// ---------- LF03-specific 3D pieces ----------
const Mountain: React.FC<{ t: number }> = ({ t }) => {
  // Jagged snow ridge: 5 peaks, rock cones + white snow-cap cones.
  // NOT a smooth cone: peaks differ in height/width and the ridge steps
  // sideways, so the silhouette reads as Everest range from the front.
  const peaks: { x: number; h: number; r: number; z: number }[] = [
    { x: -5.2, h: 2.4, r: 2.0, z: -2.5 },
    { x: -2.8, h: 3.4, r: 2.3, z: -3.5 },
    { x: 0.0, h: 4.6, r: 2.6, z: -4.5 },
    { x: 2.9, h: 3.1, r: 2.2, z: -3.2 },
    { x: 5.4, h: 2.2, r: 1.9, z: -2.2 },
  ];
  return (
    <group>
      <mesh position={[0, -3.4, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color={C.ground} roughness={1} metalness={0} />
      </mesh>
      {peaks.map((pk, i) => (
        <group key={i} position={[pk.x, -3.4 + pk.h / 2, pk.z]}>
          <mesh>
            <coneGeometry args={[pk.r, pk.h, 7]} />
            <meshStandardMaterial color={i % 2 ? C.rockDark : C.rock} roughness={0.95} metalness={0} flatShading />
          </mesh>
          <mesh position={[0, pk.h * 0.32, 0]}>
            <coneGeometry args={[pk.r * 0.42, pk.h * 0.36, 7]} />
            <meshStandardMaterial color={C.snow} roughness={0.6} metalness={0} flatShading />
          </mesh>
        </group>
      ))}
      <Cloud p={[-4, 1.2, -2]} s={1.1} t={t} seed={11} />
      <Cloud p={[4.5, 0.6, -1]} s={0.9} t={t} seed={23} />
    </group>
  );
};

const Airplane: React.FC<{ t: number; x0: number }> = ({ t, x0 }) => {
  // Commercial jet: white tube, blue stripe, swept wings, tail fin,
  // window dots, twin engines. Flies left-to-right with a gentle bob.
  const x = x0 + t * 0.12;  // stays in frame for the whole 61 s scene
  const y = 0.6 + Math.sin(t * 0.8) * 0.12;
  return (
    <group position={[x, y, 0]} rotation={[0, 0.45, 0.04]}>  {/* 3/4 view: wings visible, not edge-on */}
      {/* fuselage */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.55, 0.55, 5.2, 24]} />
        <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
      </mesh>
      {/* nose + tail */}
      <mesh position={[2.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.55, 1.1, 24]} />
        <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[-2.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.5, 0.9, 24]} />
        <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
      </mesh>
      {/* blue cheatline: thin box on the near side, not a half-cylinder slab */}
      <mesh position={[0, 0.12, 0.54]}>
        <boxGeometry args={[4.4, 0.16, 0.04]} />
        <meshStandardMaterial color={C.planeBlue} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* wings: swept back, flattened boxes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.2, 0, s * 1.9]} rotation={[0, s * 0.5, 0]} scale={[1, 0.08, 1]}>
          <boxGeometry args={[1.6, 0.22, 3.4]} />
          <meshStandardMaterial color={C.planeWhite} roughness={0.4} metalness={0.25} />
        </mesh>
      ))}
      {/* tail fin */}
      <mesh position={[-2.6, 0.75, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.9, 1.5, 0.14]} />
        <meshStandardMaterial color={C.planeBlue} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* engines */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.9, -0.55, s * 1.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.28, 0.28, 1.1, 16]} />
          <meshStandardMaterial color={C.planeWhite} roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
      {/* window dots */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-1.6 + i * 0.5, 0.18, 0.55]}>
          <boxGeometry args={[0.16, 0.14, 0.05]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
      ))}
    </group>
  );
};

const Rocket: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const flick = 1 + Math.sin(t * 28) * 0.18 + Math.sin(t * 47) * 0.1;
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <cylinderGeometry args={[0.5, 0.5, 3.2, 24]} />
        <meshStandardMaterial color={C.rocketWhite} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <coneGeometry args={[0.5, 1.2, 24]} />
        <meshStandardMaterial color={C.planeBlue} roughness={0.4} metalness={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.5, -1.5, 0]}>
          <boxGeometry args={[0.12, 1.0, 0.9]} />
          <meshStandardMaterial color={C.planeBlue} roughness={0.4} metalness={0.25} />
        </mesh>
      ))}
      {/* flame, flickers */}
      <mesh position={[0, -2.1 * flick, 0]} scale={[1, flick, 1]}>
        <coneGeometry args={[0.45, 1.6, 16]} />
        <meshBasicMaterial color={C.flame} transparent opacity={0.95} />
      </mesh>
      {/* smoke puffs drifting down behind */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.sin(i * 2.1) * 0.8, -3.4 - i * 0.7 - (t % 1) * 0.5, -0.3]}>
          <sphereGeometry args={[0.55 + i * 0.25, 10, 8]} />
          <meshStandardMaterial color={C.cloudWhite} roughness={1} metalness={0} transparent opacity={0.55 - i * 0.15} />
        </mesh>
      ))}
    </group>
  );
};

const ISS: React.FC<{ t: number }> = ({ t }) => {
  const bob = Math.sin(t * 0.6) * 0.08;
  return (
    <group position={[0, 0.4 + bob, 0]} rotation={[0, 0, 0.06]}>
      {/* truss */}
      <mesh>
        <boxGeometry args={[7.5, 0.18, 0.18]} />
        <meshStandardMaterial color={C.issSilver} roughness={0.4} metalness={0.6} />
      </mesh>
      {/* solar wings */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.9, 0, 0]}>
          <boxGeometry args={[3.2, 0.12, 1.7]} />
          <meshStandardMaterial color={C.panelBlue} roughness={0.3} metalness={0.5} emissive="#1B3A6B" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* modules */}
      {[-1.2, 0, 1.2].map((x, i) => (
        <mesh key={i} position={[x, -0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 1.1, 16]} />
          <meshStandardMaterial color={C.rocketWhite} roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
      {/* dish */}
      <mesh position={[1.8, 0.35, 0]} rotation={[0.4, 0, 0]}>
        <coneGeometry args={[0.3, 0.4, 12, 1, true]} />
        <meshStandardMaterial color={C.issSilver} roughness={0.4} metalness={0.6} side={2} />
      </mesh>
    </group>
  );
};

const FallFigure: React.FC<{ t: number; y: number; rotZ: number }> = ({ t, y, rotZ }) => {
  // Abstract suited figure: white torso, helmet sphere, 4 limbs.
  // Small on screen by design (a person at 39 km is a speck); the
  // silhouette is a falling person, not a detailed character.
  const wig = Math.sin(t * 3) * 0.06;
  return (
    <group position={[0, y, 0]} rotation={[0, 0, rotZ + wig]}>
      <mesh>
        <cylinderGeometry args={[0.26, 0.3, 1.0, 12]} />
        <meshStandardMaterial color={C.rocketWhite} roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshStandardMaterial color={C.rocketWhite} roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.72, 0.22]}>
        <sphereGeometry args={[0.18, 12, 10]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`a${s}`} position={[s * 0.45, 0.35, 0]} rotation={[0, 0, s * 0.9]}>
          <cylinderGeometry args={[0.09, 0.09, 0.8, 8]} />
          <meshStandardMaterial color={C.rocketWhite} roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`l${s}`} position={[s * 0.18, -0.75, 0]} rotation={[0, 0, s * 0.25]}>
          <cylinderGeometry args={[0.1, 0.1, 0.85, 8]} />
          <meshStandardMaterial color={C.rocketWhite} roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
};

const Parachute: React.FC<{ open: number; y: number }> = ({ open, y }) => (
  <group position={[0, y, 0]} scale={[open, open, open]}>
    <mesh position={[0, 0.9, 0]}>
      <sphereGeometry args={[1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#FF6B35" roughness={0.7} metalness={0} side={2} />
    </mesh>
    {[-1, 0, 1].map((s) => (
      <mesh key={s} position={[s * 0.55, 0.35, 0]} rotation={[0, 0, s * 0.5]}>
        <cylinderGeometry args={[0.02, 0.02, 1.0, 6]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
    ))}
  </group>
);

const PressureColumn: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const climb = interpolate(t, [a.bab2_w, a.fade_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const markerY = -3.5 + climb * 7.5;
  return (
    <group>
      {/* glowing column */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 8.5, 12]} />
        <meshBasicMaterial color={C.skyLight} transparent opacity={0.35} />
      </mesh>
      {/* dense molecules at the bottom, sparse at the top */}
      <MoleculeField count={30} seed={51} area={[2.4, 0, 1.2]} yRange={[-3.5, -0.5]} t={t} />
      <MoleculeField count={10} seed={77} area={[2.4, 0, 1.2]} yRange={[-0.5, 2]} t={t} />
      <MoleculeField count={4} seed={99} area={[2.4, 0, 1.2]} yRange={[2, 4]} t={t} />
      {/* climbing marker */}
      <mesh position={[0, markerY, 0]}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshBasicMaterial color={C.amber} />
      </mesh>
      <mesh position={[0, markerY, 0]}>
        <sphereGeometry args={[0.45, 16, 12]} />
        <meshBasicMaterial color={C.amber} transparent opacity={0.25} />
      </mesh>
      {/* ground: Earth disc at the bottom */}
      <Earth p={[0, -5.2, -3]} r={2.8} t={t} />
    </group>
  );
};

// ---------- scenes ----------
const Scene: React.FC<{ t: number; a: Record<string, number>; frame: number }> = ({ t, a, frame }) => {
  const sc = t < a.bab2_w ? 1 : t < a.everest_w ? 2 : t < a.plane_w ? 3 : t < a.armstrong_w ? 4 : t < a.baum_w ? 5 : t < a.karman_w ? 6 : t < a.recap_w ? 7 : 8;
  const rise = interpolate(t, [a.hook_mid, a.bab2_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const skyTop = lerpHex(C.sky, C.skyDeep, rise * 0.5);
  const skyHor = lerpHex("#BFE3FF", "#8FB8E8", rise);
  if (sc === 1) {
    return (
      <>
        <SkyDome top={skyTop} horizon={skyHor} />
        <mesh position={[4.0, 4.5, -18]}>
          <sphereGeometry args={[1.1, 24, 18]} />
          <meshBasicMaterial color={C.sunWhite} />
        </mesh>
        <mesh position={[4.0, 4.5, -18]} scale={1 + 0.6 * win(t, a.hook_mid, a.hook_mid + 2.5)}>
          <sphereGeometry args={[1.5, 24, 18]} />
          <meshBasicMaterial color={C.sunWhite} transparent opacity={0.25} />
        </mesh>
        {/* sun glow pulses at hook_mid instead of beam boxes (the boxes
            rendered as a dark square frame even at opacity 0) */}
        <fog attach="fog" args={[lerpHex(C.sky, C.skyDeep, rise * 0.5), 18, 60]} />
        <mesh position={[0, -3.6, -6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 24]} />
          <meshStandardMaterial color={C.ground} roughness={1} metalness={0} />
        </mesh>
        <mesh position={[0, -3.55, -12]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 6]} />
          <meshStandardMaterial color={C.sea} roughness={0.4} metalness={0.1} />
        </mesh>
        <Cloud p={[-5, 2.2, -4]} s={1.3} t={t} seed={5} />
        <Cloud p={[2, 1.4, -6]} s={1.0} t={t} seed={9} />
        <Cloud p={[8.5, 0.8, -6]} s={1.4} t={t} seed={13} />
        <MoleculeField count={42} seed={21} area={[14, 0, 6]} yRange={[-2.5, 3]} t={t} />
      </>
    );
  }
  if (sc === 2) {
    return (
      <>
        <fog attach="fog" args={[C.skyDeep, 18, 60]} />
        <SkyDome top={C.night} horizon={C.skyDeep} />
        <Stars count={40} seed={31} minY={1} />
        <PressureColumn t={t} a={a} />
      </>
    );
  }
  if (sc === 3) {
    const dark = interpolate(t, [a.everest_w, a.thin3_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <fog attach="fog" args={[C.skyViolet, 18, 60]} />
        <SkyDome top={lerpHex(C.skyDeep, C.skyViolet, dark)} horizon={lerpHex(C.skyLight, C.skyDeep, dark)} />
        <Stars count={60} seed={41} minY={2} />
        <Mountain t={t} />
        <MoleculeField count={12} seed={61} area={[12, 0, 5]} yRange={[-1, 3]} t={t} />
      </>
    );
  }
  if (sc === 4) {
    const dark = interpolate(t, [a.plane_w, a.tropo_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <fog attach="fog" args={[C.night, 18, 60]} />
        <SkyDome top={lerpHex(C.skyViolet, C.night, dark)} horizon={lerpHex(C.skyDeep, C.skyViolet, dark)} />
        <Stars count={90} seed={71} minY={1.5} />
        <Airplane t={t - a.plane_w} x0={-5} />
        <Cloud p={[-4, -1.8, -3]} s={1.4} t={t} seed={17} />
        <Cloud p={[3, -2.2, -5]} s={1.2} t={t} seed={19} />
        <Cloud p={[8, -1.5, -4]} s={1.0} t={t} seed={29} />
        <MoleculeField count={8} seed={81} area={[12, 0, 5]} yRange={[-1, 3]} t={t} />
      </>
    );
  }
  if (sc === 5) {
    return (
      <>
        <fog attach="fog" args={[C.space, 20, 80]} />
        <SkyDome top={C.space} horizon={C.skyViolet} />
        <Stars count={180} seed={91} minY={-2} />
        <Earth p={[0, -11.5, -6]} r={8} t={t} />
        <MoleculeField count={3} seed={101} area={[10, 0, 4]} yRange={[0, 3]} t={t} />
      </>
    );
  }
  if (sc === 6) {
    const fall = interpolate(t, [a.fall_w, a.para_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const figY = 3.2 - fall * 4.6;
    const para = interpolate(t, [a.para_w, a.para_w + 1.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <fog attach="fog" args={[C.space, 20, 80]} />
        <SkyDome top={C.space} horizon={C.night} />
        <Stars count={200} seed={111} minY={-2} />
        <Earth p={[0, -12, -7]} r={8.5} t={t} />
        {/* capsule, drifting away at the top */}
        <group position={[-3.2, 3.8 + Math.sin(t * 0.5) * 0.1, -1]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.45, 0.45, 1.2, 16]} />
            <meshStandardMaterial color={C.rocketWhite} roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0.75, 0, 0]}>
            <coneGeometry args={[0.45, 0.6, 16]} />
            <meshStandardMaterial color={C.planeBlue} roughness={0.4} metalness={0.25} />
          </mesh>
        </group>
        <FallFigure t={t} y={figY} rotZ={fall * 0.5} />
        <Parachute open={para} y={figY + 0.6} />
      </>
    );
  }
  if (sc === 7) {
    const rocketY = interpolate(t, [a.karman_w, a.iss_w], [-2.5, 3.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const rocketO = win(t, a.karman_w, a.iss_w + 0.5);
    const issO = win(t, a.iss_w, a.recap_w);
    return (
      <>
        <fog attach="fog" args={[C.space, 20, 80]} />
        <SkyDome top={C.space} horizon={C.night} />
        <Stars count={220} seed={131} minY={-2} />
        <Earth p={[0, -12.5, -7]} r={9} t={t} />
        {/* Karman ring marker */}
        <mesh position={[0, 1.2, -1]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.4, 0.05, 8, 60]} />
          <meshBasicMaterial color={C.amber} transparent opacity={0.8 * win(t, a.karman_w, a.nowings_w + 1)} />
        </mesh>
        <group visible={rocketO > 0.01}>
          <Rocket t={t} y={rocketY} />
        </group>
        <group visible={issO > 0.01}>
          <ISS t={t} />
        </group>
      </>
    );
  }
  // SC-08: back home, same bright sky as the hook.
  return (
    <>
      <fog attach="fog" args={[C.sky, 18, 60]} />
      <SkyDome top={C.sky} horizon="#BFE3FF" />
      <mesh position={[4.0, 4.5, -18]}>
        <sphereGeometry args={[1.1, 24, 18]} />
        <meshBasicMaterial color={C.sunWhite} />
      </mesh>
      <mesh position={[4.0, 4.5, -18]}>
        <sphereGeometry args={[1.5, 24, 18]} />
        <meshBasicMaterial color={C.sunWhite} transparent opacity={0.25} />
      </mesh>
      <mesh position={[0, -3.6, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color={C.ground} roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0, -3.55, -12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 6]} />
        <meshStandardMaterial color={C.sea} roughness={0.4} metalness={0.1} />
      </mesh>
      <Cloud p={[-5, 2.2, -4]} s={1.3} t={t} seed={5} />
      <Cloud p={[2, 1.4, -6]} s={1.0} t={t} seed={9} />
      <Cloud p={[8.5, 0.8, -6]} s={1.4} t={t} seed={13} />
      <MoleculeField count={42} seed={21} area={[14, 0, 6]} yRange={[-2.5, 3]} t={t} />
    </>
  );
};

const Rig: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const camera = useThree((s) => s.camera);
  const keys = [0, a.bab2_w, a.everest_w, a.plane_w, a.armstrong_w, a.baum_w, a.karman_w, a.recap_w, a.end_last];
  const angle = interpolate(t, keys, [0, 0.35, -0.3, 0.3, -0.25, 0.35, -0.3, 0.2, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dist = interpolate(t, keys, [13, 12.5, 13.5, 13, 14, 13.5, 14.5, 13, 13], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(t, keys, [0.2, 0.6, 0.3, 0.7, 0.5, 0.4, 0.6, 0.2, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, 0.4, 0);
  return null;
};

const CameraRig: React.FC<{ t: number; a: Record<string, number>; children: React.ReactNode }> = ({ t, a, children }) => (
  <ThreeCanvas width={1920} height={1080} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 80, position: [0, 0.2, 13] }}>
    <ambientLight intensity={0.55} />
    <directionalLight position={[6, 8, 5]} intensity={1.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#BFD8FF" />
    <directionalLight position={[0, 2, 8]} intensity={0.5} color="#FFE0B0" />
    <Rig t={t} a={a} />
    {children}
  </ThreeCanvas>
);

// ---------- HTML overlay labels (NOT in the 3D canvas) ----------
const labelStyle = (op: number, size = 40, color = C.ink, bg = C.pillWhite, top = 660, left = 960): React.CSSProperties => ({
  position: "absolute", top, left, transform: "translate(-50%, 0)", opacity: op,
  background: bg, color, fontSize: size, fontWeight: 800, fontFamily: FONT_S,
  padding: "16px 34px", borderRadius: 52, whiteSpace: "nowrap", letterSpacing: 0.5,
  boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
});
const titleStyle = (op: number, top = 470, size = 118): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color: C.pillWhite, fontSize: size, fontWeight: 900, fontFamily: FONT_S,
  letterSpacing: 1, textShadow: "0 4px 24px rgba(0,0,0,0.55)", whiteSpace: "nowrap",
});
const bigStyle = (op: number, top = 560, color: string = C.amber, size = 92): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color, fontSize: size, fontWeight: 900, fontFamily: FONT_S, letterSpacing: 1,
  textShadow: "0 4px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap",
});
const subStyle = (op: number, top = 760, size = 34): React.CSSProperties => ({
  position: "absolute", top, left: 960, transform: "translate(-50%, 0)", opacity: op,
  color: C.pillWhite, fontSize: size, fontWeight: 700, fontFamily: FONT_S,
  textShadow: "0 2px 12px rgba(0,0,0,0.6)", whiteSpace: "nowrap",
});

const Labels: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const L = (t0: number, t1: number, text: string, style: (op: number) => React.CSSProperties) => (
    <div style={style(win(t, t0, t1))}>{text}</div>
  );
  // Altitude readout: holds 0 km until the climb starts, then follows the
  // narrative altitude 0 -> 8.8 -> 11 -> 19 -> 30 -> 39 -> 100 -> 400 km.
  const alt = t < a.bab2_w ? 0 : interpolate(t, [a.bab2_w, a.everest_w, a.plane_w, a.armstrong_w, a.thirty_w, a.baum_w, a.para_w, a.karman_w, a.iss_w], [0, 8.8, 11, 19, 30, 39, 2.5, 100, 400], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const altTxt = alt < 20 ? alt.toFixed(1) : String(Math.round(alt));
  const altOp = win(t, a.hook_mid, a.recap_w);
  // Pressure bar: SC-02 only, barometric law p = 100% * 0.5^(alt/5.5).
  const pct = 100 * Math.pow(0.5, alt / 5.5);
  const barOp = win(t, a.bab2_w, a.everest_w);
  // Speed counter: counts 0 -> 1.357 km/jam across the fall.
  const spd = Math.round(interpolate(t, [a.speed_w, a.mach_w], [0, 1357], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const spdOp = win(t, a.fall_w, a.mach_w + 1.5);
  return (
    <>
      {/* altitude readout, top-right, persistent from the hook to the recap */}
      <div style={{ position: "absolute", top: 70, left: 1560, opacity: altOp, background: "rgba(16,32,46,0.72)", color: C.pillWhite, fontSize: 32, fontWeight: 800, fontFamily: FONT_S, padding: "12px 24px", borderRadius: 40, whiteSpace: "nowrap" }}>
        KETINGGIAN {altTxt} km
      </div>
      {/* pressure bar, SC-02 left side */}
      <div style={{ position: "absolute", top: 300, left: 140, opacity: barOp, fontFamily: FONT_S }}>
        <div style={{ color: C.pillWhite, fontSize: 28, fontWeight: 800, textShadow: "0 2px 10px rgba(0,0,0,0.6)", marginBottom: 10 }}>TEKANAN UDARA</div>
        <div style={{ width: 56, height: 300, background: "rgba(255,255,255,0.25)", borderRadius: 28, overflow: "hidden", position: "relative" }}>
          <div style={{ width: 56, height: `${pct * 3}px`, background: C.amber, position: "absolute", bottom: 0 }} />
        </div>
        <div style={{ color: C.amber, fontSize: 40, fontWeight: 900, marginTop: 12 }}>{Math.round(pct)}%</div>
      </div>
      {/* speed counter, SC-06 */}
      <div style={{ position: "absolute", top: 150, left: 960, transform: "translate(-50%, 0)", opacity: spdOp, color: C.amber, fontSize: 64, fontWeight: 900, fontFamily: FONT_S, textShadow: "0 4px 20px rgba(0,0,0,0.7)", whiteSpace: "nowrap" }}>
        {spd.toLocaleString("id-ID")} km/jam
      </div>
      {/* hook */}
      {L(a.hook_start, a.hook_mid, "BIRU CERAH", (op) => titleStyle(op))}
      {L(a.hook_mid, a.hook_end, "MAKIN TINGGI, MAKIN GELAP", (op) => labelStyle(op, 44))}
      {/* BAB 1: paradox */}
      {L(a.paradox_w, a.thick_w, "MATAHARI SAMA, UDARA BERUBAH", (op) => labelStyle(op))}
      {L(a.thick_w, a.thin1_w, "UDARA TEBAL DAN PADAT", (op) => labelStyle(op))}
      {L(a.thin1_w, a.black1_w, "SEMAKIN SEDIKIT UDARA", (op) => labelStyle(op))}
      {L(a.black1_w, a.climb0_w, "YANG TINGGAL HANYALAH HITAM", (op) => labelStyle(op))}
      {L(a.climb0_w, a.bab2_w, "NAIK PELAN-PELAN", (op) => labelStyle(op))}
      {/* BAB 2: pressure ladder */}
      {L(a.sealevel_w, a.column_w, "101.325 Pa", (op) => bigStyle(op))}
      {L(a.column_w, a.climb1_w, "BERAT KOLOM UDARA", (op) => labelStyle(op))}
      {L(a.climb1_w, a.exponent_w, "NAIK 1 km: TURUN 11%", (op) => labelStyle(op))}
      {L(a.exponent_w, a.scale_w, "p = p0 x e^(-h/H)", (op) => bigStyle(op, 560, C.pillWhite, 72))}
      {L(a.scale_w, a.half_w, "SKALA TINGGI: 8,5 km", (op) => labelStyle(op, 44))}
      {L(a.half_w, a.elev11_w, "SETENGAH TIAP 5,5 km", (op) => labelStyle(op, 44))}
      {L(a.elev11_w, a.elev20_w, "11 km: 22%", (op) => bigStyle(op))}
      {L(a.elev20_w, a.vanish_w, "20 km: 5%", (op) => bigStyle(op))}
      {L(a.vanish_w, a.fade_w, "TIDAK ADA GARIS", (op) => labelStyle(op))}
      {L(a.fade_w, a.everest_w, "WARNA IKUT MENIPIS", (op) => labelStyle(op))}
      {/* BAB 3: Everest */}
      {L(a.everest_w, a.third_w, "EVEREST - 8.849 m", (op) => bigStyle(op, 540, C.pillWhite, 84))}
      {L(a.third_w, a.oxygen_w, "TEKANAN: SEPERTIGA", (op) => labelStyle(op, 44))}
      {L(a.oxygen_w, a.darksky_w, "OKSIGEN LEBIH SEDIKIT", (op) => labelStyle(op))}
      {L(a.darksky_w, a.third2_w, "BIRU TUA, PEKAT", (op) => labelStyle(op, 44))}
      {L(a.third2_w, a.black2_w, "CAHAYA JUGA SEPERTIGA", (op) => labelStyle(op))}
      {L(a.black2_w, a.climbview_w, "LANGIT MULAI MENGHITAM", (op) => labelStyle(op))}
      {L(a.climbview_w, a.proof_w, "PENDAKI DI PUNCAK", (op) => labelStyle(op))}
      {L(a.proof_w, a.thin3_w, "BUKTI AWAL", (op) => labelStyle(op, 44))}
      {L(a.thin3_w, a.plane_w, "SEMAKIN SEDIKIT, SEMAKIN GELAP", (op) => labelStyle(op, 36))}
      {/* BAB 4: airplane */}
      {L(a.plane_w, a.temp_w, "JENDELA PESAWAT - 11 km", (op) => labelStyle(op, 40))}
      {L(a.temp_w, a.window_w, "-56,5 C", (op) => bigStyle(op))}
      {L(a.window_w, a.cloud_w, "INTIP LEWAT JENDELA", (op) => labelStyle(op))}
      {L(a.cloud_w, a.darkabove_w, "AWAN DI BAWAH", (op) => labelStyle(op, 44))}
      {L(a.darkabove_w, a.threequarter_w, "DI ATAS: PEKAT DAN KELAM", (op) => labelStyle(op, 36))}
      {L(a.threequarter_w, a.pile_w, "3/4 UDARA DI BAWAH", (op) => labelStyle(op, 44))}
      {L(a.pile_w, a.tropo_w, "UDARA MENUMPUK DI BAWAH", (op) => labelStyle(op, 36))}
      {L(a.tropo_w, a.armstrong_w, "TROPOSFER", (op) => bigStyle(op, 560, C.pillWhite, 84))}
      {/* BAB 5: Armstrong + 30 km */}
      {L(a.armstrong_w, a.boil_w, "BATAS ARMSTRONG - 19 km", (op) => labelStyle(op, 40))}
      {L(a.boil_w, a.suit_w, "CAIRAN MENDIDIH DI 37 C", (op) => labelStyle(op, 40))}
      {L(a.suit_w, a.stars_w, "WAJIB BAJU TEKAN", (op) => labelStyle(op, 44))}
      {L(a.stars_w, a.thirty_w, "BINTANG KELIHATAN SIANG HARI", (op) => labelStyle(op, 34))}
      {L(a.thirty_w, a.onepercent_w, "30 km", (op) => bigStyle(op))}
      {L(a.onepercent_w, a.ninetynine_w, "TEKANAN 1%", (op) => bigStyle(op))}
      {L(a.ninetynine_w, a.black5_w, "99% DI BAWAH", (op) => bigStyle(op))}
      {L(a.black5_w, a.strato_w, "LANGIT PRAKTIS HITAM", (op) => labelStyle(op))}
      {L(a.strato_w, a.baum_w, "STRATOSFER", (op) => bigStyle(op, 560, C.pillWhite, 84))}
      {/* BAB 6: Baumgartner */}
      {L(a.baum_w, a.speed_w, "39 km - FELIX BAUMGARTNER, 2012", (op) => labelStyle(op, 34))}
      {L(a.fall_w, a.mach_w, "TERJUN BEBAS", (op) => bigStyle(op, 560, C.pillWhite, 84))}
      {L(a.mach_w, a.curve_w, "1.357 km/jam - Mach 1,25", (op) => labelStyle(op, 40))}
      {L(a.curve_w, a.empty_w, "BUMI MELENGKUNG", (op) => labelStyle(op, 44))}
      {L(a.empty_w, a.record_w, "PRAKTIS HAMPA UDARA", (op) => labelStyle(op))}
      {L(a.record_w, a.para_w, "REKOR 2 TAHUN", (op) => labelStyle(op, 44))}
      {L(a.para_w, a.karman_w, "PARASUT: 2,5 km", (op) => labelStyle(op, 44))}
      {/* BAB 7: Karman + ISS + closing */}
      {L(a.karman_w, a.nowings_w, "GARIS KARMAN - 100 km", (op) => labelStyle(op, 40))}
      {L(a.nowings_w, a.iss_w, "PESAWAT TAK BISA TERBANG", (op) => labelStyle(op, 36))}
      {L(a.iss_w, a.seasky_w, "STASIUN ANTARIKSA - 400 km", (op) => labelStyle(op, 36))}
      {L(a.seasky_w, a.recap_w, "LANGIT HITAM, BERTABUR BINTANG", (op) => labelStyle(op, 36))}
      {L(a.recap_w, a.climb_w, "BIRU = WARNA UDARA", (op) => labelStyle(op, 44))}
      {L(a.climb_w, a.sub_w, "SEMAKIN TINGGI, SEMAKIN GELAP", (op) => labelStyle(op, 36))}
      {L(a.sub_w, a.tease_w, "SUBSCRIBE: SATU TEKA-TEKI SETIAP HARI", (op) => labelStyle(op, 34))}
      {L(a.tease_w, a.end_last, "BERIKUTNYA: KENAPA BINTANG BERKELIP", (op) => labelStyle(op, 34))}
    </>
  );
};

export const LF03: React.FC<LF03Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  for (const k of REQUIRED) if (!(k in tl.anchors)) throw new Error(`timeline.json is missing anchor "${k}"`);
  const a = guard(tl.anchors);
  const sc = t < a.bab2_w ? 1 : t < a.everest_w ? 2 : t < a.plane_w ? 3 : t < a.armstrong_w ? 4 : t < a.baum_w ? 5 : t < a.karman_w ? 6 : t < a.recap_w ? 7 : 8;
  const bg = sc === 1 ? C.sky : sc === 2 ? C.night : sc === 3 ? C.skyViolet : sc === 4 ? C.night : sc === 5 ? C.space : sc === 6 ? C.space : sc === 7 ? C.space : C.sky;
  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT_S }}>
      <CameraRig t={t} a={a}>
        <Scene t={t} a={a} frame={frame} />
      </CameraRig>
      <Labels t={t} a={a} />
    </AbsoluteFill>
  );
};
