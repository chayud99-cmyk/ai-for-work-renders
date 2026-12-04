// Part 20 — FULL 3D: plastic comb rubbed through hair picks up paper bits
// (electrostatics / triboelectric effect + Coulomb's law).
// 1080x1920, 24fps, 20.00s (480 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (Rule 13 fidelity — reference photo: Wikimedia Commons
// "Plastic_comb, 2015-06-07.jpg", a standard black plastic pocket comb):
// - Comb at x=-0.9: spine (rounded-look box 1.6 long x 0.28 wide x 0.06
//   thick) + a row of 18 TAPERED teeth along one edge (4-sided tapered
//   prisms, 0.35 long, narrowing toward the tip). Matte black plastic
//   (metalness 0.0, roughness 0.55) + cool rim light so it never reads as a
//   black void. Teeth are individually spaced so they do NOT merge into a
//   solid bar at 360 px.
// - Hair bundle at x=+1.2: dark brown rounded mass (scaled sphere) + 36
//   thin strand tubes running LENGTHWISE over it, roughly parallel (a hank
//   of combed hair) — strands individually visible, ends tucked at the mound.
// - Paper bits: 12 small white rectangles (0.12 x 0.08) scattered on the
//   table under the comb's path; they leap to the teeth at 3.50-4.88,
//   dangle while the comb lifts, and fall back at the CTA (micro-loop).
// - NO hand model (P19 precedent: held objects float with a subtle glow).
//
// MATERIAL LESSONS from the P19 pilot (do not regress):
// - metalness <= 0.7 for metals; here the comb is PLASTIC (metalness 0.0,
//   roughness >= 0.5) with a rim light so black plastic stays readable.
// - Charge state via emissive pulse only, never a separate tint band.

import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { C, FPS, H, W, guard, type P20Props, type Timeline } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIn = (x: number) => x * x;
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

// Opacity window with 0.15 s fades (mirrors P18/P19 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

const TABLE_Y = -1.9;
const COMB_X = -0.9;
const HAIR_X = 1.2;
const N_TEETH = 18;
const SPINE_LEN = 1.6;
const TOOTH_LEN = 0.35;

// Deterministic pseudo-random in [0,1) from an integer seed.
const rnd = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---- Paper bits: home (table) + tooth-attach (comb-local) positions ----
// 12 bits, deterministic scatter under the comb's path (x -1.6..-0.2).
const BITS = Array.from({ length: 12 }, (_, i) => {
  const hx = -1.55 + rnd(i) * 1.3;
  const hz = -0.35 + rnd(i + 100) * 0.7;
  const hrot = rnd(i + 200) * Math.PI;
  // Attach along the teeth: spread across the spine, hanging just below
  // the tooth tips (local y -0.30..-0.48), slightly in front (z 0.05).
  const ax = -0.65 + (i / 11) * 1.3 + (rnd(i + 300) - 0.5) * 0.06;
  const ay = -0.3 - rnd(i + 400) * 0.16;
  return { hx, hz, hrot, ax, ay, leapAt: 3.5 + i * 0.08, fallAt: 17.72 + i * 0.05 };
});

// ---- Hair strands: 36 thin tubes running LENGTHWISE over the bundle ----
// A hank of combed hair: strands flow in ONE direction (along +x, the rub
// direction), roughly parallel, HUGGING the dome surface (+0.025 above it)
// so they stay visible from the camera instead of buried inside the dome.
// (loop 1 put the arcs below the dome top -- strands vanished, the bundle
// read as a plain brown egg. Loop 2 computes each strand's y from the
// ellipsoid surface: dome centre (HAIR_X, TABLE_Y+0.3, 0), semi-axes
// x 0.55, y 0.3025, z 0.341; ends tuck down to the table past the dome ends.)
const HAIR_STRANDS: TubeGeometry[] = Array.from({ length: 36 }, (_, i) => {
  const f = i / 35; // 0..1 across the bundle width (z)
  const z = -0.3 + f * 0.6;
  const wob = (rnd(i + 800) - 0.5) * 0.05; // slight lateral waviness
  const surfY = (dx: number): number => {
    const q = 1 - (dx / 0.55) ** 2 - (z / 0.341) ** 2;
    return TABLE_Y + 0.3 + 0.3025 * Math.sqrt(Math.max(0, q));
  };
  const pts = [
    new Vector3(HAIR_X - 0.58, TABLE_Y + 0.03, z),
    new Vector3(HAIR_X - 0.3, surfY(-0.3) + 0.025, z + wob * 0.5),
    new Vector3(HAIR_X, surfY(0) + 0.025, z + wob),
    new Vector3(HAIR_X + 0.3, surfY(0.3) + 0.025, z + wob * 0.5),
    new Vector3(HAIR_X + 0.58, TABLE_Y + 0.03, z),
  ];
  return new TubeGeometry(new CatmullRomCurve3(pts), 16, 0.014, 6, false);
});

