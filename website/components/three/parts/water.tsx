"use client";

import * as THREE from "three";
import { mat } from "../kit";
import { Block, CYL, CYL24, Many, board, once, paint, pitch, printed, rects, rings, text, up, type Bx } from "./common";

const FONT = "Arial, Helvetica, sans-serif";
const PCB = 1.6; // board thickness; these modules sit straight on the floor

/** 3-pin straight-up header pins and right-angle pins pointing -X, at the given x. */
const upPins = (x: number): Bx[] => pitch(3).map((z): Bx => [x, 5.75, z, 0.64, 8.7, 0.64]);
const outPins = (x0: number, x1: number): Bx[] => pitch(3).map((z): Bx => [(x0 + x1) / 2, PCB + 1.25, z, x1 - x0, 0.64, 0.64]);

/* ---------- 1-channel 5 V relay module ---------- */

const rlScrews: Bx[] = [-5, 0, 5].map((z): Bx => [-18.5, 11.9, z, 3, 0.4, 3]);
const rlSlots: Bx[] = [-5, 0, 5].map((z): Bx => [-18.5, 12.15, z, 0.5, 0.3, 2.4]);
const rlBlack: Bx[] = [
  up(19.5, 0, 2.5, 2.5, 7.62, PCB), // header body
  up(9, 0, 2.9, 1, 1.3, PCB), // driver transistor
  up(13, -2, 2.7, 1.1, 1.6, PCB), // flyback diode
  up(15.5, 2.5, 1.6, 0.5, 0.8, PCB),
  up(8, 3.5, 1.6, 0.5, 0.8, PCB),
];
// Wire entries on the terminal's outer face (-X): shape x is world z.
const rlEntries = () =>
  once("relay-entries", () => new THREE.ShapeGeometry(rects([-5, 0, 5].map((z) => [z, 5.6, 3.2, 3.2] as const))).rotateY(-Math.PI / 2).translate(-22.5, 0, 0));
const led3 = () =>
  once("led3", () => {
    const pts = [[0, 0], [1.75, 0], [1.75, 0.8], [1.5, 0.8], [1.5, 3.8]].map(([r, y]) => new THREE.Vector2(r, y));
    for (let i = 1; i <= 5; i++) {
      const a = (i / 5) * (Math.PI / 2);
      pts.push(new THREE.Vector2(1.5 * Math.cos(a), 3.8 + 1.5 * Math.sin(a)));
    }
    return new THREE.LatheGeometry(pts, 12);
  });
const srdPrint = () =>
  printed("srd", 340, 270, (g) => {
    const ink = "#0f1a36";
    text(g, "SONGLE", 170, 46, `bold 46px ${FONT}`, ink);
    text(g, "SRD-05VDC-SL-C", 170, 104, `bold 30px ${FONT}`, ink);
    text(g, "10A 250VAC  10A 125VAC", 170, 150, `21px ${FONT}`, ink);
    text(g, "10A 30VDC  10A 28VDC", 170, 184, `21px ${FONT}`, ink);
    text(g, "CQC    CE", 170, 236, `bold 24px ${FONT}`, ink);
  });

