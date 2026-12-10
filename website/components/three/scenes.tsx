"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";
import * as THREE from "three";
import { AIR_STEPS, stepOf } from "@/lib/story";
import { AirNode } from "./AirNode";
import { makeDrive } from "./Assembly";
import { clamp01, easeInOut, easeOut, range } from "./kit";
import { Rig, Studio } from "./Studio";
import { WaterNode } from "./WaterNode";

const lerp = THREE.MathUtils.lerp;

/** One sensor, closed, for its product card: it rises in once, and turns a little towards the visitor on hover. */
export function ProductScene({ node, calm, turn }: { node: "air" | "water"; calm: boolean; turn: boolean }) {
  const drive = useRef(makeDrive({ calm }));
  const model = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  const spin = useRef(0);
  useFrame((state, dt) => {
    start.current ??= state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const rise = calm ? 1 : easeOut(clamp01((t - (node === "air" ? 0.3 : 0.45)) / 1.6));
    spin.current = THREE.MathUtils.damp(spin.current, turn && !calm ? 0.4 : 0, 5, dt);
    if (model.current) {
      model.current.position.y = -0.3 * (1 - rise);
      model.current.rotation.y = (node === "air" ? 0.55 : -0.5) + spin.current;
    }
  });
  return (
    <>
      <Rig
        fov={24}
        pose={(p) => {
          // Room below the case for its soft shadow to fade out before the stage's edge.
          p.target.set(0, node === "air" ? 0.08 : 0.2, 0);
          p.dir.set(0, 0.42, 1);
          p.w = 1.95;
          p.h = 1.4;
        }}
      />
      <Studio />
      <group ref={model}>{node === "air" ? <AirNode drive={drive} /> : <WaterNode drive={drive} />}</group>
    </>
  );
}

const AIR_FOCUS: Record<(typeof AIR_STEPS)[number], string | null> = {
  intro: null,
  co: "co",
  gas: "gas",
  pm: "pm",
  radar: "radar",
  assemble: null,
  wake: null,
  alarm: null,
};

/** The air node's scroll story: parts in mid-air, a tour of the sensors, then the case closes and the screen wakes. */
export function AirScene({ progress, calm }: { progress: MotionValue<number>; calm: boolean }) {
  const drive = useRef(makeDrive({ calm, assembly: 0, oled: "off" }));
  const model = useRef<THREE.Group>(null);
  const spin = useRef(-0.6);
  useFrame((_, dt) => {
    const p = progress.get();
    const { step, local } = stepOf(p, AIR_STEPS.length);
    const name = AIR_STEPS[step];
    const d = drive.current;
    d.calm = calm;
    d.assembly = calm ? 1 : range(p, 5 / 8 + 0.01, 6 / 8 - 0.02);
    d.xray = calm && step < 5 ? 1 : 0;
    d.focus = AIR_FOCUS[name];
    d.oled = d.assembly < 0.98 ? "off" : name === "alarm" ? "danger" : name === "wake" && local > 0.45 ? "warning" : "normal";
    spin.current = THREE.MathUtils.damp(spin.current, calm ? -0.35 : -0.6 + p * 1.05, 4, dt);
    if (model.current) model.current.rotation.y = spin.current;
  });
  return (
    <>
      <Rig
        pose={(pose) => {
          // The camera closes in only once the parts are nearly seated, so the falling lid never leaves the frame.
          const e = easeInOut(range(drive.current.assembly, 0.5, 1));
          // Exploded, the frame holds the three columns of parts (±1.35) and the lid above them.
          pose.target.set(0, lerp(0.95, 0.17, e), 0);
          pose.dir.set(0, lerp(0.38, 0.62, e), 1);
          pose.w = lerp(2.75, 1.75, e);
          pose.h = lerp(2.65, 1.15, e);
        }}
      />
      <Studio />
      <group ref={model}>
        <AirNode drive={drive} />
      </group>
    </>
  );
}

