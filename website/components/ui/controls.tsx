"use client";

import { motion } from "motion/react";
import { useId, useRef, type ReactNode } from "react";

// lang: the language the option's own name is in, so a screen reader says it right.
type Option<T extends string> = { value: T; label: ReactNode; aria?: string; lang?: string };

/** Arrow keys move the choice, as in a native radio group; only the chosen option is a tab stop. */
function useRoving<T extends string>(options: Option<T>[], onChange: (v: T) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (i: number) => (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (i + step + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return { refs, onKeyDown };
}

/** Apple-style segmented control: a pill track with a sliding thumb. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  night = false,
  small = false,
}: {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  night?: boolean;
  small?: boolean;
}) {
  const id = useId();
  const { refs, onKeyDown } = useRoving(options, onChange);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`inline-flex rounded-full p-[3px] ${night ? "bg-white/12" : "bg-black/[0.065]"}`}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        // With nothing chosen yet, the first option is the way in from the keyboard.
        const stop = on || (i === 0 && !options.some((x) => x.value === value));
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.aria}
            lang={o.lang}
            tabIndex={stop ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={onKeyDown(i)}
            className={`relative shrink-0 cursor-pointer rounded-full font-medium transition-colors duration-150 ${
              small ? "h-7 px-3 text-[0.8125rem]" : "h-9 px-4 text-[0.9375rem]"
            } ${on ? (night ? "text-snow" : "text-ink") : night ? "text-snow-2 hover:text-snow" : "text-ink-2 hover:text-ink"}`}
          >
            {on && (
              <motion.span
                layoutId={id}
                aria-hidden
                className={`absolute inset-0 rounded-full ${
                  night ? "bg-white/20" : "bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08),0_2px_8px_rgb(0_0_0/0.06)]"
                }`}
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Round colour chips with a ring on the chosen one. */
export function Swatches<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; hex: string; name: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { refs, onKeyDown } = useRoving(options.map((o) => ({ value: o.value, label: o.name })), onChange);
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap justify-center gap-3.5">
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.name}
            title={o.name}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={onKeyDown(i)}
            className={`hit size-9 cursor-pointer rounded-full transition-[box-shadow,scale] duration-150 active:scale-95 ${
              on
                ? "shadow-[0_0_0_2px_var(--color-mist),0_0_0_4px_var(--color-ink)]"
                : "shadow-[0_0_0_2px_var(--color-mist),0_0_0_3px_rgb(0_0_0/0)] hover:shadow-[0_0_0_2px_var(--color-mist),0_0_0_4px_rgb(0_0_0/0.18)]"
            }`}
          >
            <span
              aria-hidden
              className="block size-full rounded-full border border-black/12 shadow-[inset_0_1px_1px_rgb(255_255_255/0.45),inset_0_-2px_4px_rgb(0_0_0/0.12)]"
              style={{ background: o.hex }}
            />
          </button>
        );
      })}
    </div>
  );
}

export function Pill({ href, children, small = false, className = "" }: { href: string; children: ReactNode; small?: boolean; className?: string }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center justify-center rounded-full bg-canary font-semibold text-ink no-underline transition-[background-color,scale] duration-100 ease-out hover:bg-[oklch(0.86_0.16_92)] active:scale-[0.97] ${
        small ? "hit h-8 px-3.5 text-[0.8125rem]" : "h-12 px-6 text-[1.0625rem]"
      } ${className}`}
    >
      {children}
    </a>
  );
}

export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={`size-[0.85em] ${className}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  );
}

export function MoreLink({ href, children, night = false }: { href: string; children: ReactNode; night?: boolean }) {
  return (
    <a
      href={href}
      className={`group inline-flex items-center gap-1 text-[1.0625rem] font-medium no-underline hover:underline ${
        night ? "text-snow" : "text-ink"
      }`}
    >
      {children}
      <Chevron className="transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
    </a>
  );
}

export function Ref({ n, label }: { n: number; label: string }) {
  return (
    <sup className="ml-0.5 align-super text-[0.55em] font-medium">
      <a
        href={`#source-${n}`}
        aria-label={`${label} ${n}`}
        // The sources sit in a closed <details>; open it so the jump lands on a visible item.
        onClick={() => document.getElementById(`source-${n}`)?.closest("details")?.setAttribute("open", "")}
        className="no-underline opacity-70 hover:opacity-100 hover:underline"
      >
        {n}
      </a>
    </sup>
  );
}
