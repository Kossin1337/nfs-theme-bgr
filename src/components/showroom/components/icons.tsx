import type { ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const MinusIcon = () => (
  <Icon>
    <path d="M5 12h14" />
  </Icon>
);

/** Turntable: an arrow going round. */
export const SpinIcon = () => (
  <Icon>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20 4v4.5h-4.5" />
  </Icon>
);

/** Headlamp with its beams. */
export const LightsIcon = () => (
  <Icon>
    <path d="M11 5a7 7 0 0 0 0 14c1.6-1.8 2.4-4.3 2.4-7S12.6 6.8 11 5Z" />
    <path d="M16.5 8H21M17 12h4M16.5 16H21" />
  </Icon>
);

export const ResetIcon = () => (
  <Icon>
    <path d="M4 12a8 8 0 1 0 2.6-5.9" />
    <path d="M4 4v4.5h4.5" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </Icon>
);

export const ExpandIcon = () => (
  <Icon>
    <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
  </Icon>
);

export const ShrinkIcon = () => (
  <Icon>
    <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" />
  </Icon>
);

/** Colour swatches fanned out. */
export const PaletteIcon = () => (
  <Icon>
    <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.7-1.3-2 .2-3.2 1-.8 2.3-.3 3.8-.8A6.5 6.5 0 0 0 21 11c0-4.4-4-8-9-8Z" />
    <circle cx="8" cy="11" r="1" fill="currentColor" stroke="none" />
    <circle cx="11.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="16" cy="9" r="1" fill="currentColor" stroke="none" />
  </Icon>
);

export const ChevronIcon = ({ flip }: { flip?: boolean }) => (
  <Icon>
    <path d={flip ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
  </Icon>
);

/** Points down; turned over by whatever it opens. */
export const CaretIcon = () => (
  <Icon>
    <path d="M6 9.5l6 6 6-6" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
