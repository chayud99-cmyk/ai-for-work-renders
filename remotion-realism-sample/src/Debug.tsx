// DEBUG ONLY — isolates whether the coin-face CanvasTexture is the problem.
// Three 2x2 planes facing the camera:
//   left:   MeshStandardMaterial + coin face map (metalness 1) — same as coin
//   middle: MeshBasicMaterial + coin face map (unlit — texture sanity check)
//   right:  MeshStandardMaterial plain gold color (control — should be bright)
// The env is installed via onCreated (see setupEnv in CoinSample.tsx): an
// effect-set env never appears in a captured still because @remotion/three
// renders once on creation (frameloop 'never' while rendering).
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { coinFaceTexture } from "./textures";
import { setupEnv } from "./CoinSample";

export const DebugFace: React.FC = () => {
  const { width, height } = useVideoConfig();
  const faceTex = coinFaceTexture();
  return (
    <AbsoluteFill style={{ backgroundColor: "#140d07" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{ antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 60, position: [0, 0, 10] }}
        style={{ backgroundColor: "#140d07" }}
        onCreated={setupEnv}
      >
        <directionalLight position={[4, 6, 3]} intensity={2.4} color="#ffe3c0" />
        <mesh position={[-2.6, 0, 0]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshStandardMaterial map={faceTex} metalness={1} roughness={0.2} envMapIntensity={1.25} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshBasicMaterial map={faceTex} />
        </mesh>
        <mesh position={[2.6, 0, 0]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshStandardMaterial color="#e8c268" metalness={1} roughness={0.2} envMapIntensity={1.25} />
        </mesh>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