/** 1-channel relay module, 45 x 16.5 board: long axis on X, screw terminal at -X, 3-pin header at +X, origin under the board centre. */
export function RelayModule() {
  return (
    <>
      <mesh geometry={board(45, 16.5, PCB)} material={paint("pcbRelay")} />
      {/* KF301 3-way screw terminal. */}
      <Block b={up(-18.5, 0, 7.6, 10.2, 15, PCB)} material={paint("terminal")} />
      <Many items={rlScrews} material={mat("metal")} geometry={CYL} />
      <Many items={rlSlots} material={paint("hole")} />
      <mesh geometry={rlEntries()} material={paint("hole")} />
      {/* Songle SRD-05VDC-SL-C with its printed top. */}
      <Block b={up(-3.5, 0, 19, 15.3, 15.5, PCB)} material={mat("relay")} />
      <mesh material={srdPrint()} position={[-3.5, PCB + 15.3 + 0.2, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[17, 13.5]} />
      </mesh>
      <Many items={rlBlack} material={mat("black")} />
      <Many items={upPins(19.5)} material={mat("gold")} />
      <mesh geometry={led3()} material={paint("ledRed")} position={[11, PCB - 0.1, -6.2]} />
      <mesh geometry={led3()} material={paint("ledGreen")} position={[11, PCB - 0.1, 6.2]} />
    </>
  );
}

/* ---------- KY-012 active buzzer module ---------- */

const BZ_X = -0.5;
const bzHoles = [[7, -4.75, 3], [7, 4.75, 3]] as const;
const bzPlus = () =>
  once("buzzer-plus", () =>
    new THREE.ShapeGeometry(rects([[2.5, 0, 1.6, 0.4], [2.5, 0.5, 0.4, 0.6], [2.5, -0.5, 0.4, 0.6]])).rotateX(-Math.PI / 2).translate(BZ_X, PCB + 9.5 + 0.2, 0),
  );

/** KY-012 buzzer module, 18.5 x 15 black board: the right-angle header's pins point -X, origin under the board centre. */
export function BuzzerModule() {
  return (
    <>
      <mesh geometry={board(18.5, 15, PCB, bzHoles)} material={mat("pcbBlack")} />
      <mesh geometry={CYL24} material={paint("buzzer")} position={[BZ_X, PCB + 4.7, 0]} scale={[12, 9.6, 12]} />
      <mesh geometry={CYL} material={paint("hole")} position={[BZ_X, PCB + 9.6, 0]} scale={[2, 0.4, 2]} />
      <mesh geometry={bzPlus()} material={paint("silk")} />
      <Block b={up(-7.85, 0, 2.5, 2.5, 7.62, PCB)} material={mat("black")} />
      <Many items={outPins(-16.4, -7.85)} material={mat("gold")} />
    </>
  );
}

/* ---------- KCD1-102 rocker switch ---------- */

const kcdTabs: Bx[] = [-5.5, 5.5].map((z): Bx => [-15.7, 0, z, 7.2, 4.8, 0.8]);
const kcdClips: Bx[] = [-1, 1].map((s): Bx => [-5.5, s * 6.7, 0, 5.8, 0.6, 8]);
// Bezel: four bars butted round the 16.2 x 10.8 opening.
const kcdBezel: Bx[] = [
  [1, 6.45, 0, 2, 2.1, 21],
  [1, -6.45, 0, 2, 2.1, 21],
  [1, 0, -9.3, 2, 10.8, 2.4],
  [1, 0, 9.3, 2, 10.8, 2.4],
];
const kcdOff = () => once("kcd-o", () => rings([[0, 0, 1.3, 1.9]], 16).rotateY(Math.PI / 2).translate(1.6, 0, -4));

/** KCD1-102 rocker, 21 x 15 bezel: origin at the outer face of the wall it clips into, +X out of the case; the "I" side (+Z) is pressed. */
export function Kcd1Rocker() {
  return (
    <>
      <Many items={kcdBezel} material={mat("black")} />
      <group position-x={1.6} rotation-y={-0.16}>
        <Block b={[0, 0, 0, 2.8, 10.3, 15.8]} material={mat("black")} />
        <Block b={[1.5, 0, 4, 0.4, 4, 0.6]} material={paint("silk")} />
        <mesh geometry={kcdOff()} material={paint("silk")} />
      </group>
      <Block b={[-6.15, 0, 0, 12.3, 13, 19]} material={mat("black")} />
      <Many items={kcdClips} material={mat("black")} />
      <Many items={kcdTabs} material={paint("tin")} />
    </>
  );
}

/* ---------- Water level probe ("Water Sensor", 62 x 20 red board) ---------- */

const PROBE_OUTLINE = [
  [31, -10], [31, 10], [-14, 10], [-16, 6.5], [-20, 6.5], [-21.5, 10], [-29, 10],
  [-31, 8], [-31, -8], [-29, -10], [-21.5, -10], [-20, -6.5], [-16, -6.5], [-14, -10],
];
const probeBoard = () =>
  once("probe-board", () => {
    const shape = new THREE.Shape(PROBE_OUTLINE.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const z of [-7, 7]) shape.holes.push(new THREE.Path().absarc(-25.5, -z, 1.5, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(shape, { depth: PCB, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2);
  });
const probeTraces: Bx[] = pitch(10, 0, 1.6).map((z) => up(8.25, z, 42.5, 0.2, 0.8, PCB));
const probeBlack: Bx[] = [
  up(-28.25, 0, 2.5, 2.5, 7.62, PCB), // header body
  up(-23, 2, 2.9, 1, 1.3, PCB), // S8050
  up(-18, 2.5, 1.6, 0.5, 0.8, PCB),
  up(-18, -2.5, 1.6, 0.5, 0.8, PCB),
  up(-21, -4.5, 0.8, 0.5, 1.6, PCB),
];
/** Silkscreen over the neck and head, x -31..-13: canvas left is -X, canvas top is -Z, 20 px/mm. */
const probeSilk = () =>
  printed("probe", 360, 400, (g) => {
    const line = (s: string, u: number, v: number, font: string) => {
      g.save();
      g.translate(u, v);
      g.rotate(-Math.PI / 2);
      text(g, s, 0, 0, font, "#f4f2ec");
      g.restore();
    };
    line("Water Sensor", 328, 200, `bold 34px ${FONT}`);
    ["S", "+", "-"].forEach((s, i) => line(s, 100, 149 + i * 51, `bold 30px ${FONT}`));
  });

/** Water level probe, 62 x 20 red board lying flat: traces toward +X, the right-angle header's pins pointing -X, origin under the board centre. */
export function WaterProbe() {
  return (
    <>
      <mesh geometry={probeBoard()} material={paint("pcbProbe")} />
      <Many items={probeTraces} material={paint("tin")} />
      <Many items={probeBlack} material={mat("black")} />
      <Block b={up(-23, -2.5, 1.6, 0.5, 0.8, PCB)} material={paint("ledRed")} />
      <Many items={outPins(-37.25, -28.25)} material={mat("gold")} />
      <mesh material={probeSilk()} position={[-22, PCB + 0.2, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[18, 20]} />
      </mesh>
    </>
  );
}
