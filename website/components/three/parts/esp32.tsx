"use client";

import { mat } from "../kit";
import { Block, CYL, CYL8, Many, UsbC, board, paint, pitch, printed, text, up, type Bx } from "./common";

/* The two dev boards. Each sits on its header strips with the pin tails trimmed to 0.5 mm, which puts
   its USB-C port at the height of the hole in the shell. */

const TAIL = 0.5; // pin tails left under the header plastic
const HDR = 2.5; // header plastic
const BOTTOM = TAIL + HDR; // board underside

/* YD-ESP32-S3 N16R8 (VCC-GND): the DevKitC-1 layout on a 28 mm board with two USB-C ports.
   PCB 56.5 x 28, the WROOM-1 antenna overhanging it by 6, the ports by 1.5: 64 long in all. */
const S3_TOP = BOTTOM + 1.6;
const S3_ROW = 12.7;
const S3_PIN_X = 2.33; // 22 pins a side, running from the module end to the USB end
const s3Pins: Bx[] = [-1, 1].flatMap((s) => pitch(22, S3_PIN_X).map((x): Bx => [x, 3.2, s * S3_ROW, 0.64, 6.4, 0.64]));
const s3Headers: Bx[] = [-1, 1].map((s): Bx => [S3_PIN_X, TAIL + (HDR + 0.2) / 2, s * S3_ROW, 55.88, HDR + 0.2, 2.5]);
// WROOM-1 PCB antenna: a meander in the module's last 6 mm, under the solder mask.
const meander: Bx[] = [
  ...pitch(8, 0, 2).map((z): Bx => [-29.2, 5.5, z, 4, 0.3, 0.4]),
  ...pitch(7, 0, 2).map((z, i): Bx => [i % 2 ? -27.2 : -31.2, 5.5, z, 0.4, 0.3, 2.4]),
  [-26.6, 5.5, 7, 1.2, 0.3, 0.4],
];
const s3Black: Bx[] = [
  up(-1.2, -6.5, 3.5, 1.6, 6.5, S3_TOP), // AMS1117 LDO, SOT-223
  up(12.5, -4.5, 3, 0.75, 3, S3_TOP), // CH343P USB-UART bridge
  ...[-9, 9].map((z) => up(19.5, z, 1.6, 0.6, 2.4, S3_TOP + 1.4)), // BOOT and RST actuators
  ...[[-4, -1.5], [-4, 4], [1.5, -2], [8.5, -7.5], [14.5, 1], [22.5, -1], [2.5, 9.8]].map(([x, z]) => up(x, z, 1, 0.45, 0.5, S3_TOP)),
];
const s3Tin: Bx[] = [up(-3.45, -6.5, 1, 0.25, 3, S3_TOP), ...pitch(3, -6.5, 2.3).map((z) => up(0.95, z, 0.9, 0.25, 0.7, S3_TOP))];
const s3Metal: Bx[] = [-9, 9].map((z) => up(19.5, z, 3.2, 1.4, 4.2, S3_TOP)); // tact switches
const s3Tan: Bx[] = [[-4, 1.5], [0.5, 2], [8.5, -1], [11, 2.5], [15.5, -7.8], [16.5, 4.5], [6.5, -9.5]].map(([x, z]) => up(x, z, 1, 0.45, 0.5, S3_TOP));
const s3Leds: Bx[] = [3, 4.6, 6.2].map((z) => up(9.5, z, 1.6, 0.45, 0.8, S3_TOP));

/** Laser marking on the WROOM-1 shield, read with the antenna away from you. */
const wroomEtch = () =>
  printed("wroom", 256, 288, (g) => {
    const ink = "#5d6268";
    text(g, "ESPRESSIF", 128, 52, "bold 30px Arial, sans-serif", ink);
    text(g, "ESP32-S3-WROOM-1", 128, 104, "bold 24px Arial, sans-serif", ink);
    text(g, "N16R8", 128, 142, "22px Arial, sans-serif", ink);
    g.fillStyle = ink;
    for (let i = 0; i < 49; i++) if ((i * 7 + (i >> 2)) % 3) g.fillRect(96 + (i % 7) * 9, 172 + Math.floor(i / 7) * 9, 8, 8);
  });

