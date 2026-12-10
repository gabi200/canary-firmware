import * as THREE from "three";

/* Shared helpers for the procedural sensor models. Units are millimetres; the
   model groups scale by 0.01, so 100 mm is one scene unit. */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Local 0..1 progress of `p` inside the window [a, b]. */
export const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

type Hole = { x: number; y: number; w: number; h: number; r?: number };

function roundedRect(path: THREE.Path | THREE.Shape, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  path.moveTo(x + rr, y);
  path.lineTo(x + w - rr, y);
  path.quadraticCurveTo(x + w, y, x + w, y + rr);
  path.lineTo(x + w, y + h - rr);
  path.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  path.lineTo(x + rr, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - rr);
  path.lineTo(x, y + rr);
  path.quadraticCurveTo(x, y, x + rr, y);
  return path;
}

const panelCache = new Map<string, THREE.ExtrudeGeometry>();

/**
 * A flat printed panel `w` x `h`, `depth` thick, centred on the origin in the XY plane,
 * with rectangular cut-outs. UVs stay in millimetres, which the layer-line bump map relies on.
 */
export function panel(w: number, h: number, depth: number, holes: Hole[] = [], corner = 1.2) {
  const key = JSON.stringify([w, h, depth, holes, corner]);
  const cached = panelCache.get(key);
  if (cached) return cached;
  const shape = roundedRect(new THREE.Shape(), -w / 2, -h / 2, w, h, corner) as THREE.Shape;
  for (const hole of holes) {
    shape.holes.push(
      roundedRect(new THREE.Path(), hole.x - hole.w / 2, hole.y - hole.h / 2, hole.w, hole.h, hole.r ?? 0.5) as THREE.Path,
    );
  }
  const bevel = Math.min(0.5, depth / 4);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  panelCache.set(key, geometry);
  return geometry;
}

let layerTexture: THREE.CanvasTexture | null = null;

/** Horizontal FDM layer lines, about 0.25 mm apart, as a bump map. */
export function layerLines() {
  if (layerTexture) return layerTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < 64; y++) {
    const v = Math.round(128 + 90 * Math.sin((y / 64) * Math.PI * 2));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 4, 1);
  }
  layerTexture = new THREE.CanvasTexture(canvas);
  layerTexture.wrapS = layerTexture.wrapT = THREE.RepeatWrapping;
  layerTexture.colorSpace = THREE.NoColorSpace;
  layerTexture.repeat.set(1, 4); // UVs are in mm, so 4 periods per mm: one layer every 0.25 mm
  return layerTexture;
}

/** The PLA shell material. One instance per model so its colour can change on its own. */
export function makePla(color: string) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.58,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#ffffff"),
    bumpMap: layerLines(),
    bumpScale: 0.35,
  });
}

/** Fades a shell material; transparency is switched on only while it is see-through. */
export function setShellOpacity(material: THREE.MeshPhysicalMaterial, opacity: number) {
  material.opacity = opacity;
  const seeThrough = opacity < 0.995;
  if (material.transparent !== seeThrough) {
    material.transparent = seeThrough;
    // The opaque/transparent switch is baked into the compiled shader; without a recompile alpha stays at 1.
    material.needsUpdate = true;
  }
  material.depthWrite = !seeThrough;
}

/* Small shared materials for the electronics. */
const mats = new Map<string, THREE.Material>();
export function mat(name: "pcbBlack" | "pcbBlue" | "pcbGreen" | "pcbRed" | "metal" | "gold" | "black" | "plastic" | "white" | "relay" | "terminal" | "glass" | "ceramic") {
  const existing = mats.get(name);
  if (existing) return existing;
  const specs: Record<string, THREE.MeshPhysicalMaterialParameters> = {
    pcbBlack: { color: "#1b1f26", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
    pcbBlue: { color: "#1d3f9a", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
    pcbGreen: { color: "#1f5a3a", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
    pcbRed: { color: "#a3262a", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 },
    metal: { color: "#c9ccd1", roughness: 0.32, metalness: 0.9 },
    gold: { color: "#d8b25a", roughness: 0.25, metalness: 1 },
    black: { color: "#16181c", roughness: 0.55 },
    plastic: { color: "#2a2d33", roughness: 0.6 },
    white: { color: "#eceae4", roughness: 0.5 },
    relay: { color: "#2456c8", roughness: 0.35, clearcoat: 0.5 },
    terminal: { color: "#2f8f5b", roughness: 0.5 },
    glass: { color: "#07090c", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 },
    ceramic: { color: "#e9e4d8", roughness: 0.7 },
  };
  const material = new THREE.MeshPhysicalMaterial(specs[name]);
  mats.set(name, material);
  return material;
}

/** Colour a highlighted part's materials gently towards Canary yellow. */
export const HIGHLIGHT = new THREE.Color("#f2c417");
