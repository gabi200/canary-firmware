"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Part, type Drive, type PartSpec } from "./Assembly";
import { easeOut, makePla, mat, panel, range, setShellOpacity } from "./kit";
import { EspC3 } from "./parts/esp32";
import { BuzzerModule, Kcd1Rocker, RelayModule, WaterProbe } from "./parts/water";

/* Water node, modelled from cad/Water_sensor.SLDASM screenshots and the product photo.
   Millimetres; floor bottom at y = 0, centred on X/Z. Shell 116 x 52, 54 mm tall.
   The rocker switch and USB slot are on the +X end, the cable hole on the -X end. */

const L = 116;
const W = 52;
const T = 2.4;
const WALL_H = 49.4; // walls from y = 2 to y = 51.4, lid on top
const WALL_Y = 2 + WALL_H / 2;

const lidSlots = Array.from({ length: 17 }, (_, i) => ({ x: -50 + i * 4.8, y: 0, w: 2.2, h: 34, r: 1.1 }));
const frontHoles = [
  { x: 0, y: 27 - WALL_Y, w: 19.2, h: 13.2, r: 1 }, // rocker switch
  { x: 0, y: 8 - WALL_Y, w: 10, h: 4.5, r: 2 }, // USB for the ESP32-C3
];
const backHoles = [{ x: 0, y: 14 - WALL_Y, w: 9, h: 9, r: 4.5 }];

// Exploded, the boards hang either side of the case and the lid well above it, each clear of the others.
export const WATER_PARTS: PartSpec[] = [
  { key: "base", at: [0, 0, 0], from: [0, 0, 0], window: [0, 0.25] },
  { key: "relay", at: [-22, 2, -9], from: [-73, 78, 9], rot: [0.35, 0.45, -0.25], window: [0.06, 0.42], glow: true },
  { key: "esp", at: [42.6, 2, 0], from: [73, 83, 0], rot: [-0.3, -0.35, 0.3], window: [0.12, 0.48], glow: true },
  { key: "buzzer", at: [-20, 2, 15], from: [-80, 23, 5], rot: [0.4, 0, 0.4], window: [0.2, 0.55], glow: true },
  { key: "switch", at: [L / 2, 27, 0], from: [22, 34, 0], rot: [0, 0, 0.6], window: [0.28, 0.62] },
  { key: "lid", at: [0, 0, 0], from: [0, 150, 0], rot: [0.22, 0, -0.1], window: [0.6, 0.92] },
  { key: "probe", at: [8, 0, 80], from: [-8, 40, 25], rot: [0.5, 0.3, -0.2], window: [0.42, 0.82], glow: true },
];

