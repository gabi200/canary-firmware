"use client";

import * as THREE from "three";
import { mat } from "../kit";
import { Block, CYL, CYL24, CYL8, CYL_X, CYL_Z, Many, board, gauze, once, paint, pitch, printed, rects, rings, text, type Bx } from "./common";

const DEG = Math.PI / 180;
const FONT = "Arial, Helvetica, sans-serif";

/** A ring sector [r0, r1] from angle a0 to a1 (radians), centred on (cx, cy) in the XY plane. */
const sector = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) =>
  new THREE.Shape().absarc(cx, cy, r1, a0, a1, false).absarc(cx, cy, r0, a1, a0, true);

/* ---------- PMS5003T: Plantower particle counter with the temperature and humidity probe ---------- */

const PMS_D = 38;
const pmsTabs: Bx[] = [-1, 1].flatMap((s) => [-10, 10].map((z): Bx => [s * 25.05, 11.4, z, 0.3, 2, 2.6]));

/** Fan outlet (four sector openings) and the inlet holes, on the +Z face. */
const pmsFront = () =>
  once("pms-front", () =>
    new THREE.ShapeGeometry(
      [
        ...[0, 1, 2, 3].map((k) => sector(10.8, 10.3, 6, 9, (k * 90 + 10) * DEG, (k * 90 + 80) * DEG)),
        ...[-19, -15, -11, -7].map((x) => new THREE.Shape().absarc(x, 18.45, 1.25, 0, Math.PI * 2, false)),
      ],
      8,
    ).translate(0, 0, PMS_D / 2 + 0.2),
  );
// The connector opening on the back and the white socket inside it, mirrored because they face -Z.
const pmsBack = () => once("pms-back", () => new THREE.ShapeGeometry(rects([[11, 10, 17, 4.9]])).rotateY(Math.PI).translate(0, 0, -PMS_D / 2 - 0.2));
const pmsSocket = () => once("pms-socket", () => new THREE.ShapeGeometry(rects([[11, 10, 12.5, 3]])).rotateY(Math.PI).translate(0, 0, -PMS_D / 2 - 0.4));
const pmsPrint = () =>
  printed("pms", 560, 180, (g) => {
    text(g, "PLANTOWER", 280, 68, `bold 66px ${FONT}`, "#2b2f36");
    text(g, "PMS5003T", 280, 140, `40px ${FONT}`, "#2b2f36");
  });

/** Plantower PMS5003T, 50 x 38 x 20.9 steel can in two halves: long axis on X, fan and inlet facing +Z, origin at the bottom centre. */
export function Pms5003t() {
  return (
    <>
      <Block b={[0, 5.1, 0, 50, 10.2, PMS_D]} material={mat("metal")} />
      <Block b={[0, 15.65, 0, 50, 10.5, PMS_D]} material={mat("metal")} />
      {/* The seam between the halves, set back so it reads as a groove. */}
      <Block b={[0, 10.3, 0, 49.4, 0.4, PMS_D - 0.6]} material={paint("ink")} />
      <Many items={pmsTabs} material={paint("ink")} />
      <mesh geometry={pmsFront()} material={paint("hole")} />
      <mesh geometry={pmsBack()} material={paint("hole")} />
      <mesh geometry={pmsSocket()} material={paint("cream")} />
      <mesh material={pmsPrint()} position={[9, 21.1, -12]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[28, 9]} />
      </mesh>
    </>
  );
}

/* ---------- ZE03-CO: Winsen electrochemical CO module ---------- */

