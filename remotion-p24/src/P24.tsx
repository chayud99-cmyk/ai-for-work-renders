// Part 24 — FULL 3D: a wall mirror flips front-to-back, never left-right.
// 1080x1920, 24fps, 22.50s (540 frames). All motion driven by useCurrentFrame
// + words.json anchors (timeline.json). Camera via declarative CameraRig
// (no useFrame), per @remotion/three. Config keeps swangle (see remotion.config.ts).
//
// GEOMETRY (physically honest, exaggerated scale so the eye can see it):
// - Rectangular wall mirror (4.4 x 3.2) in a dark-wood frame on a slate
//   plaster wall. The glass is semi-transparent; the REFLECTION is a real
//   mirrored duplicate of the demonstrators (group scale z = -1 across the
//   mirror plane), dimmed, clipped to the mirror rectangle by 4 THREE.Plane
//   clipping planes, seen through a real opening in the wall (the wall is
//   built from 4 boxes around the mirror rect). This is the honest
//   front-back flip: (x, y, z) -> (x, y, -z), OpenStax / WTAMU / Cambridge.
// - Demonstrator 1: a table-card placard with "KIRI" printed on its
//   front face only (canvas texture), tilted -0.45 rad about Y like a
//   card held at an angle to the mirror. The mirror shows the print
//   laterally reversed — the visible left-right flip everyone knows.
//   (Block letters were REJECTED in fix loop #2: a solid 3D letter is
//   symmetric front-to-back, so its image reads the SAME in the mirror;
//   only a one-sided print reverses.)
// - Demonstrator 2: an extruded orange arrow. It pops in pointing UP
//   (reflection still points UP: up-down NOT flipped), then rotates to
//   point INTO the mirror (reflection points OUT toward the viewer: the
//   front-back flip itself).
// - Ray diagram: a light ray from a glowing point hits the mirror at 30
//   degrees from the normal and reflects at 30 degrees (law of reflection);
//   a travelling dot rides the path; dashed extension behind the glass
//   marks the virtual image (OpenStax Fig 2.2 style). Dashed
//   equal-distance lines mark the arrow's real/virtual positions.
//
// RULE 13 FIDELITY: a real wall mirror IS a flat rectangle in a frame
// (reference-mirror.jpg: small rectangular mirror, plain frame, glass
// slightly darker than the room). The glass must read as glass
// (semi-transparent tint + specular sheen + the reflection copy visible
// through it), never as a grey panel. Verified in local stills (full-res +
// ~360 px, all camera angles) before the full render (see package §3).
//
// MATERIAL LESSONS from P19/P21/P23 (do not regress):
// - metalness <= 0.7, roughness ~0.3-0.4, bright base colour, ambient >= 0.5,
//   key >= 1.6 — metalness 1.0 with no env map renders BLACK.
// - Mirrored copies (scale z = -1) need DoubleSide materials: the flip
//   inverts the winding or the copy renders inside-out.
// - Clipping planes are WORLD-space: they clip the copy to the mirror
//   rectangle whatever the camera does. renderer.localClippingEnabled
//   must be on (ThreeCanvas gl prop).

import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { ExtrudeGeometry, Shape } from "three";
import { C, FPS, H, W, guard, type CamOverride, type P24Props, type Timeline } from "./timeline";
import { glowTexture, plasterTexture, setupEnv, woodTexture, wordTexture } from "./textures";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Opacity window with 0.15 s fades (mirrors P18/P19/P21 win()).
const win = (t: number, t0: number, t1: number): number => {
  if (t < t0 || t > t1) return 0;
  // A window starting at t=0 must be FULLY visible in frame 0 (Panel sends
  // frame n=0 literally) — no fade-in from nothing at the very first frame.
  if (t0 <= 0) return t > t1 - 0.15 ? (t1 - t) / 0.15 : 1;
  if (t < t0 + 0.15) return (t - t0) / 0.15;
  if (t > t1 - 0.15) return (t1 - t) / 0.15;
  return 1;
};