// ---- Comb pose: keyframed state machine driven by the anchors ----
// hover (above paper) -> approach hair -> 3 rub strokes -> return ->
// lower to paper -> lift with bits -> hold (charge beat) -> CTA hover.
type CombPose = { x: number; y: number; rot: number };
const combPose = (A: Record<string, number>, t: number): CombPose => {
  const HOVER: CombPose = { x: COMB_X, y: -0.9, rot: 0 };
  const HAIR: CombPose = { x: HAIR_X, y: -1.02, rot: 0 };
  const LOW: CombPose = { x: COMB_X, y: -1.42, rot: 0 };
  const LIFT: CombPose = { x: COMB_X, y: -0.55, rot: 0 };
  const lerp = (a: CombPose, b: CombPose, p: number): CombPose => ({
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    rot: a.rot + (b.rot - a.rot) * p,
  });
  if (t < A.rub_w) {
    // Hook: gentle bob above the paper bits.
    return { ...HOVER, y: HOVER.y + 0.04 * Math.sin(t * 1.6) };
  }
  if (t < 2.1) return lerp(HOVER, HAIR, easeInOut((t - A.rub_w) / (2.1 - A.rub_w)));
  if (t < 3.2) {
    // 3 rub strokes: drag back and forth through the hair (2.10-3.20).
    const p = (t - 2.1) / 1.1;
    const stroke = Math.sin(p * Math.PI * 3); // 3 half-cycles = 3 strokes
    return { x: HAIR.x + stroke * 0.32, y: HAIR.y - 0.04 * Math.abs(stroke), rot: stroke * 0.1 };
  }
  if (t < A.bits_stick - 1.34) return lerp(HAIR, HOVER, easeInOut((t - 3.2) / (A.bits_stick - 1.34 - 3.2)));
  if (t < A.bits_stick) return lerp(HOVER, LOW, easeIn((t - (A.bits_stick - 1.34)) / 1.34));
  if (t < A.lift_w) return LOW;
  if (t < A.lift_end) return lerp(LOW, LIFT, easeOut((t - A.lift_w) / (A.lift_end - A.lift_w)));
  if (t < A.cta_w) {
    // Hold: tiny sway so no second is dead (bits wobble below), plus a
    // small anticipatory wiggle across the transition (trans_w-trans_end).
    const tw =
      t >= A.trans_w && t <= A.trans_end
        ? 0.06 * Math.sin(((t - A.trans_w) / (A.trans_end - A.trans_w)) * Math.PI)
        : 0;
    return { ...LIFT, y: LIFT.y + 0.03 * Math.sin(t * 1.4), rot: 0.02 * Math.sin(t * 0.9) + tw };
  }
  // CTA: comb settles back to the opening hover pose (micro-loop).
  return lerp(LIFT, HOVER, easeOut((t - A.cta_w) / (A.end_last - A.cta_w)));
};

// ---- Paper-bit world position: table -> leap to teeth -> dangle -> fall ----
const bitPos = (
  A: Record<string, number>,
  t: number,
  b: (typeof BITS)[number],
  i: number,
  pose: CombPose,
): { x: number; y: number; z: number; rot: number } => {
  const home = { x: b.hx, y: TABLE_Y + 0.02, z: b.hz, rot: b.hrot };
  // Stuck: ride the comb (local attach offset, rotated by comb rot).
  const cos = Math.cos(pose.rot);
  const sin = Math.sin(pose.rot);
  const stuck = {
    x: pose.x + b.ax * cos - b.ay * sin,
    y: pose.y + b.ax * sin + b.ay * cos,
    z: 0.06,
    rot: b.hrot * 0.3 + 0.25 * Math.sin(t * 3 + i * 1.3), // dangle wobble
  };
  if (t < b.leapAt) return home;
  if (t < A.bits_stick) {
    // Leap: arc up from the table to the tooth (staggered per bit).
    const p = clamp01((t - b.leapAt) / 0.5);
    const arc = Math.sin(p * Math.PI) * 0.55;
    return {
      x: home.x + (stuck.x - home.x) * easeOut(p),
      y: home.y + (stuck.y - home.y) * easeOut(p) + arc,
      z: home.z + (stuck.z - home.z) * p,
      rot: home.rot + (stuck.rot - home.rot) * p,
    };
  }
  if (t < b.fallAt) return stuck;
  // Fall: drop back to the table for the micro-loop.
  const p = clamp01((t - b.fallAt) / 0.6);
  return {
    x: stuck.x + (home.x - stuck.x) * easeIn(p),
    y: stuck.y + (home.y - stuck.y) * easeIn(p),
    z: stuck.z + (home.z - stuck.z) * p,
    rot: stuck.rot + (home.rot - stuck.rot) * p,
  };
};