const ZE_R = 11.65;
const zePins: Bx[] = [90, 30, -30, -150, 150].map((a): Bx => [-12.15, ZE_R + 7.5 * Math.sin(a * DEG), 7.5 * Math.cos(a * DEG), 6.9, 1.5, 1.5]);
const zeBody = () => once("ze-body", () => new THREE.CylinderGeometry(ZE_R, ZE_R, 24.5, 28).rotateZ(Math.PI / 2));
// Starts at the back so the middle of the label (u = 0.5) faces +Z.
const zeBand = () => once("ze-band", () => new THREE.CylinderGeometry(ZE_R + 0.2, ZE_R + 0.2, 15, 28, 1, true, Math.PI).rotateZ(Math.PI / 2));
const zeFace = (r0: number, r1: number) => once(`ze-face-${r0}`, () => rings([[0, 0, r0, r1]], 28).rotateY(Math.PI / 2).translate(15.8, ZE_R, 0));
/** The wrap-around label: canvas top is the pin end, and the text runs round the can. */
const zeLabel = () =>
  printed(
    "ze03",
    640,
    128,
    (g) => {
      g.fillStyle = "#f6f7f8";
      g.fillRect(0, 0, 640, 128);
      g.fillStyle = "#d8262c";
      g.fillRect(0, 0, 640, 8);
      g.fillStyle = "#2a5fd6";
      g.fillRect(0, 120, 640, 8);
      text(g, "ZE03-CO", 320, 48, `bold 34px ${FONT}`, "#1f2329");
      text(g, "Winsen", 320, 90, `22px ${FONT}`, "#1f2329");
      g.fillStyle = "#1f2329";
      for (let i = 0, x = 430; i < 30; i++) {
        const w = 1 + ((i * 7) % 4);
        g.fillRect(x, 28, w, 72);
        x += w + 2 + (i % 3);
      }
    },
    true,
  );

/** Winsen ZE03-CO, a Ø23.3 x 24.5 can lying on its side: axis on X, five pins on Ø15 at the -X end, sensing face at +X, origin under the can. */
export function Ze03() {
  return (
    <>
      <mesh geometry={zeBody()} material={paint("zeBody")} position={[3.35, ZE_R, 0]} />
      <mesh geometry={zeBand()} material={zeLabel()} position={[3.35, ZE_R, 0]} />
      <mesh geometry={zeFace(0, 4)} material={paint("hole")} />
      <mesh geometry={zeFace(4, 8.5)} material={paint("silk")} />
      <mesh geometry={zeFace(8.5, 10.2)} material={paint("labelBlue")} />
      <Many items={zePins} material={mat("gold")} geometry={CYL_X} />
    </>
  );
}

/* ---------- MQ-5 on the blue Flying-Fish breakout ---------- */