/** YD-ESP32-S3 (VCC-GND) N16R8, 64 x 28: long axis on X, both USB-C ports facing +X, origin under the board centre with the pin tails at y = 0. */
export function EspS3() {
  return (
    <>
      <mesh geometry={board(56.5, 28, 1.6, [], 1)} material={mat("pcbBlack")} position={[2.25, BOTTOM, 0]} />
      <Many items={s3Headers} material={paint("header")} />
      <Many items={s3Pins} material={mat("gold")} />
      {/* WROOM-1: 25.5 x 18 module PCB, the shield 1.05 from its pin end, the antenna overhanging the board. */}
      <Block b={[-19.25, 4.9, 0, 25.5, 1, 18]} material={paint("pcbModule")} />
      <Block b={[-16.35, 6.45, 0, 17.6, 2.5, 15.8]} material={mat("metal")} />
      <mesh material={wroomEtch()} position={[-16.35, 7.9, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[14, 15.75]} />
      </mesh>
      <Many items={meander} material={paint("trace")} />
      <UsbC x={32} y={S3_TOP} z={-5.85} material={mat("metal")} />
      <UsbC x={32} y={S3_TOP} z={5.85} material={mat("metal")} />
      {/* WS2812 RGB LED: white 5050 package with the die window. */}
      <Block b={up(5, 6, 5, 1.6, 5, S3_TOP)} material={paint("smdLed")} />
      <mesh geometry={CYL} material={paint("lens")} position={[5, S3_TOP + 1.7, 6]} scale={[3.6, 0.4, 3.6]} />
      <Many items={s3Black} material={mat("black")} />
      <Many items={s3Tin} material={paint("tin")} />
      <Many items={s3Metal} material={mat("metal")} />
      <Many items={s3Tan} material={paint("passive")} />
      <Many items={s3Leds} material={paint("smdLed")} />
    </>
  );
}

/* ESP32-C3 SuperMini: 22.52 x 18, eight pins a side 15.24 apart, the first 1.38 from the USB edge. */
const C3_TOP = BOTTOM + 1;
const C3_ROW = 7.62;
const c3PinX = pitch(8, 0.99);
const c3Pins: Bx[] = [-1, 1].flatMap((s) => c3PinX.map((x): Bx => [x, 2.9, s * C3_ROW, 0.64, 5.8, 0.64]));
const c3Pads: Bx[] = [-1, 1].flatMap((s) => c3PinX.map((x): Bx => [x, C3_TOP + 0.05, s * 7.85, 1.6, 0.3, 2.3]));
const c3Headers: Bx[] = [-1, 1].map((s): Bx => [0.99, TAIL + (HDR + 0.2) / 2, s * C3_ROW, 20.32, HDR + 0.2, 2.5]);
const c3Black: Bx[] = [
  up(-1.3, -5.8, 2.9, 1, 1.6, C3_TOP), // LDO, SOT-23-5
  ...[[-6.5, 1.8], [-6.5, 4.6], [0.5, 6.2], [5.8, -6.2], [7.2, 6.3], [-8, -1.5], [3.5, 5.6]].map(([x, z]) => up(x, z, 1, 0.45, 0.5, C3_TOP)),
];
const c3Buttons = [-3.3, 2.5];
const c3AntennaEnds: Bx[] = [-2.95, 2.95].map((z): Bx => [-9.9, C3_TOP + 0.45, z, 1.6, 1.1, 1.3]);

/** ESP32-C3 SuperMini, 22.5 x 18: long axis on X, USB-C facing +X, origin under the board centre with the pin tails at y = 0. */
export function EspC3() {
  return (
    <>
      <mesh geometry={board(22.52, 18, 1, [], 0.6)} material={mat("pcbBlack")} position-y={BOTTOM} />
      <Many items={c3Headers} material={mat("black")} />
      <Many items={c3Pins} material={mat("gold")} />
      <Many items={c3Pads} material={mat("gold")} geometry={CYL8} />
      <UsbC x={12.76} y={C3_TOP} z={0} material={mat("metal")} />
      {/* ESP32-C3 QFN32, turned 45 degrees as on the board, and its 40 MHz crystal. */}
      <Block b={[-3.3, C3_TOP + 0.35, 0, 5, 0.9, 5]} material={mat("black")} rotation={[0, Math.PI / 4, 0]} />
      <Block b={up(-6.25, -4.8, 3.2, 0.8, 2.5, C3_TOP)} material={mat("metal")} />
      {/* BOOT and RST: silver tact switches with round dark plungers. */}
      {c3Buttons.map((z) => (
        <group key={z}>
          <Block b={up(2.6, z, 3, 1.5, 4.2, C3_TOP)} material={mat("metal")} />
          <mesh geometry={CYL} material={mat("black")} position={[2.6, C3_TOP + 1.7, z]} scale={[1.8, 0.6, 1.8]} />
        </group>
      ))}
      {/* Ceramic chip antenna across the far end: red body, tinned ends. */}
      <Block b={[-9.9, C3_TOP + 0.45, 0, 1.6, 1.1, 4.6]} material={paint("antenna")} />
      <Many items={c3AntennaEnds} material={paint("tin")} />
      <Block b={up(8, -5.9, 1.6, 0.45, 0.8, C3_TOP)} material={paint("ledRed")} />
      <Many items={c3Black} material={mat("black")} />
    </>
  );
}
