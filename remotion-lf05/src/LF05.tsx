// LF05, PhysicAI Long-Form 05: "Kenapa Pelangi Bentuknya Busur? Pembiasan Cahaya Dijelaskan"
// 1920x1080, 24fps, 413.333s (9920 frames). FULL 3D via Three.js / R3F,
// one composition LF05, 7 scenes SC-01..SC-07 selected by timeline anchors.
// Storm-grey sky #6E7B8A + sunlit rain wall + green field. The core
// animation is the LIGHT RAY: a sun ray that refracts into ONE giant
// spherical raindrop, reflects once off the back wall, refracts out, and
// fans into the spectrum (red least bent, violet most). The sky bow is
// drawn as 7 concentric torus arcs, RED OUTSIDE / VIOLET INSIDE (verified
// against the double-rainbow reference photos). Camera: declarative
// CameraRig (dolly + orbit + rise), NO useFrame(), NO zoom float, NO
// camera roll ever. Materials: metalness capped 0.65-0.7. Lighting: warm
// low sun key 1.9 with shadows, cool sky fill 0.6, warm bounce 0.5. NO
// plain black/dark void background, every scene has real context (field,
// rain wall, drop, sky, night, airplane). On-screen text: HTML overlay
// (NOT in the 3D canvas), safe zones x 96-1824, y 60-900. Captions are NOT
// in Remotion, burned post-render from the Whisper .ass (numbers as
// digits). Honesty: the sun, rain wall, drops, rays and arcs are a 3D
// visualisation of the optics, not a photograph of a real rainbow; the
// drop is drawn large so the ray path reads; every angle on screen
// (42 deg, 40 deg, 51 deg, 42 deg 22', 40 deg 39') comes from the package
// sources; the secondary bow is drawn fainter by eye, not to a measured
// ratio (no source gives one).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { C, FONT_S, FPS, LF05Props, REQUIRED, SPECTRUM, guard } from "./timeline";

// ---------- helpers ----------
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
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
const FLOOR = -3.0;

// A cylinder beam between two points in the XY plane (fixed z).
const Beam: React.FC<{ p0: V3; p1: V3; r?: number; color: string; op?: number }> = ({ p0, p1, r = 0.07, color, op = 0.95 }) => {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return null;
  const mid: V3 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, p0[2]];
  return (
    <mesh position={mid} rotation={[0, 0, Math.atan2(-dx, dy)]}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshBasicMaterial color={color} transparent opacity={op} />
    </mesh>
  );
};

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
          <meshStandardMaterial color="#FFFFFF" roughness={1} metalness={0} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
};

// Sun disc + glow, low in the sky (behind the viewer in CH1, so placed
// low-left; the key light comes from the same direction).
const Sun: React.FC<{ p?: V3; s?: number }> = ({ p = [-7.5, 1.2, -12], s = 1 }) => (
  <group position={p}>
    <mesh>
      <sphereGeometry args={[1.0 * s, 24, 18]} />
      <meshBasicMaterial color={C.sunWhite} />
    </mesh>
    <mesh>
      <sphereGeometry args={[1.55 * s, 24, 18]} />
      <meshBasicMaterial color={C.sunGold} transparent opacity={0.25} />
    </mesh>
  </group>
);

// Green field: the ground plane. Top edge at FLOOR.
const Field: React.FC<{ color?: string }> = ({ color = C.field }) => (
  <mesh position={[0, FLOOR - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[70, 36]} />
    <meshStandardMaterial color={color} roughness={1} metalness={0} />
  </mesh>
);

// Rain wall: a translucent sheet + falling streaks that MUST move every
// second (Rule 14). Streaks fall from y=+5 to y=-3.5 and wrap.
const RainWall: React.FC<{ t: number; z?: number; count?: number; seed?: number; op?: number }> = ({ t, z = -7, count = 70, seed = 11, op = 0.5 }) => {
  const streaks: { x: number; y: number; len: number; sp: number }[] = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd(seed + i * 3) - 0.5) * 22;
    const sp = 2.6 + rnd(seed + i * 5) * 1.8;
    const y0 = 5 - (((t * sp + rnd(seed + i * 7) * 8.5) % 8.5) + 8.5) % 8.5;
    streaks.push({ x, y: y0, len: 0.5 + rnd(seed + i * 11) * 0.5, sp });
  }
  // No backdrop plane: a translucent sheet reads as a fake rectangle
  // against the sky (stills f48/f240). Streaks alone read as rain.
  return (
    <group>
      {streaks.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, z + 0.4 + rnd(seed + i) * 0.8]} rotation={[0, 0, 0.06]}>
          <boxGeometry args={[0.045, s.len, 0.045]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={op} />
        </mesh>
      ))}
    </group>
  );
};