const MQ_PCB = 4.8; // the board rides on its trimmer, the tallest part underneath
const MQ_TOP = MQ_PCB + 1.6;
const MQ_X = -3; // sensor centre
const mqPinZ = pitch(4);
const mqHoles = [-13, 13].flatMap((x) => [-7, 7].map((z) => [x, z, 3] as const));
/** Below the board: [x, z, w, h, d], hanging from its underside. */
const under = (x: number, z: number, w: number, h: number, d: number): Bx => [x, MQ_PCB - h / 2 + 0.1, z, w, h + 0.2, d];
const mqPins: Bx[] = [...mqPinZ.map((z): Bx => [17.75, 3.55, z, 8.5, 0.64, 0.64]), ...mqPinZ.map((z): Bx => [13.5, 7, z, 0.64, 1.6, 0.64])];
const mqPads: Bx[] = mqPinZ.map((z): Bx => [13.5, MQ_TOP + 0.05, z, 1.6, 0.3, 1.6]);
const mqBlack: Bx[] = [
  under(14, 0, 2.5, 2.5, 10.16), // right-angle header body
  under(-6, -4.5, 5, 1.75, 4), // LM393, SOIC-8
  ...[[-1.5, 5.5], [1, 5.5], [-12, 2.5], [-12, -2.5], [3, -6.5]].map(([x, z]) => under(x, z, 1.6, 0.5, 0.8)),
];
const mqLeds: Bx[] = [-6.5, -8.5].map((z) => under(6.5, z, 1.6, 0.6, 0.8));
const mqCap = () =>
  once("mq-cap", () => {
    const profile = [
      [8, 10.2], [8, 12.2], [8, 14.2], [8, 16.2], [8, 18.2], [8, 19.4],
      [7.7, 20.3], [7, 20.9], [5.8, 21.2], [3.9, 21.2], [1.9, 21.2], [0, 21.2],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(profile, 24);
  });
const mqSilk = () => once("mq-silk", () => rings([[0, 0, 9.9, 10.4]], 28).rotateX(-Math.PI / 2).translate(MQ_X, MQ_TOP + 0.2, 0));
const mqPrint = () =>
  printed("mq5", 100, 360, (g) => {
    // Runs across the board, letters leaning towards the sensor.
    g.translate(50, 180);
    g.rotate(-Math.PI / 2);
    text(g, "Flying-Fish", 0, -14, `bold 34px ${FONT}`, "#f1f1ec");
    text(g, "MQ-5", 0, 24, `30px ${FONT}`, "#f1f1ec");
  });

/** MQ-5 module, 32 x 20 board: long axis on X, the 4-pin right-angle header pointing +X, origin under the board centre. */
export function Mq5Module() {
  return (
    <>
      <mesh geometry={board(32, 20, 1.6, mqHoles)} material={paint("pcbRoyal")} position-y={MQ_PCB} />
      <mesh geometry={CYL24} material={paint("nickel")} position={[MQ_X, 6.8, 0]} scale={[19, 1.2, 19]} />
      <mesh geometry={CYL24} material={paint("nickel")} position={[MQ_X, 8.8, 0]} scale={[17.5, 3.2, 17.5]} />
      <mesh geometry={mqCap()} material={gauze()} position-x={MQ_X} />
      <mesh geometry={mqSilk()} material={paint("silk")} />
      <mesh material={mqPrint()} position={[10.1, MQ_TOP + 0.2, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[5, 18]} />
      </mesh>
      <Many items={mqPins} material={mat("gold")} />
      <Many items={mqPads} material={paint("tin")} geometry={CYL8} />
      <Many items={mqBlack} material={mat("black")} />
      <Many items={mqLeds} material={paint("smdLed")} />
      {/* 3362 trimmer: the module stands on it. */}
      <Block b={under(8.5, 5, 6.6, 4.8, 6.6)} material={paint("pot")} />
    </>
  );
}

/* ---------- HLK-LD2410: 24 GHz presence radar ---------- */

const ldGold: Bx[] = [
  [-14.3, 0, 0.6, 4.2, 5.2, 0.4], // transmit patch
  [9.8, 0, 0.6, 3.6, 5.2, 0.4], // receive patch
  [-11.1, 0, 0.55, 2.2, 0.3, 0.3], // feed lines to the radar chip
  [0.5, 0, 0.55, 15, 0.3, 0.3],
];
const ldPads: Bx[] = pitch(5, 0, 1.27).map((y): Bx => [15.2, y, 0.55, 0.9, 0.9, 0.3]);
const ldBack: Bx[] = [
  [-6.5, -1.5, -0.9, 2.5, 2.5, 1.2], // inductor
  [9, 1.5, -0.7, 2.9, 1.6, 0.6], // regulator
  ...[[-10, 1.8], [-10, -1.8], [7.5, -2], [0, 2.6], [0, -2.6]].map(([x, y]): Bx => [x, y, -0.6, 1, 0.5, 0.4]),
];

/** HLK-LD2410, 35 x 7 x 1 board standing on its long edge: antennas facing +Z, the 5-pin socket on the back at +X, origin at the board centre. */
export function Ld2410() {
  return (
    <>
      <Block b={[0, 0, 0, 35, 7, 1]} material={paint("pcbNavy")} />
      <Many items={ldGold} material={mat("gold")} />
      <Many items={ldPads} material={mat("gold")} geometry={CYL_Z} />
      <Block b={[-8.5, 0, 0.75, 3, 3, 0.7]} material={mat("black")} />
      {/* Back: the MCU, turned 45 degrees, its crystal, and the white 1.27 mm socket. */}
      <Block b={[3.5, 0, -0.75, 4, 4, 0.7]} material={mat("black")} rotation={[0, 0, Math.PI / 4]} />
      <Block b={[-2.5, 1.5, -0.8, 3.2, 2.5, 0.8]} material={mat("metal")} />
      <Many items={ldBack} material={mat("black")} />
      <Block b={[15.2, 0, -2.05, 4, 7.6, 3.3]} material={mat("white")} />
    </>
  );
}

/* ---------- 0.96" OLED, JMD0.96D-1: SSD1306 128 x 64 on a 27.3 x 27.8 board ---------- */

const oledHoles = [-11.65, 11.65].flatMap((x) => [-11.9, 11.9].map((z) => [x, z, 2] as const));
const oledPins: Bx[] = pitch(4).map((x): Bx => [x, 9.5, -6.55, 0.64, 0.64, 10.3]);
const oledSolder: Bx[] = pitch(4).map((x): Bx => [x, 9.5, -1.35, 1.8, 1.8, 0.6]);
const oledGold: Bx[] = [-8.8, 8.8].map((x): Bx => [x, -11.6, 0.05, 1.2, 0.6, 0.3]);
/** The flex from the glass, folded round the board's bottom edge to the back: a U section run along X. */
const oledFlex = () =>
  once("oled-flex", () => {
    const c = -2.4; // board mid-plane
    const y = -16.77; // board bottom
    const s = new THREE.Shape()
      .moveTo(-1.3, -12.43)
      .lineTo(-1.3, y)
      .absarc(c, y, 1.1, 0, -Math.PI, true)
      .lineTo(-3.5, -13.5)
      .lineTo(-3.25, -13.5)
      .lineTo(-3.25, y)
      .absarc(c, y, 0.85, -Math.PI, 0, false)
      .lineTo(-1.55, -12.43);
    return new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: false, curveSegments: 6 }).rotateY(-Math.PI / 2).translate(6, 0, 0);
  });

