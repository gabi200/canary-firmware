/* Scroll stories: how many steps each has and which step a scroll position is in. Shared by DOM and 3D. */
export const AIR_STEPS = ["intro", "co", "gas", "pm", "radar", "assemble", "wake", "alarm"] as const;
export const WATER_STEPS = ["leak", "shut", "latched"] as const;

export function stepOf(progress: number, count: number) {
  const x = Math.min(count - 1e-4, Math.max(0, progress * count));
  const step = Math.floor(x);
  return { step, local: x - step };
}
