"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

let webgl: boolean | undefined;
function detectWebGL() {
  if (webgl === undefined) {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      webgl = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noSubscribe = () => () => {};

/** null while rendering on the server, then whether this browser can draw WebGL. */
export function useWebGL(): boolean | null {
  return useSyncExternalStore(noSubscribe, detectWebGL, () => null);
}

/** True while `el` is within half a screen of the viewport, so offscreen 3D scenes do no work. */
export function useNear(el: Element | null) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [el]);
  return near;
}
