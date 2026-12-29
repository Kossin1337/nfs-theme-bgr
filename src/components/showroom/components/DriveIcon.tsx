import type { Car } from "../../../data/fleet";

import "./DriveIcon.scss";

export type Drive = Car["drive"];

/** Which axles turn under power, and whether they can be locked together for rough ground. */
export const DRIVELINE: Record<Drive, { front: boolean; rear: boolean; lock: boolean }> = {
  FWD: { front: true, rear: false, lock: false },
  RWD: { front: false, rear: true, lock: false },
  AWD: { front: true, rear: true, lock: false },
  "4x4": { front: true, rear: true, lock: true },
};

/** The abbreviations spelt out, for the full spec sheet. */
export const DRIVE_NAME: Record<Drive, string> = {
  FWD: "Front-wheel drive",
  RWD: "Rear-wheel drive",
  AWD: "All-wheel drive",
  "4x4": "Four-wheel drive",
};

const lit = (on: boolean) => (on ? "driven" : "idle");

/**
 * A chassis seen from above, nose up: the wheels that drive the car are lit, the others only outlined.
 * Always shown next to the written drive type, so it says nothing to screen readers.
 */
const DriveIcon = ({ drive }: { drive: Drive }) => {
  const { front, rear, lock } = DRIVELINE[drive];
  return (
    <svg
      className="drive-icon"
      data-drive={drive}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* The frame: two axles and what joins them. */}
      <path d="M6.5 6h11M6.5 18h11M12 6v12" />
      <g className={`front ${lit(front)}`}>
        <rect className="wheel" x="2.5" y="2.5" width="4" height="7" rx="1.6" />
        <rect className="wheel" x="17.5" y="2.5" width="4" height="7" rx="1.6" />
      </g>
      <g className={`rear ${lit(rear)}`}>
        <rect className="wheel" x="2.5" y="14.5" width="4" height="7" rx="1.6" />
        <rect className="wheel" x="17.5" y="14.5" width="4" height="7" rx="1.6" />
      </g>
      {lock && <path className="lock driven" d="M12 8.9l3.1 3.1-3.1 3.1L8.9 12Z" />}
    </svg>
  );
};

export default DriveIcon;
