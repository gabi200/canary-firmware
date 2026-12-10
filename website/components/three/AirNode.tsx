"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Part, type Drive, type PartSpec } from "./Assembly";
import { makePla, panel, setShellOpacity } from "./kit";
import { createOled } from "./oled";
import { Alarm, Ld2410, Mq5Module, Oled096, Pms5003t, Ze03 } from "./parts/air";
import { EspS3 } from "./parts/esp32";

/* Air node, laid out from cad/Air_sensor.SLDASM (seen mirrored there) and sized from the product photo.
   Millimetres; floor bottom at y = 0, centred on X/Z, +Z is the front with the screen window.
   Shell 96 x 96 and about 31 mm tall: floor, 26 mm walls, a 2.6 mm lid with a lip that drops inside. */

const T = 2.4; // wall thickness
const WALL_H = 26; // walls run from y = 2 to y = 28
const WALL_Y = 2 + WALL_H / 2;
const WINDOW = { x: 22, y: 18.2 - WALL_Y, w: 24, h: 15, r: 1 }; // top sits just under the lid seam, as on the print

// Tall vent slots over the back 60% of both side walls. A side wall's local +X points to world +Z on the
// right wall and to world -Z on the left one, so the two rows are mirrored to land at the same depth.
const vents = (sign: 1 | -1) =>
  Array.from({ length: 12 }, (_, i) => ({ x: sign * (-40 + i * 4.8), y: 14 - WALL_Y, w: 2.2, h: 18, r: 1.1 }));
// USB-C for the ESP32-S3, centred on the port beside the board's middle (x = -31.4 + 5.85, y = 2 + 4.6 + 1.63).
const backHoles = [{ x: -25.55, y: 8.23 - WALL_Y, w: 10, h: 5, r: 2 }];

// Exploded, the parts hang in three loose columns around the case (final x ≈ ±90 mm, z ≈ 0, so turning the model
// only narrows the columns), each row clear of the next, and the lid floats well above them all.
export const AIR_PARTS: PartSpec[] = [
  { key: "base", at: [0, 0, 0], from: [0, 0, 0], window: [0, 0.25] },
  { key: "pm", at: [14, 2, 0], from: [-14, 83, 0], rot: [-0.15, 0.3, 0.06], window: [0.06, 0.4], glow: true },
  { key: "esp", at: [-31.4, 2, -14.9], from: [-55, 127, 10], rot: [0.25, -0.2, -0.3], window: [0.12, 0.46], glow: true },
  { key: "co", at: [-17, 2, 33.6], from: [-75, 76, -35], rot: [0.3, -0.25, 0.2], window: [0.18, 0.52], glow: true },
  { key: "gas", at: [20, 2, -32], from: [70, 58, 32], rot: [-0.3, 0.2, 0.35], window: [0.24, 0.58], glow: true },
  { key: "radar", at: [-4, 22, -41.7], from: [96, 106, 44], rot: [1.0, 0.3, 0.1], window: [0.3, 0.62], glow: true },
  { key: "oled", at: [22, 18.15, 44], from: [-22, 115, -45], rot: [-0.2, -0.25, 0.05], window: [0.34, 0.66] },
  { key: "alarm", at: [-7, 2, -32], from: [-82, 26, 32], rot: [0.4, 0.2, -0.3], window: [0.38, 0.72], glow: true },
  { key: "lid", at: [0, 0, 0], from: [0, 150, 0], rot: [0.22, 0, -0.1], window: [0.72, 0.96] },
];

const LED = { off: "#1a1d22", normal: "#38d46a", warning: "#ffb020", danger: "#ff3b30" } as const;

export function AirNode({ drive }: { drive: { current: Drive } }) {
  const pla = useMemo(() => makePla(`#${drive.current.color.getHexString()}`), [drive]);
  const screen = useMemo(() => createOled(), []);
  const led = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9dde3", emissive: LED.normal, emissiveIntensity: 2, toneMapped: false }), []);
  const xray = useRef(0);
  useEffect(() => () => {
    pla.dispose();
    screen.texture.dispose();
    led.dispose();
  }, [pla, screen, led]);

  useFrame((_, dt) => {
    const d = drive.current;
    pla.color.lerp(d.color, 1 - Math.exp(-dt * 6));
    xray.current = THREE.MathUtils.damp(xray.current, d.xray, 5, dt);
    setShellOpacity(pla, 1 - 0.84 * xray.current);
    const s = d.oled;
    const blink = s === "danger" && Math.floor(performance.now() / 500) % 2 === 0;
    screen.draw(s, blink);
    led.emissive.set(s === "off" ? LED.off : LED[s]);
    led.emissiveIntensity = s === "off" ? 0 : s === "danger" ? (blink ? 3 : 0.6) : 1.6;
  });

  const parts: Record<string, React.ReactNode> = {
    base: (
      <>
        <mesh geometry={panel(96, 96, 2)} material={pla} rotation-x={-Math.PI / 2} position-y={1} />
        <mesh geometry={panel(96, WALL_H, T, [WINDOW])} material={pla} position={[0, WALL_Y, 48 - T / 2]} />
        <mesh geometry={panel(96, WALL_H, T, backHoles)} material={pla} position={[0, WALL_Y, -48 + T / 2]} />
        <mesh geometry={panel(96 - 2 * T, WALL_H, T, vents(-1))} material={pla} position={[-48 + T / 2, WALL_Y, 0]} rotation-y={Math.PI / 2} />
        <mesh geometry={panel(96 - 2 * T, WALL_H, T, vents(1))} material={pla} position={[48 - T / 2, WALL_Y, 0]} rotation-y={-Math.PI / 2} />
      </>
    ),
    lid: (
      <>
        <mesh geometry={panel(96, 96, 2.6)} material={pla} rotation-x={-Math.PI / 2} position-y={28 + 1.3} />
        <mesh geometry={panel(90.4, 90.4, 2, [{ x: 0, y: 0, w: 86, h: 86, r: 1 }])} material={pla} rotation-x={-Math.PI / 2} position-y={27} />
      </>
    ),
    pm: <Pms5003t />,
    // The board's USB end meets the back wall: one port sits in the USB-C hole, 0.9 mm behind the outer face, the
    // board's edge just clear of the wall.
    esp: (
      <group rotation-y={Math.PI / 2}>
        <EspS3 />
      </group>
    ),
    co: <Ze03 />,
    gas: <Mq5Module />,
    radar: <Ld2410 />,
    oled: <Oled096 screen={screen.texture} />,
    alarm: <Alarm led={led} />,
  };

  return (
    <group scale={0.01}>
      {AIR_PARTS.map((spec, i) => (
        <Part key={spec.key} spec={spec} drive={drive} index={i}>
          {parts[spec.key]}
        </Part>
      ))}
    </group>
  );
}
