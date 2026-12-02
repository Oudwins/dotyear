import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = {
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export const HomeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.8} {...base} {...p}>
    <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" />
  </svg>
);

export const CalendarIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.8} {...base} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
    <circle cx="8.5" cy="14.5" r="1" fill="currentColor" />
    <circle cx="12" cy="14.5" r="1" fill="currentColor" />
  </svg>
);

export const AddIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.8} {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const SettingsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.8} {...base} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const PlusIcon = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={2.6} {...base} {...p}>
    <path d="M8 2v12M2 8h12" />
  </svg>
);

export const ChevronDown = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={2.2} {...base} {...p}>
    <path d="m4 6 4 4 4-4" />
  </svg>
);

export const ChevronLeft = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={2.2} {...base} {...p}>
    <path d="M10 3 5 8l5 5" />
  </svg>
);

export const ChevronRight = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={2.2} {...base} {...p}>
    <path d="m6 3 5 5-5 5" />
  </svg>
);

export const CloseIcon = (p: P) => (
  <svg viewBox="0 0 16 16" strokeWidth={2.2} {...base} {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export const CheckIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={2} {...base} {...p}>
    <path d="M6 12.5l4 4 8-9" />
  </svg>
);

export const GlobeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" strokeWidth={2} {...base} {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4c2.4 2.5 3.4 5.2 3.4 8s-1 5.5-3.4 8c-2.4-2.5-3.4-5.2-3.4-8s1-5.5 3.4-8z" />
  </svg>
);

export const WarnIcon = (p: P) => (
  <svg viewBox="0 0 16 16" {...p}>
    <path d="M8 1.5 15 14H1z" fill="currentColor" />
    <path
      d="M8 6v3.6M8 11.4v.4"
      stroke="#fff"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);