// ---- Layout (world units; floor top y=-2.2, table top y=0.72) ----
// Mirror rect: x in [-2.2, 2.2], y in [0.9, 4.1], glass at z=0.02.
const MIR = { x0: -2.2, x1: 2.2, y0: 0.9, y1: 4.1 };
const TABLE_Y = 0.72;
const WORD_X = -0.7; // placard centre ("KIRI" card, 2.9 wide)
const WORD_Y = TABLE_Y + 0.06 + 0.625 + 0.05; // card stands on the table, h 1.25
const WORD_Z = 1.0; // card plane in front of the mirror
const ARROW_POS: [number, number, number] = [1.55, 2.0, 1.2];
// Ray diagram: hit point H on the glass, 30 degrees from the normal.
const HIT: [number, number, number] = [-0.2, 2.75, 0];
const RAY_S: [number, number, number] = [-0.2, 3.55, 1.386]; // light source
const RAY_E: [number, number, number] = [-0.2, 1.95, 1.386]; // reflected end
const RAY_V: [number, number, number] = [-0.2, 3.55, -1.386]; // virtual source

// Clipping planes for the reflection copies (world space, keep the copy
// inside the mirror rectangle — verified at the widest orbit angle).
const useClipPlanes = () =>
  useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -MIR.x0),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), MIR.x1),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -MIR.y0),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), MIR.y1),
    ],
    [],
  );

// ---- Beam helpers ----
// Solid cylinder between two points (ray, normal guide).
const Beam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  r: number;
  color: string;
  opacity: number;
  emissive?: string;
  emissiveIntensity?: number;
}> = ({ from, to, r, color, opacity, emissive, emissiveIntensity }) => {
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid: a.clone().add(b).multiplyScalar(0.5), quat, len };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quat} castShadow={false}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={opacity}
        emissive={emissive ?? color}
        emissiveIntensity={emissiveIntensity ?? 0.6}
        roughness={0.4}
        metalness={0}
      />
    </mesh>
  );
};

// Dashed line between two points (virtual rays, distance markers): 7 short
// cylinder dashes. Robust in SwiftShader — no LineDashedMaterial needed.
const DashedBeam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  r: number;
  color: string;
  opacity: number;
}> = ({ from, to, r, color, opacity }) => {
  const dashes = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const N = 7;
    const out: { f: [number, number, number]; t: [number, number, number] }[] = [];
    for (let i = 0; i < N; i++) {
      const p0 = a.clone().lerp(b, i / N + 0.12 / N);
      const p1 = a.clone().lerp(b, (i + 1) / N - 0.12 / N);
      out.push({ f: [p0.x, p0.y, p0.z], t: [p1.x, p1.y, p1.z] });
    }
    return out;
  }, [from, to]);
  return (
    <>
      {dashes.map((d, i) => (
        <Beam key={i} from={d.f} to={d.t} r={r} color={color} opacity={opacity} />
      ))}
    </>
  );
};

// ---- Word placard (canvas texture on a plane — NOT block letters) ----
// Fix loop #2 (f000): solid 3D block letters are symmetric front-to-back,
// so their mirror image reads the SAME ("KIRI" in the mirror too) — the
// hook's visible flip never happens. A mirror reverses a ONE-SIDED
// printed word: the image shows the pattern from its back side. So the
// word is a canvas texture on the placard's front face only (single-sided
// pattern). The placard is TILTED -0.45 rad about Y (like a card held at
// an angle to the mirror): the real card slants one way, its image slants
// the other, and the copy's text reads laterally reversed — the classic
// demo. The copy material MUST be DoubleSide (the copy plane faces -Z;
// a FrontSide copy would be backface-culled from the camera).
// Placard 2.4 x 1.25: opaque cream backing board + the "KIRI" print on
// its MIRROR-facing (-Z) face (plane rotated PI about Y, at local
// z=-0.041). The camera sees a blank cream board; the mirror shows the
// print laterally reversed (loop #3 fix — a +Z-facing print reads the
// SAME in the mirror, proven by the f000 stills). The z-mirror puts the
// copy's print on the copy's camera-facing side automatically, so no
// flipFace is needed. Two feet. TILT +0.45: the card's LEFT edge leans
// toward the camera, so parallax pulls the reversed print out from
// behind the card (tilt -0.45 hid the copy, f000 loop #2).
const PLACARD_TILT = 0.45;

