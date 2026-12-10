"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

/* Shared pieces for the part models: unit geometries, instanced boxes, colours and printed labels.
   Millimetres, like the rest of components/three. Every part is built around its own origin. */

/** A box as [x, y, z, w, h, d]: its centre and size. */
export type Bx = readonly [number, number, number, number, number, number];

export const BOX = new THREE.BoxGeometry(1, 1, 1);
/** Unit cylinders standing on Y: 12 sides for small round parts, 8 for pins and pads, 24 for the big round bodies. */
export const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
export const CYL8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
export const CYL24 = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
/** The 8-sided unit cylinder lying along X, and facing Z (a pad or disc on an upright board). */
export const CYL_X = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(Math.PI / 2);
export const CYL_Z = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateX(Math.PI / 2);

/** A box sitting on a surface at height `top`, sunk 0.2 mm into it so no faces are coplanar. */
export const up = (x: number, z: number, w: number, h: number, d: number, top: number): Bx => [x, top + h / 2 - 0.1, z, w, h + 0.2, d];

/** `n` positions at a pitch, centred on `x0`. */
export const pitch = (n: number, x0 = 0, step = 2.54) => Array.from({ length: n }, (_, i) => x0 + (i - (n - 1) / 2) * step);

/** Many small same-material pieces (pins, pads, passives) in one draw call: a unit geometry scaled per instance. */
export function Many({ items, material, geometry = BOX }: { items: readonly Bx[]; material: THREE.Material; geometry?: THREE.BufferGeometry }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    items.forEach(([x, y, z, w, h, d], i) => mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }, [items]);
  // Geometry and material go in through `args` only: Part swaps in its own material copy for the glow, and a prop would undo that.
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} />;
}

/** One box, optionally turned. */
export function Block({ b: [x, y, z, w, h, d], material, rotation }: { b: Bx; material: THREE.Material; rotation?: [number, number, number] }) {
  return <mesh geometry={BOX} material={material} position={[x, y, z]} scale={[w, h, d]} rotation={rotation} />;
}

