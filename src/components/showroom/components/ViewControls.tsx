import type { ReactNode } from "react";

import type { ViewName } from "../three/link";
import { ExpandIcon, LightsIcon, MinusIcon, PaletteIcon, PlusIcon, ResetIcon, ShrinkIcon, SpinIcon } from "./icons";

const VIEWS: { id: ViewName; label: string; name: string }[] = [
  { id: "hero", label: "3/4", name: "Three-quarter view" },
  { id: "front", label: "Front", name: "Front view" },
  { id: "side", label: "Side", name: "Side view" },
  { id: "rear", label: "Rear", name: "Rear view" },
  { id: "top", label: "Top", name: "Top view" },
  { id: "wheel", label: "Wheel", name: "Wheel close-up" },
];

interface ToolProps {
  label: string;
  onClick: () => void;
  /** Leave out for plain actions; toggles say whether they are on. */
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

const Tool = ({ label, onClick, pressed, className, children }: ToolProps) => (
  <button
    type="button"
    className={[className, pressed && "active"].filter(Boolean).join(" ") || undefined}
    onClick={onClick}
    aria-label={label}
    aria-pressed={pressed}
    // Shown by the stylesheet as a small label above the icon; quicker and calmer than the browser's own tooltip.
    data-tip={label}
  >
    {children}
  </button>
);

/** A hairline between the kinds of tools: zoom, switches, the rest. */
const Divider = () => <span className="sep" aria-hidden="true" />;

interface ViewControlsProps {
  /** Phones held sideways: the buttons stand along both edges of the stage instead of under it. */
  rails: boolean;
  view: ViewName | null;
  onView: (view: ViewName) => void;
  onZoom: (factor: number) => void;
  onReset: () => void;
  /** Undefined hides the switch: nothing may move for this visitor. */
  spin?: boolean;
  onSpin: () => void;
  /** Undefined when the model has no lamps to switch. */
  lights?: boolean;
  onLights: () => void;
  /** Undefined where there are no panels to hide. */
  immersive?: boolean;
  onImmersive: () => void;
  /** Undefined where the options are always in view, or this car has none. */
  tuning?: boolean;
  onTuning: () => void;
}

/** Camera presets and the switches of the stage. */
const ViewControls = ({ rails, view, onView, onZoom, onReset, spin, onSpin, lights, onLights, immersive, onImmersive, tuning, onTuning }: ViewControlsProps) => (
  <div className="view-controls" data-covers={rails ? undefined : "bottom"}>
    <div className="views" role="group" aria-label="Camera view" data-covers={rails ? "left" : undefined}>
      {VIEWS.map(({ id, label, name }) => (
        <button type="button" key={id} className={view === id ? "active" : undefined} aria-pressed={view === id} aria-label={name} onClick={() => onView(id)}>
          {label}
        </button>
      ))}
    </div>
    <div className="tools" role="group" aria-label="Stage" data-covers={rails ? "right" : undefined}>
      <Tool label="Zoom out" onClick={() => onZoom(1.25)}>
        <MinusIcon />
      </Tool>
      <Tool label="Zoom in" onClick={() => onZoom(0.8)}>
        <PlusIcon />
      </Tool>
      {(spin !== undefined || lights !== undefined) && <Divider />}
      {spin !== undefined && (
        <Tool label="Turntable" pressed={spin} onClick={onSpin}>
          <SpinIcon />
        </Tool>
      )}
      {lights !== undefined && (
        <Tool label="Lights" pressed={lights} onClick={onLights}>
          <LightsIcon />
        </Tool>
      )}
      <Divider />
      <Tool label="Reset view" onClick={onReset}>
        <ResetIcon />
      </Tool>
      {immersive !== undefined && (
        <Tool label={immersive ? "Show details" : "Hide details"} pressed={immersive} onClick={onImmersive}>
          {immersive ? <ShrinkIcon /> : <ExpandIcon />}
        </Tool>
      )}
      {tuning !== undefined && (
        <>
          <Divider />
          <button type="button" className={tuning ? "customise active" : "customise"} aria-expanded={tuning} aria-controls="tuning-sheet" onClick={onTuning}>
            <PaletteIcon />
            <span>Customise</span>
          </button>
        </>
      )}
    </div>
  </div>
);

export default ViewControls;
