/** Earthquake wording: intensity bands and the gas-supply summary line (pure, unit-tested). */
import type { GasSupply } from "../api/types";

export type Intensity = "light" | "moderate" | "strong" | "severe";

/** Intensity word for a peak ground acceleration in g. */
export function intensityWord(g: number): Intensity {
  if (g < 0.05) return "light";
  if (g < 0.15) return "moderate";
  if (g < 0.3) return "strong";
  return "severe";
}

export interface GasLine {
  key: "gas.closedAll" | "gas.partly" | "gas.open" | "gas.noValves";
  vars: Record<string, number>;
  /** text tone class: still-open gas after a quake needs attention */
  tone: string;
}

/** The gas-supply line of an earthquake card; null when the incident has no gas question. */
export function gasSupplyLine(d: GasSupply): GasLine | null {
  if (!d.applicable) return null;
  const n = d.nodes.length;
  switch (d.state) {
    case "closed":
      return { key: "gas.closedAll", vars: { n }, tone: "" };
    case "partly_closed":
      return { key: "gas.partly", vars: { closed: d.nodes.filter((x) => x.state === "closed").length, n }, tone: "t-attention" };
    case "open":
      return { key: "gas.open", vars: { n }, tone: "t-attention" };
    default:
      return { key: "gas.noValves", vars: {}, tone: "muted" };
  }
}
