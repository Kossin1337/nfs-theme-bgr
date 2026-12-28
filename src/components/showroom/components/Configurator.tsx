import type { Car } from "../../../data/fleet";
import { MODELS } from "../../../data/models";
import type { CarLook, Finish } from "../three/look";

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

interface ConfiguratorProps {
  car: Car;
  look: CarLook;
  onChange: (change: Partial<CarLook>) => void;
}

interface SwatchesProps {
  label: string;
  options: { name: string; hex: string }[];
  value: string;
  onPick: (hex: string) => void;
  custom?: boolean;
}

const Swatches = ({ label, options, value, onPick, custom }: SwatchesProps) => (
  <fieldset className="swatches">
    <legend>{label}</legend>
    <div className="row">
      {options.map(({ name, hex }) => (
        <button
          type="button"
          key={name}
          className={value === hex ? "swatch active" : "swatch"}
          style={{ backgroundColor: hex }}
          onClick={() => onPick(hex)}
          aria-label={`${label}: ${name}`}
          aria-pressed={value === hex}
          title={name}
        />
      ))}
      {custom && (
        <label className="swatch custom" title="Any colour">
          <span className="visually-hidden">Custom {label.toLowerCase()} colour</span>
          <input type="color" value={value} onChange={(event) => onPick(event.target.value)} />
        </label>
      )}
    </div>
  </fieldset>
);

const Configurator = ({ car, look, onChange }: ConfiguratorProps) => {
  const paints = [{ name: "Original", hex: car.color }, ...PAINTS.filter(({ hex }) => hex !== car.color)];
  const fixed = MODELS[car.id]?.fixed ?? [];
  return (
    <div className="configurator">
      {!fixed.includes("paint") && (
        <>
          <Swatches label="Paint" options={paints} value={look.paint} onPick={(paint) => onChange({ paint })} custom />
          <fieldset className="swatches">
            <legend>Finish</legend>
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
          </fieldset>
        </>
      )}
      {!fixed.includes("rims") && <Swatches label="Rims" options={RIMS} value={look.rims} onPick={(rims) => onChange({ rims })} />}
      {!fixed.includes("calipers") && (
        <Swatches label="Calipers" options={CALIPERS} value={look.calipers} onPick={(calipers) => onChange({ calipers })} />
      )}
    </div>
  );
};

export default Configurator;