/* The room around the node in the water story: a supply pipe with a motorised valve, two cables, the puddle. */
const VALVE = new THREE.Vector3(-140, 0, -10);
const probeCable = new THREE.CatmullRomCurve3(
  [
    [-58, 12, 5],
    [-72, 2.5, 16],
    [-70, 1.6, 48],
    [-46, 1.6, 78],
    [-25, 1.8, 80],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
);
const valveCable = new THREE.CatmullRomCurve3(
  [
    [-58, 15, -4],
    [-72, 4, -4],
    [-96, 1.6, -8],
    [-114, 9, -10],
    [-121, 32, -10],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
);

function blob(radius: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = radius * (1 + 0.13 * Math.sin(3 * a) + 0.07 * Math.sin(5 * a + 1.3) + 0.04 * Math.sin(9 * a + 0.4));
    const x = Math.cos(a) * r * 1.35;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return new THREE.ShapeGeometry(shape, 1);
}

export function WaterNode({ drive, room = false }: { drive: { current: Drive }; room?: boolean }) {
  const pla = useMemo(() => makePla(`#${drive.current.color.getHexString()}`), [drive]);
  const xray = useRef(0);
  useEffect(() => () => pla.dispose(), [pla]);

  useFrame((_, dt) => {
    const d = drive.current;
    pla.color.lerp(d.color, 1 - Math.exp(-dt * 6));
    xray.current = THREE.MathUtils.damp(xray.current, d.xray, 5, dt);
    setShellOpacity(pla, 1 - 0.84 * xray.current);
  });

  const parts: Record<string, React.ReactNode> = {
    base: (
      <>
        <mesh geometry={panel(L, W, 2)} material={pla} rotation-x={-Math.PI / 2} position-y={1} />
        <mesh geometry={panel(L, WALL_H, T)} material={pla} position={[0, WALL_Y, W / 2 - T / 2]} />
        <mesh geometry={panel(L, WALL_H, T)} material={pla} position={[0, WALL_Y, -W / 2 + T / 2]} />
        <mesh geometry={panel(W - 2 * T, WALL_H, T, frontHoles)} material={pla} position={[L / 2 - T / 2, WALL_Y, 0]} rotation-y={-Math.PI / 2} />
        <mesh geometry={panel(W - 2 * T, WALL_H, T, backHoles)} material={pla} position={[-L / 2 + T / 2, WALL_Y, 0]} rotation-y={Math.PI / 2} />
      </>
    ),
    lid: (
      <>
        <mesh geometry={panel(L, W, 2.6, lidSlots)} material={pla} rotation-x={-Math.PI / 2} position-y={51.4 + 1.3} />
        <mesh geometry={panel(L - 2 * T - 0.6, W - 2 * T - 0.6, 2, [{ x: 0, y: 0, w: L - 12, h: W - 12, r: 1 }])} material={pla} rotation-x={-Math.PI / 2} position-y={50.4} />
      </>
    ),
    relay: <RelayModule />,
    esp: <EspC3 />,
    buzzer: <BuzzerModule />,
    switch: <Kcd1Rocker />,
    probe: (
      <group rotation-y={0.12}>
        <WaterProbe />
      </group>
    ),
  };

  return (
    <group scale={0.01}>
      {WATER_PARTS.filter((p) => room || p.key !== "probe").map((spec, i) => (
        <Part key={spec.key} spec={spec} drive={drive} index={i}>
          {parts[spec.key]}
        </Part>
      ))}
      {room && <Room drive={drive} />}
    </group>
  );
}

function Room({ drive }: { drive: { current: Drive } }) {
  const lever = useRef<THREE.Group>(null);
  const puddle = useRef<THREE.Mesh>(null);
  const cables = useRef<THREE.Group>(null);
  const valve = useRef<THREE.Group>(null);
  const water = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#8fc3e8",
        roughness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    [],
  );
  const cableMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1d2026", roughness: 0.5, transparent: true }), []);
  const puddleGeometry = useMemo(() => blob(26), []);
  const probeTube = useMemo(() => new THREE.TubeGeometry(probeCable, 48, 1.6, 8), []);
  const valveTube = useMemo(() => new THREE.TubeGeometry(valveCable, 48, 1.6, 8), []);
  const turn = useRef(0);
  useEffect(
    () => () => {
      water.dispose();
      cableMat.dispose();
      puddleGeometry.dispose();
      probeTube.dispose();
      valveTube.dispose();
    },
    [water, cableMat, puddleGeometry, probeTube, valveTube],
  );

  useFrame((_, dt) => {
    const d = drive.current;
    const s = Math.max(0.001, d.leak);
    puddle.current?.scale.set(s, s, 1);
    if (puddle.current) puddle.current.visible = d.leak > 0.01;
    turn.current = THREE.MathUtils.damp(turn.current, d.valve, d.calm ? 30 : 9, dt);
    if (lever.current) lever.current.rotation.y = turn.current * (Math.PI / 2);
    const shown = range(d.assembly, 0.86, 1);
    setShellOpacity(cableMat, shown);
    if (cables.current) cables.current.visible = shown > 0.01;
    // The valve sits outside the close-up framing; it grows in as the camera pulls back, so the frame edge never cuts it.
    const grown = easeOut(range(d.assembly, 0.68, 0.96));
    valve.current?.scale.setScalar(Math.max(0.001, grown));
    if (valve.current) valve.current.visible = grown > 0.01;
  });

  return (
    <>
      <group ref={cables}>
        <mesh geometry={probeTube} material={cableMat} />
        <mesh geometry={valveTube} material={cableMat} />
      </group>
      <mesh ref={puddle} geometry={puddleGeometry} material={water} rotation-x={-Math.PI / 2} position={[6, 0.25, 80]} />
      <group ref={valve} position={VALVE}>
        <mesh material={mat("white")} rotation-x={Math.PI / 2} position-y={12}>
          <cylinderGeometry args={[10, 10, 190, 32]} />
        </mesh>
        <mesh material={mat("gold")} rotation-x={Math.PI / 2} position-y={12}>
          <cylinderGeometry args={[14, 14, 40, 32]} />
        </mesh>
        {[-24, 24].map((z) => (
          <mesh key={z} material={mat("gold")} rotation-x={Math.PI / 2} position={[0, 12, z]}>
            <cylinderGeometry args={[15.5, 15.5, 8, 6]} />
          </mesh>
        ))}
        <mesh material={mat("metal")} position-y={30}>
          <cylinderGeometry args={[4, 4, 10, 16]} />
        </mesh>
        <mesh material={mat("black")} position-y={46}>
          <boxGeometry args={[40, 26, 40]} />
        </mesh>
        {/* Lever and its blue tip butt end to end: overlapping boxes flicker where their faces meet. */}
        <group ref={lever} position-y={60.6}>
          <mesh material={mat("white")} position-z={-2}>
            <boxGeometry args={[6, 3, 26]} />
          </mesh>
          <mesh material={mat("relay")} position-z={13}>
            <boxGeometry args={[6, 3, 4]} />
          </mesh>
        </group>
      </group>
    </>
  );
}