/** JMD0.96D-1 OLED module standing upright, glass facing +Z: origin at the centre of the active area on the glass front. */
export function Oled096({ screen }: { screen: THREE.Texture }) {
  return (
    <>
      <mesh geometry={board(27.3, 27.8, 1.6, oledHoles, 0.6)} material={paint("pcbOled")} position={[0, -2.87, -3.2]} rotation-x={Math.PI / 2} />
      <mesh material={mat("glass")} position={[0, -2.6, -0.7]} userData={{ keep: true }}>
        <boxGeometry args={[26.7, 19.26, 1.4]} />
      </mesh>
      <mesh position-z={0.2}>
        <planeGeometry args={[21.74, 10.86]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <mesh geometry={oledFlex()} material={paint("amber")} />
      <Block b={[0, -14.9, -3.58, 10, 2.2, 0.25]} material={mat("black")} />
      <Many items={oledGold} material={mat("gold")} />
      {/* 4-pin header on the back, its solder joints on the front above the glass. */}
      <Block b={[0, 9.5, -4.35, 10.16, 2.5, 2.7]} material={mat("black")} />
      <Many items={oledPins} material={mat("gold")} />
      <Many items={oledSolder} material={paint("tin")} geometry={CYL_Z} />
    </>
  );
}

/* ---------- Alarm: active buzzer and the status LED ---------- */

const alarmLegs: Bx[] = [
  ...[-7.3, 0.3].map((x): Bx => [x, 1.6, 0, 0.6, 3.2, 0.6]),
  ...pitch(4, 7, 1.27).map((x): Bx => [x, 1.6, 0, 0.5, 3.2, 0.5]),
];
const ledDome = () =>
  once("led5", () => {
    const pts = [[0, 3], [2.9, 3], [2.9, 4], [2.5, 4], [2.5, 9.1]].map(([r, y]) => new THREE.Vector2(r, y));
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      pts.push(new THREE.Vector2(2.5 * Math.cos(a), 9.1 + 2.5 * Math.sin(a)));
    }
    return new THREE.LatheGeometry(pts, 16);
  });

/** TMB12A05 buzzer (Ø12 x 9.5) and a 5 mm RGB LED on 3 mm legs, side by side along X; origin at the floor. `led` is the page's status material. */
export function Alarm({ led }: { led: THREE.Material }) {
  return (
    <>
      <mesh geometry={CYL24} material={paint("buzzer")} position={[-3.5, 7.75, 0]} scale={[12, 9.5, 12]} />
      <mesh geometry={CYL} material={paint("hole")} position={[-3.5, 12.6, 0]} scale={[2, 0.4, 2]} />
      <mesh geometry={ledDome()} material={led} position-x={7} />
      <Many items={alarmLegs} material={paint("tin")} />
    </>
  );
}