/** The water node's story: it assembles, a puddle reaches the probe, the valve closes and stays closed as the floor dries. */
export function WaterScene({ progress, calm }: { progress: MotionValue<number>; calm: boolean }) {
  const drive = useRef(makeDrive({ calm, assembly: 0 }));
  useFrame(() => {
    const p = progress.get();
    const { step, local } = stepOf(p, 3);
    const d = drive.current;
    d.calm = calm;
    d.assembly = calm ? 1 : range(p, 0.01, 0.27);
    d.leak = step === 0 ? 0 : step === 1 ? range(local, 0.05, 0.55) : 1 - range(local, 0.15, 0.75);
    d.valve = p >= 1.6 / 3 ? 1 : 0;
  });
  return (
    <>
      <Rig
        pose={(pose) => {
          const e = easeInOut(range(drive.current.assembly, 0.5, 1));
          pose.target.set(lerp(0, -0.5, e), lerp(0.72, 0.18, e), lerp(0, 0.18, e));
          pose.dir.set(0.35, lerp(0.5, 0.85, e), 1);
          pose.w = lerp(2.7, 3.1, e);
          pose.h = lerp(2.75, 1.35, e);
        }}
      />
      <Studio scale={5} />
      <group rotation-y={0.08}>
        <WaterNode drive={drive} room />
      </group>
    </>
  );
}

const SHELL = new Set(["base", "lid"]);

/** The first part under the pointer that isn't the shell; the see-through walls are hit first and skipped. */
function partAt(e: ThreeEvent<PointerEvent | MouseEvent>) {
  for (const hit of e.intersections) {
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.part) o = o.parent;
    const key = o?.userData.part as string | undefined;
    if (key && !SHELL.has(key)) return key;
  }
  return null;
}

/** One sensor on a turntable the visitor can drag; its shell takes the chosen PLA colour. Opened, its parts can be picked. */
// Unwinds an angle into (-PI, PI].
const unwind = (a: number) => THREE.MathUtils.euclideanModulo(a + Math.PI, 2 * Math.PI) - Math.PI;

/**
 * Dragging across the stage turns the case about its upright axis, dragging up or down tips it, every way round; it
 * eases to where it is let go. A second finger is left to the pinch zoom. A new `home` (or sensor) eases it back to
 * its first turn, unwinding whole turns so it comes the short way round.
 */
function Turntable({
  el,
  turn,
  home,
  calm,
  onTurn,
  children,
}: {
  el: HTMLElement | null;
  turn: number;
  home: number;
  calm: boolean;
  onTurn?: () => void;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const aim = useRef({ x: 0, y: turn });
  const told = useRef(onTurn);
  useEffect(() => {
    told.current = onTurn;
  }, [onTurn]);

  useEffect(() => {
    aim.current = { x: 0, y: turn };
    const g = group.current;
    if (!g) return;
    if (calm) return void g.rotation.set(0, turn, 0);
    g.rotation.x = unwind(g.rotation.x);
    g.rotation.y = turn + unwind(g.rotation.y - turn);
  }, [home, turn, calm]);

  useEffect(() => {
    if (!el) return;
    const fingers = new Set<number>();
    let last: [number, number] | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      fingers.add(e.pointerId);
      last = fingers.size === 1 ? [e.clientX, e.clientY] : null;
    };
    const move = (e: PointerEvent) => {
      if (!last || !fingers.has(e.pointerId)) return;
      // A drag across the whole stage is a full turn.
      aim.current.y += ((e.clientX - last[0]) / el.clientWidth) * 2 * Math.PI;
      aim.current.x += ((e.clientY - last[1]) / el.clientHeight) * 2 * Math.PI;
      last = [e.clientX, e.clientY];
      told.current?.();
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      last = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [el]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, aim.current.x, 9, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, aim.current.y, 9, dt);
  });

  return <group ref={group}>{children}</group>;
}