// Observer seen from behind (head + shadow mark the antisolar point).
// Reuses the LF04 person build, turned away from the camera.
const Observer: React.FC<{ t: number; x: number; z?: number; s?: number; shirt?: string }> = ({ t, x, z = 1.5, s = 1, shirt = C.personShirt }) => {
  const bob = Math.sin(t * 1.2) * 0.02;
  return (
    <group position={[x, FLOOR + bob, z]} rotation={[0, Math.PI, 0]} scale={[s, s, s]}>
      {[-1, 1].map((sd) => (
        <mesh key={`leg${sd}`} position={[0, 0.45, sd * 0.15]}>
          <cylinderGeometry args={[0.09, 0.11, 0.9, 10]} />
          <meshStandardMaterial color={C.personPants} roughness={0.9} metalness={0} />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.26, 0.3, 0.85, 14]} />
        <meshStandardMaterial color={shirt} roughness={0.8} metalness={0} />
      </mesh>
      <group position={[0.05, 1.78, 0]}>
        <mesh>
          <sphereGeometry args={[0.26, 18, 14]} />
          <meshStandardMaterial color={C.personSkin} roughness={0.7} metalness={0} />
        </mesh>
        <mesh position={[-0.08, 0.1, 0]} scale={[1, 0.7, 1]}>
          <sphereGeometry args={[0.24, 14, 10]} />
          <meshStandardMaterial color={C.ink} roughness={0.9} metalness={0} />
        </mesh>
      </group>
      <mesh position={[0.22, 1.5, -0.32]} rotation={[0, 0, -1.15]}>
        <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} />
        <meshStandardMaterial color={shirt} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[-0.05, 1.05, 0.38]} rotation={[0, 0, 0.25]}>
        <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} />
        <meshStandardMaterial color={shirt} roughness={0.8} metalness={0} />
      </mesh>
    </group>
  );
};

// Head shadow: the dark ellipse on the field where the observer's head
// shadow falls — that point IS the antisolar point, the bow's centre.
const HeadShadow: React.FC<{ x?: number; z?: number; s?: number; op?: number }> = ({ x = 0.8, z = -1.5, s = 1, op = 0.45 }) => (
  <mesh position={[x, FLOOR + 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6 * s, 1, 1]}>
    <circleGeometry args={[0.55 * s, 20]} />
    <meshBasicMaterial color="#1A2836" transparent opacity={op} />
  </mesh>
);

