import { type Car, SHOWROOM } from "../../../data/fleet";

export type Metric = "power" | "acceleration" | "topSpeed";

/** The weakest car of the fleet still shows a sliver of a bar rather than nothing. */
export const FLOOR = 0.1;

const VALUES: Record<Metric, (car: Car) => number> = {
  power: (car) => car.power,
  // Quicker is better, and a tenth gained at three seconds is worth more than one at ten:
  // the bar follows the average acceleration, which goes with 1 / time.
  acceleration: (car) => 1 / car.sprint,
  topSpeed: (car) => car.topSpeed,
};

/** Where a figure stands among `all`: `FLOOR` for the lowest of them, 1 for the highest, straight in between. */
export const scaled = (value: number, all: number[]) => {
  const low = Math.min(...all);
  const high = Math.max(...all);
  if (high === low) return 1;
  const share = (value - low) / (high - low);
  return FLOOR + (1 - FLOOR) * Math.min(1, Math.max(0, share));
};

/** How a car compares with the rest of the line-up, for the bars of the spec panel. */
export const levelOf = (car: Car, metric: Metric, cars: Car[] = SHOWROOM) => {
  const read = VALUES[metric];
  return scaled(read(car), cars.map(read));
};

/** Place of a car among its brand's cars in the showroom, counted from one. */
export const placeInBrand = (car: Car, cars: Car[] = SHOWROOM) => {
  const siblings = cars.filter(({ brand }) => brand === car.brand);
  return { place: siblings.findIndex(({ id }) => id === car.id) + 1, of: siblings.length };
};
