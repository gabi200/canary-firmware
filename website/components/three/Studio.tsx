"use client";

import { ContactShadows, Environment, Lightformer, PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type Ref, useMemo, useRef } from "react";
import * as THREE from "three";

/** Soft studio light from authored light panels (no network HDR), plus a contact shadow on the floor. */
export function Studio({
  scale = 3.5,
  opacity = 0.4,
  shadowRef,
}: {
  scale?: number;
  opacity?: number;
  /** The contact shadow's group; its first child is the shadow plane, for scenes that fade it. */
  shadowRef?: Ref<THREE.Group>;
}) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-2.5, 5, 3.5]} intensity={1.6} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-5, 1.5, 2]} rotation-y={Math.PI / 2} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[5, 1, 0]} rotation-y={-Math.PI / 2} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, 1, -6]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 0.5, 6]} rotation-y={Math.PI} scale={[8, 2, 1]} />
      </Environment>
      <ContactShadows ref={shadowRef} position={[0, 0, 0]} scale={scale} opacity={opacity} blur={2.4} far={1} resolution={512} color="#1c2230" />
    </>
  );
}

export type Pose = { target: THREE.Vector3; dir: THREE.Vector3; w: number; h: number };

/**
 * Keeps the camera framing a w x h box around `target`, seen from `dir`, at any view aspect.
 * Eases towards each new pose so scroll-driven framing never jumps.
 */
export function Rig({ pose, fov = 26, rate = 3.5 }: { pose: (p: Pose) => void; fov?: number; rate?: number }) {
  const want = useMemo<Pose>(() => ({ target: new THREE.Vector3(), dir: new THREE.Vector3(0, 0.4, 1), w: 1, h: 1 }), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  const look = useRef<THREE.Vector3 | null>(null);
  useFrame((state, dt) => {
    pose(want);
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(want.h / 2 / t, want.w / 2 / (t * aspect));
    at.copy(want.dir).normalize().multiplyScalar(dist).add(want.target);
    if (!look.current) {
      look.current = want.target.clone();
      cam.position.copy(at);
    }
    const k = 1 - Math.exp(-dt * rate);
    cam.position.lerp(at, k);
    look.current.lerp(want.target, k);
    cam.lookAt(look.current);
  });
  return <PerspectiveCamera makeDefault fov={fov} near={0.05} far={60} />;
}
