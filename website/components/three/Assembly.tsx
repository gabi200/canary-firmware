"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { HIGHLIGHT, easeInOut, easeOut, range } from "./kit";
import type { OledState } from "./oled";

/** What a scene asks of a model, read every frame. */
export type Drive = {
  assembly: number; // 0 parts in mid-air, 1 closed
  xray: number; // 0 opaque shell, 1 see-through
  focus: string | null; // key of the part to present
  color: THREE.Color; // shell colour target
  calm: boolean; // reduced motion: no idle drift
  oled: OledState; // air node screen and LED
  leak: number; // water scene: puddle size, 0..1
  valve: number; // water scene: 0 open, 1 closed
};

export const makeDrive = (over: Partial<Drive> = {}): Drive => ({
  assembly: 1,
  xray: 0,
  focus: null,
  color: new THREE.Color("#f3f2ee"),
  calm: false,
  oled: "normal",
  leak: 0,
  valve: 0,
  ...over,
});

export type PartSpec = {
  key: string;
  at: [number, number, number];
  from: [number, number, number];
  rot?: [number, number, number];
  window: [number, number];
  /** This part's own materials glow when focused (the shell never does). */
  glow?: boolean;
};

/**
 * One part of a sensor: it drifts in mid-air while exploded, travels to its seat along an
 * arc (Y eases out, X/Z ease in-out) as `assembly` grows, and lifts and glows when focused.
 */
export function Part({ spec, drive, index, children }: { spec: PartSpec; drive: { current: Drive }; index: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const own = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const lift = useRef(0);

  // Give the part its own copies of the shared materials so a glow stays local.
  useLayoutEffect(() => {
    if (!spec.glow || !ref.current) return;
    const copies: THREE.MeshPhysicalMaterial[] = [];
    ref.current.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.material instanceof THREE.MeshPhysicalMaterial && !mesh.userData.keep) {
        mesh.material = mesh.material.clone();
        copies.push(mesh.material as THREE.MeshPhysicalMaterial);
      }
    });
    own.current = copies;
    return () => copies.forEach((m) => m.dispose());
  }, [spec.glow]);

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const d = drive.current;
    const q = range(d.assembly, spec.window[0], spec.window[1]);
    // Across first, then down: a part hanging beside the case clears the wall before it drops into its seat.
    const across = 1 - easeOut(range(q, 0, 0.7));
    const down = 1 - easeInOut(range(q, 0.25, 1));
    const drift = d.calm ? 0 : Math.sin(state.clock.elapsedTime * 0.8 + index * 1.9) * 1.6 * (1 - q);
    const focused = d.focus !== null && d.focus === spec.key;
    lift.current = THREE.MathUtils.damp(lift.current, focused ? 1 : 0, 7, dt);
    g.position.set(
      spec.at[0] + spec.from[0] * across,
      spec.at[1] + spec.from[1] * down + drift + lift.current * 9,
      spec.at[2] + spec.from[2] * across,
    );
    const r = spec.rot ?? [0, 0, 0];
    g.rotation.set(r[0] * across, r[1] * across + (d.calm ? 0 : drift * 0.02), r[2] * across);
    for (const m of own.current) {
      m.emissive.copy(HIGHLIGHT);
      m.emissiveIntensity = lift.current * 0.55;
    }
  });

  // The key lets a click inside the model find which part it landed on.
  return (
    <group ref={ref} userData={{ part: spec.key }}>
      {children}
    </group>
  );
}
