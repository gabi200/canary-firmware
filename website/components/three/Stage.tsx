"use client";

import { View } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";

/** One WebGL context for the whole page. Each <View> in the DOM draws its own scene into its own rectangle. */
export default function Stage() {
  return (
    <Canvas
      eventSource={document.body}
      eventPrefix="client"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        // Khronos PBR Neutral keeps base colours true, which the colour picker depends on.
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 10 }}
      aria-hidden
    >
      <View.Port />
    </Canvas>
  );
}
