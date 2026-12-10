"use client";

import { animate, stagger, useReducedMotion, type DOMKeyframesDefinition } from "motion/react";
import { useEffect, useEffectEvent, type RefObject } from "react";

export type Entrance = {
  /** Selector for the pieces that move, inside the observed element. */
  items: string;
  from: DOMKeyframesDefinition;
  to: DOMKeyframesDefinition;
  duration: number;
  /** Seconds between one piece and the next. */
  gap: number;
};

/** Words that rise out of a blur, one after another. */
export const WORDS: Entrance = {
  items: "[data-w]",
  from: { opacity: 0, y: "0.45em", filter: "blur(10px)" },
  to: { opacity: 1, y: "0em", filter: "blur(0px)" },
  duration: 1.1,
  gap: 0.045,
};

/**
 * Plays an entrance the first time an element scrolls into view.
 * The rendered page is the default: anything already on screen at load, without JS,
 * or under reduced motion stays exactly as rendered.
 */
export function useEntrance(
  ref: RefObject<HTMLElement | null>,
  entrance: Entrance,
  hooks: { arm?: () => void; play?: () => void } = {},
) {
  const reduce = useReducedMotion();
  const arm = useEffectEvent(() => hooks.arm?.());
  const play = useEffectEvent(() => hooks.play?.());
  useEffect(() => {
    const root = ref.current;
    if (!root || reduce) return;
    if (root.getBoundingClientRect().top < window.innerHeight) return;
    const items = root.querySelectorAll<HTMLElement>(entrance.items);
    animate(items, entrance.from, { duration: 0 });
    arm();
    let run: { stop: () => void } | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        run = animate(items, entrance.to, { duration: entrance.duration, delay: stagger(entrance.gap), ease: [0.16, 1, 0.3, 1] });
        play();
      },
      { rootMargin: "0px 0px -22% 0px" },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      run?.stop();
      animate(items, entrance.to, { duration: 0 });
    };
  }, [ref, reduce, entrance]);
}