export function ColourScene({
  node,
  color,
  open,
  calm,
  zoom = 1,
  home = 0,
  onTurn,
  domElement,
  picked,
  onPick,
}: {
  node: "air" | "water";
  color: string;
  open: boolean;
  calm: boolean;
  /** Above 1 brings the case closer, below 1 pushes it away; the camera eases there. */
  zoom?: number;
  /** Changing it brings the case back to where it started, the short way round. */
  home?: number;
  /** Called when a drag turns the case. */
  onTurn?: () => void;
  domElement: HTMLElement | null;
  picked: string | null;
  onPick: (key: string | null) => void;
}) {
  const hover = useRef<string | null>(null);
  const down = useRef<[number, number] | null>(null);
  const point = (key: string | null) => {
    hover.current = key;
    if (domElement) domElement.style.cursor = key ? "pointer" : "";
  };
  const drive = useRef(makeDrive({ calm, color: new THREE.Color(color) }));
  const swap = useRef<THREE.Group>(null);
  const since = useRef(0);
  const shadow = useRef<THREE.Group>(null);
  // 0 while the case stands upright (or upside down), 1 once it is tipped by about 15 degrees or more.
  const tipped = useRef(0);
  // The case turns about its own middle, every way round.
  const middle = node === "air" ? 0.155 : 0.3;
  useEffect(() => {
    drive.current.color.set(color);
  }, [color]);
  useEffect(() => {
    since.current = 0;
  }, [node]);
  useFrame((_, dt) => {
    since.current += dt;
    // "Look inside" turns the shell see-through; the parts stay where they sit in the real box.
    drive.current.xray = open ? 1 : 0;
    drive.current.focus = open ? (hover.current ?? picked) : null;
    const k = calm ? 1 : easeOut(clamp01(since.current / 0.5));
    if (swap.current) {
      swap.current.position.y = -0.06 * (1 - k);
      swap.current.scale.setScalar(0.94 + 0.06 * k);
    }
    // The controls rotate the turn group; its X is the tip towards or away from the camera.
    const tip = swap.current?.parent?.rotation.x ?? 0;
    tipped.current = Math.min(1, Math.abs(Math.sin(tip)) * 4);
    // A tipped case would cut through the floor shadow, so the shadow fades while it is tipped.
    const plane = shadow.current?.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
    if (plane) plane.material.opacity = 0.4 * (1 - tipped.current);
  });
  return (
    <>
      <Rig
        pose={(p) => {
          // Upright: sized for the worst turn about the upright axis (a corner pointing at the camera) and the
          // shadow under it, solved numerically for aspects 1 to 4.3, so the case stays large at rest. Tipped: the
          // frame holds the sphere around the case (radius about 0.7) with room to spare, however it tumbles.
          const air = node === "air";
          const t = tipped.current;
          const sphere = air ? 1.6 : 1.7;
          p.target.set(0, lerp(open ? (air ? -0.04 : 0.115) : air ? 0 : 0.14, middle, t), 0);
          p.dir.set(0, open ? 0.72 : 0.5, 1);
          p.w = lerp(air ? 1.85 : 1.75, sphere, t);
          p.h = lerp(open ? (air ? 1.34 : 1.47) : air ? 1.12 : 1.29, sphere, t);
          p.w /= zoom;
          p.h /= zoom;
        }}
      />
      <Studio shadowRef={shadow} />
      {/* Turns freely about its middle, every way round, and stays where it is let go. */}
      <group position={[0, middle, 0]}>
      <Turntable el={domElement} turn={node === "air" ? 0.55 : -0.45} home={home} calm={calm} onTurn={onTurn}>
        <group
          ref={swap}
          onPointerMove={(e) => {
            if (!open) return;
            e.stopPropagation();
            const key = partAt(e);
            if (key !== hover.current) point(key);
          }}
          onPointerLeave={() => point(null)}
          // Picked on release rather than on click: the turntable's touch handling swallows a tap's click.
          onPointerDown={(e) => {
            down.current = open ? [e.nativeEvent.clientX, e.nativeEvent.clientY] : null;
          }}
          onPointerUp={(e) => {
            const from = down.current;
            down.current = null;
            if (e.nativeEvent.pointerType === "touch") point(null);
            // A drag that turned the model is not a pick.
            if (!open || !from || Math.hypot(e.nativeEvent.clientX - from[0], e.nativeEvent.clientY - from[1]) > 8) return;
            e.stopPropagation();
            const key = partAt(e);
            if (key) onPick(key);
          }}
        >
          <group position={[0, -middle, 0]}>
            {node === "air" ? <AirNode key="air" drive={drive} /> : <WaterNode key="water" drive={drive} />}
          </group>
        </group>
      </Turntable>
      </group>
    </>
  );
}