const Placard: React.FC<{
  yaw: number;
  faceMat: React.ReactNode;
  boardMat: React.ReactNode;
}> = ({ yaw, faceMat, boardMat }) => (
  <group position={[WORD_X, WORD_Y, WORD_Z]} rotation={[0, PLACARD_TILT + yaw, 0]}>
    {/* backing board: thin box, gives the card a real edge */}
    <mesh castShadow receiveShadow>
      <boxGeometry args={[2.4, 1.25, 0.07]} />
      {boardMat}
    </mesh>
    {/* printed face: canvas texture on the MIRROR-facing (-Z) face,
        0.04 behind the board's back face; rotated PI about Y so the
        print reads correctly from -Z (and reversed in the mirror) */}
    <mesh position={[0, 0, -0.041]} rotation={[0, Math.PI, 0]} castShadow={false}>
      <planeGeometry args={[2.4, 1.25]} />
      {faceMat}
    </mesh>
    {/* two feet so the card stands on the table */}
    <mesh position={[-0.9, -0.675, 0]} castShadow={false}>
      <boxGeometry args={[0.3, 0.1, 0.34]} />
      {boardMat}
    </mesh>
    <mesh position={[0.9, -0.675, 0]} castShadow={false}>
      <boxGeometry args={[0.3, 0.1, 0.34]} />
      {boardMat}
    </mesh>
  </group>
);

// ---- Arrow (extruded shape, points +X in local space) ----
const useArrowGeo = () =>
  useMemo(() => {
    const s = new Shape();
    s.moveTo(-1.1, -0.18);
    s.lineTo(0.55, -0.18);
    s.lineTo(0.55, -0.45);
    s.lineTo(1.1, 0);
    s.lineTo(0.55, 0.45);
    s.lineTo(0.55, 0.18);
    s.lineTo(-1.1, 0.18);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    g.translate(0, 0, -0.09);
    return g;
  }, []);

// Arrow orientation (rotation order YXZ): roll=PI/2 points UP, yaw=PI/2
// points INTO the mirror (-Z). Interpolated between the beats.
const arrowPose = (A: Record<string, number>, t: number) => {
  // scale: pop in at payoff_w, out at brain_w.
  const sIn = sstep((t - A.payoff_w) / 0.4);
  const sOut = 1 - sstep((t - A.brain_w) / 0.5);
  const scale = sIn * sOut;
  // yaw/roll: UP through the payoff, rotating to INTO the mirror across
  // the front beat (front_w..front_end).
  const k = sstep((t - A.front_w) / (A.front_end - A.front_w));
  const yaw = (Math.PI / 2) * k;
  const roll = (Math.PI / 2) * (1 - k);
  return { scale, yaw, roll };
};

const ArrowMesh: React.FC<{ yaw: number; roll: number; scale: number; mat: React.ReactNode; geo: ExtrudeGeometry }> = ({ yaw, roll, scale, mat, geo }) => (
  <group position={ARROW_POS} rotation={[0, yaw, roll, "YXZ"]} scale={scale}>
    <mesh geometry={geo} castShadow>
      {mat}
    </mesh>
  </group>
);

// Camera rig: declarative dolly + orbit, derived from the Remotion frame.
// Key times ARE the narration anchors (every anchor is load-bearing):
// hold the wide shot through the hook (word + reversed reflection), pan
// to the arrow for the payoff, push in for the front-back turn, close on
// the ray hit point for the number, pull back for the distance + brain
// beats, and land EXACTLY on the opening pose at 22.5 s (micro-loop:
// frame 0 == last frame).
// `cam` is a verification-only override (side/broadside stills for the
// pre-render gate): when absent the video orbit below is used unchanged.
const CameraRig: React.FC<{ t: number; A: Record<string, number>; cam?: CamOverride }> = ({ t, A, cam }) => {
  const camera = useThree((s) => s.camera);
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.front_w, A.front_end, A.ray_w, A.ray_end, A.number_w, A.number_end, A.dist_w, A.dist_end, A.brain_w, A.brain_end, A.trans_w, A.trans_end, A.cta_w, 22.5];
  const angle = cam
    ? cam.angle
    : interpolate(t, K, [-0.5, -0.44, -0.4, -0.3, 0.0, 0.18, 0.35, 0.35, 0.35, 0.35, -0.05, -0.05, -0.12, -0.25, -0.3, -0.38, -0.42, -0.5]);
  const dist = cam
    ? (cam.dist ?? 15)
    : interpolate(t, K, [15, 14.8, 14.5, 14, 13.5, 13, 13.5, 13.5, 13.5, 13.5, 13.5, 14, 14.5, 14.5, 15, 15, 15, 15]);
  const y = cam
    ? (cam.y ?? 1.9)
    : interpolate(t, K, [1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 2.1, 2.1, 2.1, 2.1, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9]);
  const lookY = cam
    ? (cam.lookY ?? 1.9)
    : interpolate(t, K, [1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 2.5, 2.5, 2.5, 2.5, 2.0, 2.0, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9]);
  const lookX = cam
    ? (cam.lookX ?? 0)
    : interpolate(t, K, [-0.35, -0.35, 0.0, 0.2, 0.1, 0.0, -0.2, -0.2, -0.2, -0.2, 0.1, 0.1, -0.35, -0.35, -0.35, -0.35, -0.35, -0.35]);
  camera.position.set(Math.sin(angle) * dist, y, Math.cos(angle) * dist);
  camera.lookAt(lookX, lookY, 0);
  return null;
};