// Fist gauge: 4 fists stacked from the horizon to the bow top, appearing
// one by one (fist_w -> fist4_w). One fist ~ 10 deg, four fists ~ 42 deg.
const FistGauge: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const n = t < a.fist_w ? 0 : t < a.fist4_w ? Math.min(4, 1 + Math.floor(((t - a.fist_w) / (a.fist4_w - a.fist_w)) * 4)) : 4;
  return (
    <group>
      {/* guide line from the horizon up, alongside the bow's left foot */}
      <Beam p0={[-6.5, FLOOR, -4]} p1={[-6.5, 1.6, -4]} r={0.03} color={C.pillWhite} op={0.5} />
      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={i} position={[-6.5, FLOOR + 0.55 + i * 0.95, -4]} scale={[1, 0.8, 0.9]} visible={i < n}>
          <sphereGeometry args={[0.42, 16, 12]} />
          <meshStandardMaterial color={C.personSkin} roughness={0.7} metalness={0} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- the giant raindrop (SPHERE, never a teardrop) ----------
// Drop centre D, radius R. The sun ray enters upper-left, refracts,
// reflects off the back wall (right), refracts out lower-left.
// Path points (XY plane, z = -2): entry -> reflect -> exit -> out.
const DROP: V3 = [0, 1.0, -2];
const R = 2.4;
const P_IN: V3 = [-6.5, 4.4, -2];
const P_ENTRY: V3 = [-1.7, 2.65, -2];
const P_BACK: V3 = [2.15, 0.45, -2];
const P_EXIT: V3 = [-1.7, -0.75, -2];
const P_OUT: V3 = [-6.5, -2.6, -2];
// Colour fan: 7 rays leaving the exit point, red least bent (top) to
// violet most bent (bottom). Angles below the horizontal, in degrees.
const FAN_ANGLES = [-10, -13, -16, -19, -22, -25, -28];

const Drop: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  // Travelling pulse along the ray path (loops every 2.4 s).
  const segs: [V3, V3][] = [[P_IN, P_ENTRY], [P_ENTRY, P_BACK], [P_BACK, P_EXIT], [P_EXIT, P_OUT]];
  const lens = segs.map(([p0, p1]) => Math.hypot(p1[0] - p0[0], p1[1] - p0[1]));
  const total = lens.reduce((s, v) => s + v, 0);
  const d = ((t - a.drop_w) % 2.4) / 2.4 * total;
  let acc = 0;
  let pulse: V3 = P_IN;
  for (let i = 0; i < segs.length; i++) {
    if (d <= acc + lens[i]) {
      const k = (d - acc) / lens[i];
      const [p0, p1] = segs[i];
      pulse = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, -2];
      break;
    }
    acc += lens[i];
  }
  const showPath = t >= a.drop_w;
  const fanGrow = interpolate(t, [a.colors_w, a.newton_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <group>
      {/* the drop: a true sphere, water material */}
      <mesh position={DROP}>
        <sphereGeometry args={[R, 48, 32]} />
        <meshPhysicalMaterial color={C.drop} roughness={0.05} metalness={0} transparent opacity={0.42} clearcoat={1} />
      </mesh>
      {/* inner highlight: a smaller bright sphere offset toward the sun */}
      <mesh position={[-0.7, 0.9, -1.2]}>
        <sphereGeometry args={[0.55, 16, 12]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.35} />
      </mesh>
      {/* ray path: faint static beams + the travelling bright pulse */}
      {showPath && (
        <>
          <Beam p0={P_IN} p1={P_ENTRY} r={0.09} color={C.rayWhite} op={0.6} />
          <Beam p0={P_ENTRY} p1={P_BACK} r={0.12} color={C.rayGold} op={0.9} />
          <Beam p0={P_BACK} p1={P_EXIT} r={0.12} color={C.rayGold} op={0.9} />
          <Beam p0={P_EXIT} p1={P_OUT} r={0.09} color={C.rayWhite} op={0.6} />
          <mesh position={pulse}>
            <sphereGeometry args={[0.16, 14, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={pulse}>
            <sphereGeometry args={[0.28, 14, 10]} />
            <meshBasicMaterial color={C.rayGold} transparent opacity={0.4} />
          </mesh>
        </>
      )}
      {/* colour fan: grows from the exit point during colors_w -> newton_w */}
      {fanGrow > 0 && FAN_ANGLES.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const len = 2.8 * fanGrow;
        const p1: V3 = [P_EXIT[0] + Math.cos(rad) * len, P_EXIT[1] + Math.sin(rad) * len, -2];
        return <Beam key={i} p0={P_EXIT} p1={p1} r={0.09} color={SPECTRUM[i]} op={0.95} />;
      })}
      {/* many parallel rays entering at different heights (bab3 pile-up):
          9 entry rays, converging toward the 42 deg exit line */}
      {t >= a.imagine_w && Array.from({ length: 7 }).map((_, i) => {
        const y = -0.8 + i * 0.42;
        const entryY = y * 0.9;
        const p0: V3 = [-4.5, y + 1.6, -2];
        const p1: V3 = [-1.7, entryY, -2];
        const vis = t >= a.imagine_w + i * 0.15;
        return vis ? <Beam key={i} p0={p0} p1={p1} r={0.04} color={C.rayWhite} op={0.45} /> : null;
      })}
      {/* the 42 deg pile-up line: a bright gold beam along the exit
          direction, appearing at angle42_w */}
      {t >= a.angle42_w && (
        <Beam p0={P_EXIT} p1={[-6.5, -3.4, -2]} r={0.16} color={C.rayGold} op={0.95} />
      )}
    </group>
  );
};

// ---------- rainbow bow (7 concentric arcs, red OUTSIDE, violet INSIDE) ----------
// Centre C0 = antisolar point, at the field line (y = FLOOR) so the lower
// half is hidden by the ground and the upper half reads as the bow.
// full=true draws the whole circle (hook); arc=PI draws the upper half.
const Bow: React.FC<{ full?: boolean; op?: number; mono?: string; cx?: number; cy?: number; z?: number; r0?: number; fade?: number }> = ({
  full = false, op = 0.95, mono, cx = 0, cy = FLOOR, z = -8, r0 = 6.6, fade = 1,
}) => (
  <group position={[cx, cy, z]}>
    {SPECTRUM.map((col, i) => {
      const r = r0 + (SPECTRUM.length - 1 - i) * 0.24;
      return (
        <mesh key={i} rotation={[0, 0, 0]}>
          <torusGeometry args={[r, 0.11, 8, 96, full ? Math.PI * 2 : Math.PI]} />
          <meshBasicMaterial color={mono ?? col} transparent opacity={op * fade} />
        </mesh>
      );
    })}
  </group>
);

// Rising ground: during the hook the ground slides up from below the frame
// to the horizon line, cutting the full circle into the familiar arc.
const RisingGround: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const top = interpolate(t, [a.circle_w, a.why42_w], [-8, FLOOR], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <mesh position={[0, top - 0.5, 0]}>
      <boxGeometry args={[70, 1, 36]} />
      <meshStandardMaterial color={C.field} roughness={1} metalness={0} />
    </mesh>
  );
};

