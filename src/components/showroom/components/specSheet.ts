import { type Car, SHOWROOM } from "../../../data/fleet";
import { type CarSpecs, SPECS } from "../../../data/specs";
import { type Drive, DRIVE_NAME } from "./DriveIcon";
import { scaled } from "./performance";

export type SpecMetric = "torque" | "weight" | "powerToWeight";

/** Horsepower for every tonne the car weighs. */
export const powerToWeight = (power: number, weight: number) => Math.round((power / weight) * 1000);

/** Electric cars are measured in energy, the rest in fuel. */
export const consumptionUnit = (fuel: CarSpecs["fuel"]) => (fuel === "Electric" ? "kWh/100 km" : "l/100 km");

const READ: Record<SpecMetric, (car: Car, specs: CarSpecs) => number> = {
  torque: (_, specs) => specs.torque,
  // Plainly the mass: a longer bar is a heavier car. What the weight does to the car shows in the next bar.
  weight: (_, specs) => specs.weight,
  powerToWeight: (car, specs) => powerToWeight(car.power, specs.weight),
};

type Sheets = Record<string, CarSpecs | undefined>;

/** A dry weight (no fluids) is not a kerb weight: such a car is neither ranked by weight nor part of the scale. */
const ranked = (metric: SpecMetric, specs: CarSpecs) => metric === "torque" || !specs.dryWeight;

/**
 * Length of a bar of the full spec sheet: the car against every showroom car whose figure is known.
 * Null where the car has no comparable figure: there is nothing to draw.
 */
export const specLevel = (car: Car, metric: SpecMetric, cars: Car[] = SHOWROOM, sheets: Sheets = SPECS) => {
  const own = sheets[car.id];
  if (!own || !ranked(metric, own)) return null;
  const read = READ[metric];
  const others = cars.flatMap((other) => {
    const specs = sheets[other.id];
    return specs && ranked(metric, specs) ? [read(other, specs)] : [];
  });
  // The car itself counts even when it is asked about outside the line-up it is compared with.
  return scaled(read(car, own), [...others, read(car, own)]);
};

export interface SpecBar {
  metric: SpecMetric;
  label: string;
  value: number;
  unit: string;
  level: number;
}

export interface SpecRow {
  label: string;
  /** Said in place of a label that is an abbreviation. */
  spoken?: string;
  /** The whole value as text. */
  value: string;
  /** Set where the value is a measurement: the number counts up, the unit stands still. */
  figure?: { amount: number; decimals: number; unit: string };
  /** Set on the row that names the driven wheels: it gets their picture. */
  drive?: Drive;
}

export interface SpecGroup {
  title: string;
  rows: SpecRow[];
}

const BARS: { metric: SpecMetric; label: string; unit: string }[] = [
  { metric: "torque", label: "Torque", unit: "Nm" },
  { metric: "weight", label: "Weight", unit: "kg" },
  { metric: "powerToWeight", label: "Power to weight", unit: "hp/t" },
];

const measured = (label: string, amount: number, unit: string, decimals = 0): SpecRow => ({
  label,
  value: `${amount.toFixed(decimals)} ${unit}`,
  figure: { amount, decimals, unit },
});

/** Under the open sheet: the figures come from different years and test methods. */
export const SPECS_NOTE = "Figures are the makers' published values for one version; test methods differ between model years.";

/**
 * Everything the panel can say about a car beyond its three headline figures.
 * A car without a spec sheet still has its drive, size and seats; a figure the sheet lacks leaves no row behind,
 * and a group without rows is left out. Figures based on a dry weight are named so and get no bar.
 */
export const sheetOf = (car: Car, cars: Car[] = SHOWROOM, sheets: Sheets = SPECS): { bars: SpecBar[]; groups: SpecGroup[] } => {
  const specs = sheets[car.id];
  const bars = BARS.flatMap((bar) => {
    const level = specLevel(car, bar.metric, cars, sheets);
    return specs && level !== null ? [{ ...bar, value: READ[bar.metric](car, specs), level }] : [];
  });

  const drive: SpecRow = { label: "Drive", value: DRIVE_NAME[car.drive], drive: car.drive };
  const powertrain: SpecRow[] = specs
    ? [
        { label: "Engine", value: specs.engine },
        { label: "Fuel", value: specs.fuel },
        { label: "Gearbox", value: specs.gearbox },
        drive,
        { label: "Launched", value: String(specs.year) },
      ]
    : [drive];

  const body: SpecRow[] = [];
  if (specs?.dryWeight) {
    body.push(measured("Dry weight", specs.weight, "kg"), measured("Power to dry weight", powerToWeight(car.power, specs.weight), "hp/t"));
  }
  body.push({ label: "L × W × H", spoken: "Length, width, height", value: `${car.dimensions.join(" × ")} mm` }, { label: "Seats", value: String(car.seats) });
  if (specs?.boot !== undefined) body.push(measured("Boot", specs.boot, "l"));

  const efficiency: SpecRow[] = [];
  if (specs?.consumption !== undefined) efficiency.push(measured("Consumption", specs.consumption, consumptionUnit(specs.fuel), 1));
  if (specs?.range !== undefined) efficiency.push(measured("Electric range", specs.range, "km"));

  const groups = [
    { title: "Powertrain", rows: powertrain },
    { title: "Body", rows: body },
    { title: "Efficiency", rows: efficiency },
  ].filter(({ rows }) => rows.length > 0);
  return { bars, groups };
};
