"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { useNear } from "@/lib/hooks";

// three.js loads only once a scene is near the viewport, so text paints and hydrates first.
const ViewSlot = dynamic(() => import("../three/ViewSlot"), { ssr: false });

/**
 * A rectangle of the page that the shared WebGL canvas draws a scene into.
 * Without WebGL it shows `fallback`; scenes far from the viewport are unmounted.
 */
export function Scene3D({
  gl,
  className = "",
  style,
  label,
  fallback,
  children,
  onElement,
}: {
  gl: boolean | null;
  className?: string;
  style?: CSSProperties;
  label: string;
  fallback: ReactNode;
  children: ReactNode;
  onElement?: (el: HTMLElement) => void;
}) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const near = useNear(el);
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      setEl(node);
      onElement?.(node);
    },
    [onElement],
  );
  if (gl === false) return <>{fallback}</>;
  return (
    <div ref={ref} role="img" aria-label={label} className={`${className.includes("absolute") ? "" : "relative"} ${className}`} style={style}>
      {gl && near && <ViewSlot>{children}</ViewSlot>}
    </div>
  );
}