// Angle arc: draws 0 -> 42 deg from the antisolar point to the red bow,
// during angle42_w -> pileup_w. The gold radial line ENDS ON the red
// (outer) bow at 42 deg — the arc must not float (LF04 panel lesson).
const AngleArc: React.FC<{ t: number; a: Record<string, number>; z?: number; bowR?: number }> = ({ t, a, z = -8, bowR = 8.04 }) => {
  const k = interpolate(t, [a.angle42_w, a.pileup_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arc = (42 * Math.PI) / 180 * k;
  const ARC_R = 6.0;
  const c42 = Math.cos((42 * Math.PI) / 180);
  const s42 = Math.sin((42 * Math.PI) / 180);
  return (
    <group position={[0, FLOOR, z]}>
      {/* radius line along the horizon (antisolar direction) */}
      <Beam p0={[0, 0, 0]} p1={[ARC_R, 0, 0]} r={0.08} color={C.pillWhite} op={0.8 * k} />
      {/* radius line to the red bow at 42 deg — reaches the bow itself */}
      <Beam p0={[0, 0, 0]} p1={[bowR * c42, bowR * s42, 0]} r={0.08} color={C.rayGold} op={0.8 * k} />
      {/* the arc itself, drawing from 0 to 42 deg */}
      {arc > 0.01 && (
        <mesh>
          <torusGeometry args={[ARC_R, 0.14, 8, 48, arc]} />
          <meshBasicMaterial color={C.rayGold} transparent opacity={0.95} />
        </mesh>
      )}
    </group>
  );
};

// ---------- airplane (simple, reads at phone scale) ----------
const Airplane: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const bob = Math.sin(t * 0.9) * 0.08;
  return (
    <group position={[-1.5, 2.6 + bob, -3]} rotation={[0, 0.35, 0.06]}>
      {/* fuselage */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 4.6, 20]} />
        <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
      </mesh>
      {/* nose + tail cones */}
      <mesh position={[2.7, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.42, 1.1, 20]} />
        <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[-2.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.4, 0.9, 20]} />
        <meshStandardMaterial color={C.planeGrey} roughness={0.4} metalness={0.25} />
      </mesh>
      {/* wings */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.3, 0, s * 1.9]}>
          <boxGeometry args={[1.4, 0.1, 2.6]} />
          <meshStandardMaterial color={C.planeWhite} roughness={0.35} metalness={0.25} />
        </mesh>
      ))}
      {/* tail fin */}
      <mesh position={[-2.3, 0.55, 0]}>
        <boxGeometry args={[0.7, 1.0, 0.12]} />
        <meshStandardMaterial color={C.sunOrange} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* windows */}
      {[-1.4, -0.6, 0.2, 1.0].map((wx, i) => (
        <mesh key={i} position={[wx, 0.18, 0.43]}>
          <boxGeometry args={[0.3, 0.18, 0.04]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- scenes ----------
const Scene: React.FC<{ t: number; a: Record<string, number>; frame: number }> = ({ t, a, frame }) => {
  const sc = t < a.bab1_w ? 1 : t < a.bab2_w ? 2 : t < a.bab3_w ? 3 : t < a.bab4_w ? 4 : t < a.bab5_w ? 5 : t < a.penutup_w ? 6 : 7;
  if (sc === 1) {
    // SC-01 hook: full rainbow circle in the sky; the ground slides up
    // and cuts it to the familiar arc.
    return (
      <>
        <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Bow full op={0.95} />
        <RisingGround t={t} a={a} />
        {/* NO base Field here: it would occlude the full circle from
            frame 0. The RisingGround IS the ground in the hook. */}
        <Cloud p={[-6, 4.6, -10]} s={1.2} t={t} seed={5} />
        <Cloud p={[5, 4.8, -10]} s={1.0} t={t} seed={9} />
        <RainWall t={t} z={-9} count={40} op={0.35} />
      </>
    );
  }
  if (sc === 2) {
    // SC-02 bab1: observer from behind, sun low behind, rain wall ahead;
    // fist-hand measures four fists from horizon to bow top.
    const dim = interpolate(t, [a.noon_w, a.magrib_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <SkyDome top={lerpHex(C.skyStorm, C.skyDusk, dim)} horizon={lerpHex(C.skyStormLight, C.sunOrange, dim * 0.6)} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Field />
        <RainWall t={t} z={-7} />
        <Bow op={0.95} />
        <Observer t={t} x={-4.5} />
        <HeadShadow />
        <FistGauge t={t} a={a} />
        <Cloud p={[-6, 4.6, -10]} s={1.2} t={t} seed={5} />
        <Cloud p={[5, 4.8, -10]} s={1.0} t={t} seed={9} />
      </>
    );
  }
  if (sc === 3) {
    // SC-03 bab2: ONE giant spherical drop; ray refracts in, reflects
    // once, refracts out; the colour fan spreads. Prism beside it.
    return (
      <>
        <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Sun p={[-6.5, 4.4, -12]} />
        <mesh position={[0, FLOOR - 0.05, -2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 30]} />
          <meshStandardMaterial color={C.fieldDark} roughness={1} metalness={0} />
        </mesh>
        <Drop t={t} a={a} />
        {/* prism beside the drop (Newton beat): a triangular prism that
            also splits white light — drawn as a 3-sided cone standing up */}
        {t >= a.newton_w && (
          <group position={[5.2, FLOOR + 1.1, -2]}>
            <mesh rotation={[0, 0, 0]}>
              <cylinderGeometry args={[1.0, 1.0, 2.2, 3]} />
              <meshPhysicalMaterial color={C.drop} roughness={0.05} metalness={0} transparent opacity={0.6} clearcoat={1} />
            </mesh>
            {/* mini fan out of the prism */}
            {FAN_ANGLES.slice(0, 3).map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              const p1: V3 = [5.2 + 1.6 + Math.cos(rad) * 1.8, FLOOR + 1.1 + Math.sin(rad) * 1.8, -2];
              return <Beam key={i} p0={[6.2, FLOOR + 1.1, -2]} p1={p1} r={0.06} color={SPECTRUM[i * 2]} op={0.9} />;
            })}
          </group>
        )}
        <RainWall t={t} z={-9} count={30} op={0.3} />
      </>
    );
  }
  if (sc === 4) {
    // SC-04 bab3: many rays pile up at the 42 deg line (in the drop);
    // the angle arc draws itself; the timeline 1307 -> 1637 -> Newton
    // is an HTML overlay. The sky bow stands behind the drop so the
    // 42 deg line has somewhere to point.
    return (
      <>
        <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Sun p={[-6.5, 4.4, -12]} />
        <mesh position={[0, FLOOR - 0.05, -2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 30]} />
          <meshStandardMaterial color={C.fieldDark} roughness={1} metalness={0} />
        </mesh>
        <Bow op={0.55} z={-10} r0={7.4} />
        <Drop t={t} a={a} />
        <AngleArc t={t} a={a} z={-10} bowR={8.84} />
        <RainWall t={t} z={-11} count={30} op={0.3} />
      </>
    );
  }
  if (sc === 5) {
    // SC-05 bab4: primary bow + secondary bow fading in outside it
    // (reversed colours); the band between the bows darkens.
    const sec = interpolate(t, [a.angle51_w, a.bright_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const band = interpolate(t, [a.alexander_w, a.darkband_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Field />
        <RainWall t={t} z={-7} />
        <Bow op={0.95} />
        {/* secondary bow: same centre, larger radius, colours REVERSED
            (violet outside, red inside) — fades in, fainter */}
        {sec > 0 && (
          <group position={[0, FLOOR, -8]}>
            {[...SPECTRUM].reverse().map((col, i) => {
              const r = 9.0 + i * 0.24;
              return (
                <mesh key={i}>
                  <torusGeometry args={[r, 0.11, 8, 96, Math.PI]} />
                  <meshBasicMaterial color={col} transparent opacity={0.5 * sec} />
                </mesh>
              );
            })}
          </group>
        )}
        {/* Alexander's dark band: a dark arc between the two bows,
            darkening as alexander_w -> darkband_w */}
        {band > 0 && (
          <mesh position={[0, FLOOR, -7.9]}>
            <torusGeometry args={[8.55, 0.32, 8, 96, Math.PI]} />
            <meshBasicMaterial color="#1A2836" transparent opacity={0.55 * band} />
          </mesh>
        )}
        <Observer t={t} x={-4.5} />
        <HeadShadow />
        <Cloud p={[-6, 4.6, -10]} s={1.2} t={t} seed={5} />
        <Cloud p={[5, 4.8, -10]} s={1.0} t={t} seed={9} />
      </>
    );
  }
  if (sc === 6) {
    // SC-06 bab5: horizon cuts the circle; airplane shot shows the FULL
    // circle; moonbow at night; two observers, two bows.
    if (t >= a.moonbow_w && t < a.ownbow_w) {
      // Night moonbow: pale grey arc, moon disc, stars.
      return (
        <>
          <SkyDome top={C.night} horizon={C.nightSky} />
          <fog attach="fog" args={[C.night, 20, 70]} />
          <Stars count={200} seed={111} minY={-1} />
          <Field color={C.fieldDark} />
          <RainWall t={t} z={-7} count={40} op={0.25} />
          <Bow op={0.5} mono="#C8C8C8" />
          <Observer t={t} x={-4.5} />
        </>
      );
    }
    if (t >= a.ownbow_w) {
      // Two observers side by side, each with their own bow.
      return (
        <>
          <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
          <fog attach="fog" args={[C.skyStorm, 22, 70]} />
          <Field />
          <RainWall t={t} z={-7} />
          <Bow op={0.95} cx={-2.2} r0={6.2} />
          <Bow op={0.85} cx={2.2} r0={6.2} />
          <Observer t={t} x={-5.5} />
          <Observer t={t} x={-1.5} shirt={C.personShirt2} />
          <HeadShadow x={-1.4} />
          <HeadShadow x={2.6} />
        </>
      );
    }
    if (t >= a.airplane_w) {
      // Airplane shot: the camera rises above the rain; the FULL circle
      // is visible below the plane (no ground to cut it).
      return (
        <>
          <SkyDome top={C.skyStormLight} horizon={C.skyStorm} />
          <fog attach="fog" args={[C.skyStorm, 22, 70]} />
          <Cloud p={[-5, -1.5, -6]} s={2.2} t={t} seed={21} />
          <Cloud p={[4, -2.0, -7]} s={1.8} t={t} seed={31} />
          <Cloud p={[0, -2.5, -9]} s={2.5} t={t} seed={41} />
          <Bow full op={0.95} cy={-1.5} z={-9} r0={5.2} />
          <RainWall t={t} z={-10} count={40} op={0.3} />
          <Airplane t={t} a={a} />
        </>
      );
    }
    // Horizon cuts the circle (arc); sun sets lower.
    const cut = interpolate(t, [a.horizon_w, a.sunset_w], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        <SkyDome top={lerpHex(C.skyStorm, C.skyDusk, cut * 0.5)} horizon={lerpHex(C.skyStormLight, C.sunOrange, cut * 0.5)} />
        <fog attach="fog" args={[C.skyStorm, 22, 70]} />
        <Field />
        <RainWall t={t} z={-7} />
        <Bow op={0.95} />
        <Observer t={t} x={-4.5} />
        <HeadShadow />
        <Cloud p={[-6, 4.6, -10]} s={1.2} t={t} seed={5} />
      </>
    );
  }
  // SC-07 penutup: back to the opening image — full circle, ground cuts
  // it to an arc; the observer watches.
  return (
    <>
      <SkyDome top={C.skyStorm} horizon={C.skyStormLight} />
      <fog attach="fog" args={[C.skyStorm, 22, 70]} />
      <Bow full op={0.95} />
      <RisingGround t={t} a={{ ...a, circle_w: a.penutup_w, why42_w: a.exact42_w }} />
      <RainWall t={t} z={-9} count={40} op={0.35} />
      <Observer t={t} x={-4.5} />
      <HeadShadow />
      <Cloud p={[-6, 4.6, -10]} s={1.2} t={t} seed={5} />
      <Cloud p={[5, 4.8, -10]} s={1.0} t={t} seed={9} />
    </>
  );
};

const Rig: React.FC<{ t: number; a: Record<string, number> }> = ({ t, a }) => {
  const camera = useThree((s) => s.camera);
  // Declarative dolly + orbit + rise. Keys at chapter anchors; the
  // airplane shot rises (y 0.3 -> 2.2, dist 13 -> 15) and the drop scenes
  // move in close (dist 13 -> 9.5). No zoom float, no roll.
  const keys = [0, a.bab1_w, a.bab2_w, a.bab3_w, a.bab4_w, a.bab5_w, a.airplane_w, a.moonbow_w, a.ownbow_w, a.penutup_w, a.end_last];
  const angle = interpolate(t, keys, [0, 0.25, 0, -0.2, 0.15, 0.25, 0.1, -0.15, 0.2, 0.1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dist = interpolate(t, keys, [13, 12.5, 9.5, 9.5, 12.5, 13, 15, 13, 12.5, 13, 13], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(t, keys, [0.3, 0.4, 0.5, 0.5, 0.3, 0.4, 2.2, 0.3, 0.4, 0.3, 0.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lookY = interpolate(t, keys, [0.4, 0.4, 0.2, 0.2, 0.4, 0.4, -0.8, 0.4, 0.4, 0.4, 0.4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, lookY, 0);
  return null;
};

const CameraRig: React.FC<{ t: number; a: Record<string, number>; children: React.ReactNode }> = ({ t, a, children }) => (
  <ThreeCanvas width={1920} height={1080} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 80, position: [0, 0.3, 13] }}>
    <ambientLight intensity={0.55} />
    <directionalLight position={[6, 3, 5]} intensity={1.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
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
  // Timeline strip 1307 -> 1637 -> Newton (bab3): chips light up in order.
  const tlOp = win(t, a.year1307_w, a.same_w);
  const chip = (on: boolean): React.CSSProperties => ({
    background: on ? C.amber : "rgba(16,32,46,0.72)", color: on ? C.ink : C.pillWhite,
    fontSize: 30, fontWeight: 800, fontFamily: FONT_S, padding: "10px 22px", borderRadius: 36, whiteSpace: "nowrap",
  });
  return (
    <>
      {/* timeline strip, top centre, SC-04 */}
      <div style={{ position: "absolute", top: 70, left: 960, transform: "translate(-50%, 0)", opacity: tlOp, display: "flex", gap: 16, fontFamily: FONT_S }}>
        <div style={chip(t >= a.year1307_w)}>1307 • THEODORIC</div>
        <div style={chip(t >= a.descartes_w)}>1637 • DESCARTES</div>
        <div style={chip(t >= a.red42_w)}>NEWTON • PRISMA</div>
      </div>
      {/* hook: the title window starts 0.15s BEFORE t=0 so the fade-in is
          already complete at frame n=0 (frame 0 must show the headline). */}
      {L(-0.15, a.circle_w, "BUKAN BUSUR", (op) => titleStyle(op))}
      {L(a.circle_w, a.why42_w, "LINGKARAN PENUH", (op) => titleStyle(op, 470, 104))}
      {L(a.why42_w, a.bab1_w, "KENAPA SELALU 42°?", (op) => labelStyle(op, 44))}
      {/* BAB 1: three conditions */}
      {L(a.bab1_w, a.cond1_w, "MATAHARI DI BELAKANG, HUJAN DI DEPAN", (op) => labelStyle(op, 34))}
      {L(a.cond1_w, a.cond2_w, "1. MATAHARI DI BELAKANG LO", (op) => labelStyle(op, 40))}
      {L(a.cond2_w, a.cond3_w, "2. HUJAN DI DEPAN LO", (op) => labelStyle(op, 40))}
      {L(a.cond3_w, a.noon_w, "3. MATAHARI ≤ 42°", (op) => labelStyle(op, 44))}
      {L(a.noon_w, a.magrib_w, "MATAHARI TINGGI = TAK ADA PELANGI", (op) => labelStyle(op, 34))}
      {L(a.magrib_w, a.back_w, "MENJELANG MAGRIB", (op) => labelStyle(op, 44))}
      {L(a.back_w, a.measure_w, "PUNGGUNG KE MATAHARI", (op) => labelStyle(op, 40))}
      {L(a.measure_w, a.fist_w, "UKUR TANPA ALAT", (op) => labelStyle(op, 44))}
      {L(a.fist_w, a.fist4_w, "KEPALKAN TANGAN LO", (op) => labelStyle(op, 40))}
      {L(a.fist4_w, a.bab2_w, "EMPAT KEPALAN = 42°", (op) => bigStyle(op))}
      {/* BAB 2: one drop */}
      {L(a.bab2_w, a.drop_w, "SATU TETES HUJAN", (op) => labelStyle(op, 44, C.ink, C.pillWhite, 170))}
      {L(a.drop_w, a.mm_w, "HAMPIR BULAT SEMPURNA", (op) => labelStyle(op, 40, C.ink, C.pillWhite, 170))}
      {L(a.mm_w, a.slow_w, "LEBIH KECIL DARI 1 mm", (op) => labelStyle(op, 40, C.ink, C.pillWhite, 170))}
      {L(a.slow_w, a.speed300_w, "DI DALAM TETES: 3/4 KECEPATAN", (op) => labelStyle(op, 36, C.ink, C.pillWhite, 170))}
      {L(a.speed300_w, a.wall_w, "300.000 km/dtk", (op) => bigStyle(op, 280))}
      {L(a.wall_w, a.refract_w, "PANTUL SEKALI DI DINDING", (op) => labelStyle(op, 36, C.ink, C.pillWhite, 170))}
      {L(a.refract_w, a.colors_w, "BELOK, PANTUL, BELOK", (op) => labelStyle(op, 44, C.ink, C.pillWhite, 170))}
      {L(a.colors_w, a.newton_w, "DISPERSI: WARNA TERPISAH", (op) => labelStyle(op, 36, C.ink, C.pillWhite, 170))}
      {L(a.newton_w, a.prism_w, "NEWTON + PRISMA", (op) => labelStyle(op, 44, C.ink, C.pillWhite, 170))}
      {L(a.prism_w, a.bab3_w, "TETES = PRISMA ALAM", (op) => labelStyle(op, 40, C.ink, C.pillWhite, 170))}
      {/* BAB 3: why 42 degrees */}
      {L(a.bab3_w, a.cool_w, "KENAPA 42 DERAJAT?", (op) => labelStyle(op, 44, C.ink, C.pillWhite, 170))}
      {L(a.cool_w, a.spread_w, "SINAR TAK MENYEBAR SEMBARANG", (op) => labelStyle(op, 34, C.ink, C.pillWhite, 170))}
      {L(a.spread_w, a.angle42_w, "SINAR MENUMPUK DI SATU SUDUT", (op) => labelStyle(op, 34, C.ink, C.pillWhite, 170))}
      {L(a.angle42_w, a.pileup_w, "42°", (op) => bigStyle(op, 150))}
      {L(a.pileup_w, a.curious_w, "AMBANG BALIK", (op) => labelStyle(op, 44, C.ink, C.pillWhite, 170))}
      {L(a.curious_w, a.year1307_w, "PENASARAN SEJAK RIBUAN TAHUN", (op) => labelStyle(op, 34, C.ink, C.pillWhite, 170))}
      {L(a.year1307_w, a.descartes_w, "1307 • THEODORIC DARI FREIBERG", (op) => labelStyle(op, 34, C.ink, C.pillWhite, 170))}
      {L(a.descartes_w, a.year1637_w, "DESCARTES 1637", (op) => bigStyle(op, 150))}
      {L(a.year1637_w, a.red42_w, "DIHITUNG SATU PER SATU", (op) => labelStyle(op, 40, C.ink, C.pillWhite, 170))}
      {L(a.red42_w, a.precise42_w, "MERAH 42° • UNGU 40°", (op) => bigStyle(op, 150, C.pillWhite, 72))}
      {L(a.precise42_w, a.same_w, "MERAH 42°22′ • UNGU 40°39′", (op) => bigStyle(op, 150, C.pillWhite, 64))}
      {L(a.same_w, a.bab4_w, "SUDUTNYA TAK PERNAH BERUBAH", (op) => labelStyle(op, 36))}
      {/* BAB 4: secondary bow */}
      {L(a.bab4_w, a.secondary_w, "PELANGI SEKUNDER", (op) => labelStyle(op, 44))}
      {L(a.secondary_w, a.double_w, "BUSUR KEDUA DI LUAR", (op) => labelStyle(op, 40))}
      {L(a.double_w, a.angle51_w, "DUA PANTULAN = WARNA TERBALIK", (op) => labelStyle(op, 34))}
      {L(a.angle51_w, a.dim_w, "51°", (op) => bigStyle(op))}
      {L(a.dim_w, a.bright_w, "LEBIH REDUP", (op) => labelStyle(op, 44))}
      {L(a.bright_w, a.alexander_w, "CUMA PAS UTAMANYA BENDERANG", (op) => labelStyle(op, 34))}
      {L(a.alexander_w, a.darkband_w, "SABUK GELAP ALEXANDER", (op) => labelStyle(op, 36))}
      {L(a.darkband_w, a.look_w, "LANGIT DI TENGAH LEBIH GELAP", (op) => labelStyle(op, 34))}
      {L(a.look_w, a.bab5_w, "CERMATI DAERAH TENGAHNYA", (op) => labelStyle(op, 36))}
      {/* BAB 5: why an arc, not a full circle */}
      {L(a.bab5_w, a.circlefull_w, "KENAPA BUSUR, BUKAN LINGKARAN?", (op) => labelStyle(op, 34))}
      {L(a.circlefull_w, a.horizon_w, "LINGKARAN PENUH", (op) => titleStyle(op, 470, 104))}
      {L(a.horizon_w, a.sunset_w, "TANAH MEMOTONG LINGKARAN", (op) => labelStyle(op, 36))}
      {L(a.sunset_w, a.airplane_w, "MAKIN RENDAH MATAHARI, MAKIN TINGGI BUSUR", (op) => labelStyle(op, 32))}
      {L(a.airplane_w, a.moonbow_w, "DARI PESAWAT: LINGKARAN PENUH", (op) => labelStyle(op, 34))}
      {L(a.moonbow_w, a.mooncond_w, "PELANGI BULAN", (op) => labelStyle(op, 44))}
      {L(a.mooncond_w, a.ownbow_w, "SINARNYA JAUH LEBIH REDUP", (op) => labelStyle(op, 36))}
      {L(a.ownbow_w, a.eachown_w, "PELANGI LO CUMA MILIK LO", (op) => labelStyle(op, 36, C.ink, C.pillWhite, 170))}
      {L(a.eachown_w, a.penutup_w, "TIAP ORANG PUNYA PELANGINYA SENDIRI", (op) => labelStyle(op, 32, C.ink, C.pillWhite, 170))}
      {/* PENUTUP */}
      {L(a.penutup_w, a.exact42_w, "PELANGI ITU ARAH", (op) => labelStyle(op, 44))}
      {L(a.exact42_w, a.turn_w, "42°, TIDAK KURANG, TIDAK LEBIH", (op) => bigStyle(op, 560, C.amber, 64))}
      {L(a.turn_w, a.cta_w, "PUTAR BADAN, CARI MATAHARI", (op) => labelStyle(op, 36))}
      {L(a.cta_w, a.end_last, "BUSUR atau LINGKARAN?", (op) => labelStyle(op, 40))}
    </>
  );
};

export const LF05: React.FC<LF05Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  for (const k of REQUIRED) if (!(k in tl.anchors)) throw new Error(`timeline.json is missing anchor "${k}"`);
  const a = guard(tl.anchors);
  const sc = t < a.bab1_w ? 1 : t < a.bab2_w ? 2 : t < a.bab3_w ? 3 : t < a.bab4_w ? 4 : t < a.bab5_w ? 5 : t < a.penutup_w ? 6 : 7;
  const bg = sc === 6 && t >= a.moonbow_w && t < a.ownbow_w ? C.night : C.skyStorm;
  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT_S }}>
      <CameraRig t={t} a={a}>
        <Scene t={t} a={a} frame={frame} />
      </CameraRig>
      <Labels t={t} a={a} />
    </AbsoluteFill>
  );
};
