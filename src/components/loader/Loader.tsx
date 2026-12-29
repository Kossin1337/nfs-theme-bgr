import { type CSSProperties, useState } from "react";

import { DRIFT_HTML } from "./markup";

import "./Loader.scss";

interface LoaderProps {
  label?: string;
  /** A small one, for a button or a caption. */
  compact?: boolean;
  /** Loading is over: the car drives off. Keep the loader mounted for LEAVE_MS (see useDeparture). */
  leaving?: boolean;
}

/** A car drifting in circles until whatever it waits for has arrived. */
const Loader = ({ label = "Loading", compact = false, leaving = false }: LoaderProps) => {
  // Every loader runs on the page's clock, so one that replaces another carries on with the same lap.
  const [clock] = useState(() => `${-Math.round(performance.now())}ms`);
  const classes = ["loader", compact && "compact", leaving && "leaving"].filter(Boolean).join(" ");
  return (
    <div className={classes} role={leaving ? undefined : "status"} aria-label={leaving ? undefined : label} aria-hidden={leaving || undefined}>
      <div className="drift" style={{ "--t": clock } as CSSProperties} dangerouslySetInnerHTML={{ __html: DRIFT_HTML }} />
    </div>
  );
};

export default Loader;
