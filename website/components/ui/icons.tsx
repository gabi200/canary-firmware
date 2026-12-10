import type { ReactNode, SVGProps } from "react";

/*
 * One line-icon set on a 24 grid, 2 px round strokes (it sits beside semibold titles).
 * Paths follow the Lucide set (ISC licence); the valve and relay are drawn for Canary.
 */
function Icon({ children, ...rest }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...rest}
    >
      {children}
    </svg>
  );
}

type P = SVGProps<SVGSVGElement>;

export const DropletIcon = (p: P) => (
  <Icon {...p}>
    <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />
  </Icon>
);

export const ChipIcon = (p: P) => (
  <Icon {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <rect x="9" y="9" width="6" height="6" rx="1" />
    <path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2" />
  </Icon>
);

/** A switch: the knob is a separate node so a caller can slide it. */
export const SwitchIcon = ({ knob, ...p }: P & { knob?: ReactNode }) => (
  <Icon {...p}>
    <rect x="2" y="6" width="20" height="12" rx="6" />
    {knob ?? <circle cx="8" cy="12" r="3" />}
  </Icon>
);

/** A quarter-turn valve on a pipe: the lever is a separate node so a caller can swing it shut. */
export const ValveIcon = ({ lever, ...p }: P & { lever?: ReactNode }) => (
  <Icon {...p}>
    <path d="M2 17h4M18 17h4M6 14v6M18 14v6" />
    <path d="M6 14l12 6v-6L6 20z" />
    <path d="M12 17V9" />
    {lever ?? <path d="M12 9h6" />}
  </Icon>
);

export const BellIcon = (p: P) => (
  <Icon {...p}>
    <path d="M10.3 21a2 2 0 0 0 3.4 0" />
    <path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3" />
    <path d="M4 2C2.8 3.7 2 5.7 2 8M22 8c0-2.3-.8-4.3-2-6" />
  </Icon>
);

export const RadioIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5M19.1 4.9C23 8.8 23 15.1 19.1 19" />
    <circle cx="12" cy="12" r="2" />
  </Icon>
);

export const ServerIcon = (p: P) => (
  <Icon {...p}>
    <rect x="2" y="2" width="20" height="8" rx="2" />
    <rect x="2" y="14" width="20" height="8" rx="2" />
    <path d="M6 6h.01M6 18h.01" />
  </Icon>
);

export const BoxOpenIcon = (p: P) => (
  <Icon {...p}>
    <path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M4.5 6.5 19 3l.6 2.7L5 9.2z" />
  </Icon>
);