const PAINT = {
  nickel: { color: "#d6d5cf", roughness: 0.2, metalness: 0.95 },
  tin: { color: "#d9dbde", roughness: 0.3, metalness: 0.85 },
  silk: { color: "#f1f1ec", roughness: 0.7 },
  ink: { color: "#2b2d31", roughness: 0.6 },
  hole: { color: "#07080a", roughness: 0.9 },
  passive: { color: "#b39a72", roughness: 0.6 },
  trace: { color: "#3f444d", roughness: 0.45 }, // copper under black solder mask
  header: { color: "#e6c42e", roughness: 0.55 }, // the S3 board's yellow header strips
  pcbModule: { color: "#24272e", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pcbRoyal: { color: "#1d4fc4", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pcbOled: { color: "#1f5bc6", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pcbRelay: { color: "#2a73cf", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pcbNavy: { color: "#1c2c66", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pcbProbe: { color: "#c41a2c", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
  pot: { color: "#2d63da", roughness: 0.5 },
  cream: { color: "#ede7d8", roughness: 0.6 },
  terminal: { color: "#2a63cf", roughness: 0.5 },
  ledRed: { color: "#ff3b30", roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.88 },
  ledGreen: { color: "#3ddc5c", roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.88 },
  smdLed: { color: "#f4f1e6", roughness: 0.35 },
  lens: { color: "#f3e4a4", roughness: 0.2, clearcoat: 1 },
  amber: { color: "#c98a2c", roughness: 0.45 }, // polyimide flex
  zeBody: { color: "#e6ebed", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 },
  labelBlue: { color: "#2a5fd6", roughness: 0.5 },
  antenna: { color: "#c9282e", roughness: 0.4 },
  buzzer: { color: "#1b1c1f", roughness: 0.72 },
} satisfies Record<string, THREE.MeshPhysicalMaterialParameters>;

const paints = new Map<string, THREE.MeshPhysicalMaterial>();

/** Part-specific colours on top of kit's shared `mat()`; physical, so a focused part can glow. */
export function paint(name: keyof typeof PAINT) {
  let m = paints.get(name);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial(PAINT[name]);
    paints.set(name, m);
  }
  return m;
}

const prints = new Map<string, THREE.MeshPhysicalMaterial>();

/** A printed or silkscreened label: `draw` paints a `w` x `h` canvas; see-through where it paints nothing, unless `opaque`. */
export function printed(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, opaque = false) {
  let m = prints.get(key);
  if (m) return m;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.6, transparent: !opaque, depthWrite: opaque });
  prints.set(key, m);
  return m;
}

/** Centred text on a print canvas. */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
}

let gauzeMaterial: THREE.MeshPhysicalMaterial | null = null;

/** Stainless gauze for the MQ-5 cap: a fine dark grid as a map, so the can reads as mesh, not as a tin. */
export function gauze() {
  if (gauzeMaterial) return gauzeMaterial;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 8;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#e4e6e9";
  g.fillRect(0, 0, 8, 8);
  g.fillStyle = "#62666b";
  g.fillRect(0, 0, 8, 2);
  g.fillRect(0, 0, 2, 8);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(84, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  gauzeMaterial = new THREE.MeshPhysicalMaterial({ color: "#ffffff", map, roughness: 0.45, metalness: 0.75 });
  return gauzeMaterial;
}

const geometries = new Map<string, THREE.BufferGeometry>();

/** Builds a geometry once per key: part geometry is static, and a new one each render would leak. */
export function once<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geometries.get(key);
  if (!g) {
    g = make();
    geometries.set(key, g);
  }
  return g as T;
}

/** Flat discs and rings [cx, cy, inner, outer] in the XY plane, facing +Z: printed marks and cut-outs. */
export function rings(list: readonly (readonly [number, number, number, number])[], segments = 24) {
  return new THREE.ShapeGeometry(
    list.map(([cx, cy, r0, r1]) => {
      const s = new THREE.Shape().absarc(cx, cy, r1, 0, Math.PI * 2, false);
      if (r0 > 0) s.holes.push(new THREE.Path().absarc(cx, cy, r0, 0, Math.PI * 2, true));
      return s;
    }),
    segments,
  );
}

/** Flat rectangles [cx, cy, w, h] in the XY plane, as shapes for a ShapeGeometry facing +Z. */
export const rects = (list: readonly (readonly [number, number, number, number])[]) =>
  list.map(([cx, cy, w, h]) => new THREE.Shape().moveTo(cx - w / 2, cy - h / 2).lineTo(cx + w / 2, cy - h / 2).lineTo(cx + w / 2, cy + h / 2).lineTo(cx - w / 2, cy + h / 2));

/** A rounded rectangle outline, centred, in the XY plane. */
export function roundRect(w: number, h: number, r: number) {
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = -h / 2;
  const y1 = h / 2;
  return new THREE.Shape()
    .moveTo(x0 + r, y0)
    .lineTo(x1 - r, y0)
    .absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false)
    .lineTo(x1, y1 - r)
    .absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false)
    .lineTo(x0 + r, y1)
    .absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(x0, y0 + r)
    .absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
}

/** A flat board `w` (X) by `d` (Z), `t` thick from y = 0 up, with rounded corners and round holes [x, z, diameter]. */
export function board(w: number, d: number, t: number, holes: readonly (readonly [number, number, number])[] = [], r = 0.8) {
  return once(`board:${JSON.stringify([w, d, t, holes, r])}`, () => {
    const shape = roundRect(w, d, r);
    for (const [x, z, dia] of holes) shape.holes.push(new THREE.Path().absarc(x, -z, dia / 2, 0, Math.PI * 2, true));
    // The shape's +Y becomes -Z once the extrusion is turned to stand on Y.
    return new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2);
  });
}

function stadium(w: number, h: number) {
  const r = h / 2;
  return new THREE.Shape().absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false).absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
}

/** A USB-C receptacle (8.94 x 3.26 x 7.35) on a board whose top is at `y`, with its mouth at `x`, facing +X. */
export function UsbC({ x, y, z, material }: { x: number; y: number; z: number; material: THREE.Material }) {
  const body = once("usbc", () => new THREE.ExtrudeGeometry(stadium(8.94, 3.26), { depth: 7.35, bevelEnabled: false, curveSegments: 6 }).rotateY(Math.PI / 2));
  const mouth = once("usbc-mouth", () => new THREE.ShapeGeometry(stadium(8.1, 2.5), 6).rotateY(Math.PI / 2).translate(7.35 + 0.2, 0, 0));
  return (
    <group position={[x - 7.35, y + 1.63, z]}>
      <mesh geometry={body} material={material} />
      <mesh geometry={mouth} material={paint("hole")} />
    </group>
  );
}
