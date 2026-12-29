import { motion } from "motion/react";
import { type ReactNode, useId } from "react";

import type { Car } from "../../../data/fleet";
import { MODELS } from "../../../data/models";
import type { CarLook, Finish } from "../three/look";
import { CheckIcon } from "./icons";

import "./Configurator.scss";

const PAINTS = [
  { name: "Racing red", hex: "#c40a12" },
  { name: "Papaya orange", hex: "#ff7300" },
  { name: "Speed yellow", hex: "#f2c300" },
  { name: "Acid green", hex: "#5fb233" },
  { name: "British green", hex: "#0f3d2a" },
  { name: "Miami blue", hex: "#10b4dd" },
  { name: "Deep blue", hex: "#0f2f8a" },
  { name: "Purple", hex: "#4a1f7a" },
  { name: "White", hex: "#eceeef" },
  { name: "Silver", hex: "#8f9599" },
  { name: "Black", hex: "#0b0c0e" },
];
const RIMS = [
  { name: "Silver", hex: "#a9adb1" },
  { name: "Graphite", hex: "#33363a" },
  { name: "Black", hex: "#0a0a0b" },
  { name: "Bronze", hex: "#8a5a2b" },
  { name: "Gold", hex: "#c79a3a" },
];
const CALIPERS = [
  { name: "Red", hex: "#d11220" },
  { name: "Yellow", hex: "#f0c000" },
  { name: "Blue", hex: "#1070e0" },
  { name: "Orange", hex: "#ff7a00" },
  { name: "Black", hex: "#141416" },
];
const FINISHES: Finish[] = ["gloss", "metallic", "satin"];

export type TuningSection = "paint" | "finish" | "rims" | "calipers";

const LABELS: Record<TuningSection, string> = { paint: "Paint", finish: "Finish", rims: "Rims", calipers: "Calipers" };

interface Option {
  name: string;
  hex: string;
}

/** The name of a colour of the palette; anything else came from the colour picker. */
export const colourName = (options: Option[], hex: string) => options.find((option) => option.hex === hex)?.name ?? "Custom";

/** Whether a mark on this colour has to be dark to be seen. */
export const isLight = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 130;
};

/** The options this car's model can actually show. */
export const sectionsOf = (car: Car): TuningSection[] => {
  const fixed = MODELS[car.id]?.fixed ?? [];
  return [
    ...(fixed.includes("paint") ? [] : (["paint", "finish"] as const)),
    ...(fixed.includes("rims") ? [] : (["rims"] as const)),
    ...(fixed.includes("calipers") ? [] : (["calipers"] as const)),
  ];
};

interface ConfiguratorProps {
  car: Car;
  look: CarLook;
  onChange: (change: Partial<CarLook>) => void;
  /** "panel" lists every option; "tabs" shows one at a time, for the small sheet on phones. */
  layout?: "panel" | "tabs";
  /** The option to show (tabs) or to point out (panel). */
  section?: TuningSection;
  onSection?: (section: TuningSection) => void;
  /** Changes whenever the visitor asked for `section` again, e.g. by tapping a wheel. */
  nudge?: number;
}

interface SwatchesProps {
  label: string;
  options: Option[];
  value: string;
  onPick: (hex: string) => void;
  custom?: boolean;
}

const Swatches = ({ label, options, value, onPick, custom }: SwatchesProps) => {
  const picked = !options.some(({ hex }) => hex === value);
  return (
    <div className="row dots">
      {options.map(({ name, hex }) => {
        const chosen = value === hex;
        return (
          <button
            type="button"
            key={name}
            className={chosen ? "swatch active" : "swatch"}
            onClick={() => onPick(hex)}
            aria-label={`${label}: ${name}`}
            aria-pressed={chosen}
            title={name}
          >
            {/* The chosen one is ringed and ticked, so it does not depend on telling the colours apart. */}
            <span className={isLight(hex) ? "dot light" : "dot"} style={{ backgroundColor: hex }}>
              {chosen && <CheckIcon />}
            </span>
          </button>
        );
      })}
      {custom && (
        <label className={picked ? "swatch custom active" : "swatch custom"} title="Any colour">
          <span className="visually-hidden">Custom {label.toLowerCase()} colour</span>
          <span className="dot">{picked && <span className={isLight(value) ? "dot light" : "dot"} style={{ backgroundColor: value }} />}</span>
          <input type="color" value={value} onChange={(event) => onPick(event.target.value)} />
        </label>
      )}
    </div>
  );
};

const Configurator = ({ car, look, onChange, layout = "panel", section, onSection, nudge = 0 }: ConfiguratorProps) => {
  const paints = [{ name: "Original", hex: car.color }, ...PAINTS.filter(({ hex }) => hex !== car.color)];
  const available = sectionsOf(car);
  const uid = useId();
  /** What is on the car now, in words. */
  const chosen: Record<TuningSection, string> = {
    paint: colourName(paints, look.paint),
    finish: look.finish[0].toUpperCase() + look.finish.slice(1),
    rims: colourName(RIMS, look.rims),
    calipers: colourName(CALIPERS, look.calipers),
  };

  const controls: Record<TuningSection, ReactNode> = {
    paint: <Swatches label="Paint" options={paints} value={look.paint} onPick={(paint) => onChange({ paint })} custom />,
    finish: (
      <div className="row segmented">
        {FINISHES.map((finish) => (
          <button
            type="button"
            key={finish}
            className={look.finish === finish ? "active" : undefined}
            onClick={() => onChange({ finish })}
            aria-pressed={look.finish === finish}
          >
            {finish}
          </button>
        ))}
      </div>
    ),
    rims: <Swatches label="Rims" options={RIMS} value={look.rims} onPick={(rims) => onChange({ rims })} />,
    calipers: <Swatches label="Calipers" options={CALIPERS} value={look.calipers} onPick={(calipers) => onChange({ calipers })} />,
  };

  if (layout === "tabs") {
    const open = section && available.includes(section) ? section : available[0];
    return (
      <div className="configurator tabs">
        {/* Plain toggle buttons, not ARIA tabs: the arrow keys already change car in the showroom. */}
        <div className="tablist" role="group" aria-label="Option">
          {available.map((id) => (
            <button type="button" key={id} aria-pressed={id === open} className={id === open ? "active" : undefined} onClick={() => onSection?.(id)}>
              {LABELS[id]}
              {id === open && <motion.i layoutId="tuning-tab" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
            </button>
          ))}
        </div>
        {open && (
          <div className="tabpanel" role="group" aria-label={LABELS[open]}>
            {/* The pressed button already tells screen readers. */}
            <p className="chosen" aria-hidden="true">
              {chosen[open]}
            </p>
            {controls[open]}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="configurator">
      {available.map((id) => (
        <div className="swatches" role="group" aria-labelledby={`${uid}-${id}`} key={id}>
          <div className="swatches-head">
            <span className="legend" id={`${uid}-${id}`}>
              {LABELS[id]}
            </span>
            {/* The three finishes spell out their names themselves. The pressed button tells screen readers. */}
            {id !== "finish" && (
              <span className="chosen" aria-hidden="true">
                {chosen[id]}
              </span>
            )}
          </div>
          {/* A short glow shows where the options for the part that was clicked on the car are. */}
          {id === section && nudge > 0 && (
            <motion.span
              key={nudge}
              className="nudge"
              aria-hidden="true"
              initial={{ opacity: 0.9, scaleX: 0.2 }}
              animate={{ opacity: 0, scaleX: 1 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
            />
          )}
          {controls[id]}
        </div>
      ))}
    </div>
  );
};

export default Configurator;