// Charge shimmer on the comb: 0 outside the charge window, pulsing inside.
const chargeGlow = (A: Record<string, number>, t: number): number => {
  if (t < A.charge_w || t > A.dense_end) return 0;
  return 0.5 + 0.5 * Math.sin(t * 6);
};

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera);
  const angle = interpolate(t, [0, 8, 13, 17, 20], [-0.14, -0.08, -0.02, 0.0, 0.03]);
  const dist = interpolate(t, [0, 5, 8, 13, 17, 20], [12.6, 12.2, 11.8, 11.8, 11.9, 12.0]);
  const y = interpolate(t, [0, 20], [0.6, 0.1]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(0, -0.7, 0);
  return null;
};

const Scene: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const pose = combPose(A, t);
  const glow = chargeGlow(A, t);
  const arrowsOn = t >= A.number_end && t <= A.dense_end;

  return (
    <>
      <fog attach="fog" args={["#2A1E12", 14, 26]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.5} color="#FFE8C0" />

      {/* Tabletop */}
      <mesh position={[0, TABLE_Y - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color={C.table} roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Dark floor below the table edge (keeps the frame bottom from going void) */}
      <mesh position={[0, TABLE_Y - 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color={C.floor} roughness={0.95} metalness={0.0} />
      </mesh>

      {/* Hair bundle: rounded mass + 20 strand tubes (must read as hair) */}
      <mesh position={[HAIR_X, TABLE_Y + 0.3, 0]} scale={[1.0, 0.55, 0.62]} castShadow receiveShadow>
        <sphereGeometry args={[0.55, 32, 24]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} metalness={0.0} />
      </mesh>
      {HAIR_STRANDS.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow={false}>
          <meshStandardMaterial color={i % 3 === 0 ? C.hairDark : C.hairStrand} roughness={0.85} metalness={0.0} />
        </mesh>
      ))}

      {/* The comb: spine + 18 tapered teeth (Rule 13: a real pocket comb,
          NOT a rectangle with bumps). Matte black plastic, rim-lit. */}
      <group position={[pose.x, pose.y, 0]} rotation={[0, 0, pose.rot]}>
        {/* Spine: main bar + slightly raised grip ridge on top */}
        <mesh castShadow>
          <boxGeometry args={[SPINE_LEN, 0.28, 0.06]} />
          <meshStandardMaterial
            color={C.comb}
            roughness={0.55}
            metalness={0.0}
            emissive="#2244AA"
            emissiveIntensity={glow * 0.06}
          />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[SPINE_LEN * 0.92, 0.06, 0.08]} />
          <meshStandardMaterial color={C.combEdge} roughness={0.5} metalness={0.0} />
        </mesh>
        {/* Teeth: tapered 4-sided prisms, individually spaced (0.089 apart)
            so they stay separate at 360 px. Tips point down (-y). */}
        {Array.from({ length: N_TEETH }, (_, i) => {
          const x = -SPINE_LEN / 2 + 0.06 + (i / (N_TEETH - 1)) * (SPINE_LEN - 0.12);
          return (
            <mesh key={i} position={[x, -0.14 - TOOTH_LEN / 2, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.035, TOOTH_LEN, 4]} />
              <meshStandardMaterial
                color={C.comb}
                roughness={0.55}
                metalness={0.0}
                emissive="#2244AA"
                emissiveIntensity={glow * 0.06}
              />
            </mesh>
          );
        })}
      </group>

      {/* Hook glow halo around the comb: draws the eye to the paradox
          object in frame 1, visible only during the hook window. */}
      <mesh position={[pose.x, pose.y, 0]} rotation={[0, 0, pose.rot]} scale={[1.25, 0.85, 1]}>
        <torusGeometry args={[0.95, 0.03, 12, 48]} />
        <meshStandardMaterial
          color="#FFD76A"
          roughness={0.3}
          metalness={0}
          transparent
          opacity={0.85 * win(t, A.hook_start, A.hook_end)}
          emissive="#FFB020"
          emissiveIntensity={0.6 * win(t, A.hook_start, A.hook_end)}
        />
      </mesh>

      {/* Paper bits: leap / stick / dangle / fall (see bitPos) */}
      {BITS.map((b, i) => {
        const p = bitPos(A, t, b, i, pose);
        return (
          <mesh key={i} position={[p.x, p.y, p.z]} rotation={[0.15, 0, p.rot]} castShadow>
            <boxGeometry args={[0.12, 0.012, 0.08]} />
            <meshStandardMaterial color={C.paper} roughness={0.7} metalness={0.0} />
          </mesh>
        );
      })}

      {/* Coulomb beat: electric-pull arrow (amber, long, up) beats the
          gravity arrow (grey, short, down) on a dangling bit. */}
      {arrowsOn && (
        <group position={[0.15, -0.85, 0.35]}>
          {/* electric pull, up */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.4, 12]} />
            <meshStandardMaterial color={C.amber} roughness={0.4} metalness={0.1} emissive={C.amber} emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <coneGeometry args={[0.06, 0.14, 12]} />
            <meshStandardMaterial color={C.amber} roughness={0.4} metalness={0.1} emissive={C.amber} emissiveIntensity={0.5} />
          </mesh>
          {/* gravity, down (shorter) */}
          <mesh position={[0.3, -0.12, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.2, 12]} />
            <meshStandardMaterial color="#8A8F99" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0.3, -0.28, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.1, 12]} />
            <meshStandardMaterial color="#8A8F99" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      )}

      <CameraRig t={t} />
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
  const LAYERS: { t0: number; t1: number; id: string }[] = [
    { t0: A.hook_start, t1: A.lift_end, id: "labels-comb-paper" },
    { t0: A.lift_w, t1: A.lift_end, id: "pill-electron" },
    { t0: A.charge_w, t1: A.number_end, id: "pill-negative" },
    { t0: A.big_w, t1: A.number_end, id: "big-coulomb" },
    { t0: A.number_end, t1: A.trans_end, id: "pill-coulomb" },
    { t0: A.charge_w, t1: A.dense_end, id: "charge-symbols" },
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
  // Charge symbols sit near the lifted comb (-) and the hair bundle (+)
  // in the explanation window; the comb holds still then, so fixed
  // overlay positions track it.
  const sym: React.CSSProperties = {
    position: "absolute",
    fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
    fontWeight: 800,
    fontSize: 64,
    textShadow: "0 2px 10px rgba(0,0,0,0.8)",
    whiteSpace: "nowrap",
  };
  return (
    <>
      <div style={{ ...tag, left: 170, opacity: op("labels-comb-paper") }}>SISIR PLASTIK</div>
      <div style={{ ...tag, left: 540, opacity: op("labels-comb-paper") }}>POTONGAN KERTAS</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-electron") }}>
        ELEKTRON PINDAH KE SISIR
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-negative") }}>
        MUATAN NEGATIF −
      </div>
      <div
        style={{
          position: "absolute", left: "50%", top: 560, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 96, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-coulomb"),
        }}
      >
        8,99×10⁹
      </div>

      <div style={{ ...pill, top: 300, fontSize: 34, opacity: op("pill-coulomb") }}>
        TETAPAN COULOMB 8,99×10⁹ N·m²/C²
      </div>

      <div style={{ ...sym, left: 300, top: 700, color: C.chargeBlue, opacity: op("charge-symbols") }}>− − −</div>
      <div style={{ ...sym, left: 700, top: 700, color: C.chargePlus, opacity: op("charge-symbols") }}>+ + +</div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        NEMPEL atau JATUH?
      </div>
    </>
  );
};

export const P20: React.FC<P20Props> = ({ tl }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0.6, 12.6] }}
        style={{ backgroundColor: C.bg }}
      >
        <Scene tl={tl} />
      </ThreeCanvas>
      <Labels tl={tl} />
    </AbsoluteFill>
  );
};
