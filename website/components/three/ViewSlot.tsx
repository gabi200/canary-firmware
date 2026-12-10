"use client";

import { View } from "@react-three/drei";
import type { ReactNode } from "react";

/** Fills its parent; the shared canvas draws `children` into this rectangle. */
export default function ViewSlot({ children }: { children: ReactNode }) {
  return <View className="absolute inset-0">{children}</View>;
}
