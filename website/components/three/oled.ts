import * as THREE from "three";
import { OLED_H, OLED_W, drawOled, type OledState } from "./oledDraw";

export type { OledState };

/** The air node's screen as a texture; redraws only when the state or blink phase changes. */
export function createOled() {
  const canvas = document.createElement("canvas");
  canvas.width = OLED_W;
  canvas.height = OLED_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  let last = "";
  function draw(state: OledState, inverted: boolean) {
    const key = `${state}:${inverted}`;
    if (key === last) return;
    last = key;
    drawOled(ctx, state, inverted);
    texture.needsUpdate = true;
  }

  return { texture, draw };
}