const Scene: React.FC<{ tl: Timeline; cam?: CamOverride }> = ({ tl, cam }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const A = guard(tl.anchors);
  const pose = arrowPose(A, t);

  const wood = woodTexture();
  const plaster = plasterTexture();
  const glow = glowTexture();
  const arrowGeo = useArrowGeo();
  const clipPlanes = useClipPlanes();

  // Word yaw wobble during the brain beat ("membayangkan berbalik badan"):
  // a gentle turn that suggests the mental rotation, never a full spin.
  const wordYaw =
    t < A.brain_w || t > A.brain_end
      ? 0
      : 0.22 * Math.sin((2 * Math.PI * (t - A.brain_w)) / (A.brain_end - A.brain_w));

  // Ray visibility: fade in at ray_w, hold through the number beat, out
  // at dist_w. The travelling dot loops source -> hit -> end every 1.6 s.
  const rayOp = win(t, A.ray_w, A.number_end);
  const dotPhase = ((t - A.ray_w) % 1.6) / 1.6;
  const dotPos: [number, number, number] =
    dotPhase < 0.5
      ? [
          RAY_S[0] + (HIT[0] - RAY_S[0]) * (dotPhase * 2),
          RAY_S[1] + (HIT[1] - RAY_S[1]) * (dotPhase * 2),
          RAY_S[2] + (HIT[2] - RAY_S[2]) * (dotPhase * 2),
        ]
      : [
          HIT[0] + (RAY_E[0] - HIT[0]) * ((dotPhase - 0.5) * 2),
          HIT[1] + (RAY_E[1] - HIT[1]) * ((dotPhase - 0.5) * 2),
          HIT[2] + (RAY_E[2] - HIT[2]) * ((dotPhase - 0.5) * 2),
        ];

  // Distance lines: fade in at dist_w, out at dist_end.
  const distOp = win(t, A.dist_w, A.dist_end);

  // Camera azimuth (same table as CameraRig) — the glow sprites yaw with
  // it so they stay face-on through the video's small orbit.
  const K = [0, A.hook_end, A.payoff_w, A.payoff_end, A.front_w, A.front_end, A.ray_w, A.ray_end, A.number_w, A.number_end, A.dist_w, A.dist_end, A.brain_w, A.brain_end, A.trans_w, A.trans_end, A.cta_w, 22.5];
  const camAngle = interpolate(t, K, [-0.5, -0.44, -0.4, -0.3, 0.0, 0.18, 0.35, 0.35, 0.35, 0.35, -0.05, -0.05, -0.12, -0.25, -0.3, -0.38, -0.42, -0.5]);

  // Shared materials (as JSX children so the copy can use DoubleSide).
  const wordTex = wordTexture();
  const placardFaceMat = (
    <meshStandardMaterial map={wordTex} transparent roughness={0.4} metalness={0} envMapIntensity={0.5} />
  );
  const placardFaceMatCopy = (
    <meshBasicMaterial
      map={wordTex}
      transparent
      side={THREE.DoubleSide}
      clippingPlanes={clipPlanes}
    />
  );
  const placardBoardMat = (
    <meshStandardMaterial color="#E8E0CE" roughness={0.6} metalness={0} envMapIntensity={0.4} />
  );
  const placardBoardMatCopy = (
    <meshStandardMaterial
      color="#B8B2A4"
      roughness={0.65}
      metalness={0}
      envMapIntensity={0.3}
      side={THREE.DoubleSide}
      clippingPlanes={clipPlanes}
    />
  );
  const arrowMat = (
    <meshStandardMaterial
      color={C.arrowOrange}
      roughness={0.35}
      metalness={0.1}
      emissive={C.arrowOrangeDeep}
      emissiveIntensity={0.25}
      envMapIntensity={0.6}
    />
  );
  const arrowMatCopy = (
    <meshStandardMaterial
      color={C.arrowOrangeDeep}
      roughness={0.4}
      metalness={0.1}
      emissive={C.arrowOrangeDeep}
      emissiveIntensity={0.1}
      envMapIntensity={0.3}
      transparent
      opacity={0.75}
      side={THREE.DoubleSide}
      clippingPlanes={clipPlanes}
    />
  );

  return (
    <>
      <fog attach="fog" args={["#2B3547", 14, 26]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={2.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#7FB2FF" />
      <directionalLight position={[-2, 1, 6]} intensity={0.4} color="#FFE8C0" />
      {/* soft warm point in front of the mirror: glass sheen + face light */}
      <pointLight position={[0, 3, 6]} intensity={3} color="#FFE8C0" distance={12} decay={2} />

      {/* Room context (Bos rule 5 Dec 10:38 — educational content must
          NEVER sit on a plain black/dark void). Slate plaster wall built
          from 4 boxes around the mirror opening + wood floor + skirting. */}
      {/* wall left */}
      <mesh position={[(MIR.x0 - 15) / 2, 2.15, -0.15]}>
        <boxGeometry args={[15 + MIR.x0, 8.7, 0.2]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* wall right */}
      <mesh position={[(MIR.x1 + 15) / 2, 2.15, -0.15]}>
        <boxGeometry args={[15 - MIR.x1, 8.7, 0.2]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* wall top */}
      <mesh position={[0, (MIR.y1 + 6.5) / 2, -0.15]}>
        <boxGeometry args={[MIR.x1 - MIR.x0, 6.5 - MIR.y1, 0.2]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* wall bottom */}
      <mesh position={[0, (-2.2 + MIR.y0) / 2, -0.15]}>
        <boxGeometry args={[MIR.x1 - MIR.x0, MIR.y0 + 2.2, 0.2]} />
        <meshStandardMaterial map={plaster} roughness={0.95} metalness={0} />
      </mesh>
      {/* skirting board where wall meets floor */}
      <mesh position={[0, -2.06, 0.01]}>
        <boxGeometry args={[30, 0.28, 0.12]} />
        <meshStandardMaterial color={C.tableWoodDark} roughness={0.7} metalness={0} />
      </mesh>
      {/* wood floor */}
      <mesh position={[0, -2.45, 6]} receiveShadow>
        <boxGeometry args={[30, 0.5, 12]} />
        <meshStandardMaterial attach="material-0" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial attach="material-1" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial
          attach="material-2"
          map={wood}
          roughness={0.75}
          bumpMap={wood}
          bumpScale={0.02}
          metalness={0}
          envMapIntensity={0.4}
        />
        <meshStandardMaterial attach="material-3" color="#54371F" roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-4" color="#54371F" roughness={0.8} metalness={0} />
        <meshStandardMaterial attach="material-5" color="#54371F" roughness={0.8} metalness={0} />
      </mesh>

      {/* Console table: the letters stand on it, in front of the mirror. */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, TABLE_Y - 0.06, 0.95]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.12, 1.6]} />
          <meshStandardMaterial map={wood} roughness={0.7} metalness={0} envMapIntensity={0.5} />
        </mesh>
        {[
          [-1.95, 0.35], [1.95, 0.35], [-1.95, 1.55], [1.95, 1.55],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, (TABLE_Y - 0.12 - 2.2) / 2, z]} castShadow={false}>
            <boxGeometry args={[0.14, TABLE_Y - 0.12 + 2.2, 0.14]} />
            <meshStandardMaterial color={C.tableWoodDark} roughness={0.75} metalness={0} />
          </mesh>
        ))}
      </group>
      <ContactShadows
        position={[0, TABLE_Y + 0.005, 1.0]}
        opacity={0.6}
        scale={7}
        blur={2}
        far={2.5}
        resolution={1024}
        color="#000000"
      />

      {/* Mirror frame: dark wood, 4 bars around the glass rect. */}
      <mesh position={[0, MIR.y1 + 0.09, 0]}>
        <boxGeometry args={[MIR.x1 - MIR.x0 + 0.36, 0.18, 0.3]} />
        <meshStandardMaterial color={C.frameWood} roughness={0.5} metalness={0} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0, MIR.y0 - 0.09, 0]}>
        <boxGeometry args={[MIR.x1 - MIR.x0 + 0.36, 0.18, 0.3]} />
        <meshStandardMaterial color={C.frameWood} roughness={0.5} metalness={0} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[MIR.x0 - 0.09, (MIR.y0 + MIR.y1) / 2, 0]}>
        <boxGeometry args={[0.18, MIR.y1 - MIR.y0 + 0.36, 0.3]} />
        <meshStandardMaterial color={C.frameWood} roughness={0.5} metalness={0} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[MIR.x1 + 0.09, (MIR.y0 + MIR.y1) / 2, 0]}>
        <boxGeometry args={[0.18, MIR.y1 - MIR.y0 + 0.36, 0.3]} />
        <meshStandardMaterial color={C.frameWood} roughness={0.5} metalness={0} envMapIntensity={0.5} />
      </mesh>
      {/* Mirror glass: semi-transparent + specular sheen. The reflection
          copy behind it shows through; the glass must NEVER read as an
          opaque grey panel (Rule 13). */}
      <mesh position={[0, (MIR.y0 + MIR.y1) / 2, 0.02]} renderOrder={2}>
        <planeGeometry args={[MIR.x1 - MIR.x0, MIR.y1 - MIR.y0]} />
        <meshPhysicalMaterial
          color={C.glassTint}
          transparent
          opacity={0.16}
          roughness={0.05}
          metalness={0.85}
          envMapIntensity={1.6}
          depthWrite={false}
        />
      </mesh>
      {/* faint diagonal sheen streak on the glass */}
      <mesh position={[-0.9, (MIR.y0 + MIR.y1) / 2, 0.04]} rotation={[0, 0, 0.5]} renderOrder={3}>
        <planeGeometry args={[0.45, MIR.y1 - MIR.y0]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.04} depthWrite={false} />
      </mesh>

      {/* REAL demonstrators (in front of the glass). */}
      <Placard yaw={wordYaw} faceMat={placardFaceMat} boardMat={placardBoardMat} />
      <ArrowMesh yaw={pose.yaw} roll={pose.roll} scale={pose.scale} mat={arrowMat} geo={arrowGeo} />

      {/* REFLECTION copies (behind the glass, z-mirrored, clipped to the
          mirror rect, dimmer). The group scale z=-1 maps the real poses
          to their virtual images: (x, y, z) -> (x, y, -z). */}
      <group scale={[1, 1, -1]}>
        <Placard yaw={wordYaw} faceMat={placardFaceMatCopy} boardMat={placardBoardMatCopy} />
        <ArrowMesh yaw={pose.yaw} roll={pose.roll} scale={pose.scale} mat={arrowMatCopy} geo={arrowGeo} />
      </group>

      {/* Ray diagram (ray_w..number_end): incident + reflected beams,
          normal guide, 30-degree arcs, travelling dot, dashed virtual
          extension behind the glass to the virtual source. */}
      {rayOp > 0.01 && (
        <>
          <Beam from={RAY_S} to={HIT} r={0.025} color={C.rayYellow} opacity={0.95 * rayOp} emissive={C.rayYellow} emissiveIntensity={1.2} />
          <Beam from={HIT} to={RAY_E} r={0.025} color={C.rayYellow} opacity={0.95 * rayOp} emissive={C.rayYellow} emissiveIntensity={1.2} />
          {/* normal (dashed guide, from the hit point toward the viewer) */}
          <DashedBeam from={HIT} to={[HIT[0], HIT[1], 0.9]} r={0.015} color="#FFFFFF" opacity={0.55 * rayOp} />
          {/* dashed virtual extension: hit point -> virtual source */}
          <DashedBeam from={HIT} to={RAY_V} r={0.015} color={C.rayYellow} opacity={0.6 * rayOp} />
          {/* 30-degree arcs at the hit point (torus in the Y-Z plane:
              outer rotation.y=-PI/2 maps local +X to world +Z; inner
              rotation.z=0 spans 0..30 deg toward +Y (incident), -PI/6
              spans -30..0 deg toward -Y (reflected)). */}
          <mesh position={HIT} rotation={[0, -Math.PI / 2, 0]}>
            <torusGeometry args={[0.65, 0.035, 8, 24, Math.PI / 6]} />
            <meshBasicMaterial color={C.rayYellow} transparent opacity={0.9 * rayOp} />
          </mesh>
          <mesh position={HIT} rotation={[0, -Math.PI / 2, -Math.PI / 6]}>
            <torusGeometry args={[0.65, 0.035, 8, 24, Math.PI / 6]} />
            <meshBasicMaterial color={C.rayYellow} transparent opacity={0.9 * rayOp} />
          </mesh>
          {/* travelling light dot + glow */}
          <mesh position={dotPos} castShadow={false}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color={C.rayDot} transparent opacity={rayOp} />
          </mesh>
          <mesh position={dotPos} rotation={[0, camAngle, 0]} castShadow={false} renderOrder={2}>
            <planeGeometry args={[0.5, 0.5]} />
            <meshBasicMaterial map={glow} color={C.rayYellow} transparent opacity={0.5 * rayOp} depthWrite={false} />
          </mesh>
          {/* source marker: small glowing sphere at the ray origin */}
          <mesh position={RAY_S} castShadow={false}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshBasicMaterial color={C.rayDot} transparent opacity={0.9 * rayOp} />
          </mesh>
        </>
      )}

      {/* Distance beat (dist_w..dist_end): dashed equal-distance lines
          from the real arrow to the mirror and from the mirror to the
          virtual arrow, with a tick at the glass. */}
      {distOp > 0.01 && (
        <>
          <DashedBeam from={[ARROW_POS[0], ARROW_POS[1], ARROW_POS[2]]} to={[ARROW_POS[0], ARROW_POS[1], 0]} r={0.02} color={C.amber} opacity={0.9 * distOp} />
          <DashedBeam from={[ARROW_POS[0], ARROW_POS[1], 0]} to={[ARROW_POS[0], ARROW_POS[1], -ARROW_POS[2]]} r={0.02} color={C.amber} opacity={0.9 * distOp} />
          <mesh position={[ARROW_POS[0], ARROW_POS[1], 0]} castShadow={false}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color={C.amber} transparent opacity={0.95 * distOp} />
          </mesh>
        </>
      )}

      <CameraRig t={t} A={A} cam={cam} />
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
    { t0: A.hook_start, t1: A.payoff_end, id: "labels-hook" },
    { t0: A.front_w, t1: A.front_end, id: "pill-front" },
    { t0: A.number_w, t1: A.number_end, id: "big-number" },
    { t0: A.number_w, t1: A.number_end, id: "pill-number" },
    { t0: A.dist_w, t1: A.dist_end, id: "pill-dist" },
    { t0: A.brain_w, t1: A.brain_end, id: "pill-brain" },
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
    fontSize: 36,
    color: "#FFFFFF",
    textShadow: "0 2px 10px rgba(0,0,0,0.8), 0 0 2px #000",
    whiteSpace: "nowrap",
  };
  return (
    <>
      <div style={{ ...tag, left: 150, opacity: op("labels-hook") }}>KIRI-KANAN BALIK</div>
      <div style={{ ...tag, left: 550, opacity: op("labels-hook") }}>ATAS-BAWAH TETAP</div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-front") }}>
        DEPAN-BELAKANG BALIK
      </div>
      <div
        style={{
          position: "absolute", left: "50%", top: 200, transform: "translateX(-50%)",
          fontFamily: "Arial, Helvetica, 'DejaVu Sans', sans-serif",
          fontWeight: 800, fontSize: 72, color: C.amber,
          textShadow: "0 3px 14px rgba(0,0,0,0.8)",
          opacity: op("big-number"),
          whiteSpace: "nowrap",
        }}
      >
        30° = 30°
      </div>

      <div style={{ ...pill, top: 300, fontSize: 36, opacity: op("pill-number") }}>
        {/* fs 36 (not 42): the 27-char pill is 854px wide at fs 42,
            outside the 150-930 safe zone (x0 113, x1 967, gate FAIL);
            fs 36 -> ~740px (170-910). */}
        SUDUT DATANG = SUDUT PANTUL
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-dist") }}>
        SAMA JAUH
      </div>

      <div style={{ ...pill, top: 300, fontSize: 42, opacity: op("pill-brain") }}>
        OTAKMU YANG MEMBALIK
      </div>

      <div style={{ ...pill, top: 300, fontSize: 44, opacity: op("pill-cta") }}>
        KIRI atau KANAN?
      </div>
    </>
  );
};

export const P24: React.FC<P24Props> = ({ tl, cam }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 1.9, 11] }}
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
