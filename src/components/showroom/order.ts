import { type Car, SHOWROOM } from "../../data/fleet";

const indexOf = (car: Car) => SHOWROOM.findIndex(({ id }) => id === car.id);

/** The car a number of places further along the showroom line-up, wrapping round at the ends. */
export const stepFrom = (car: Car, step: number) => SHOWROOM[(indexOf(car) + step + SHOWROOM.length) % SHOWROOM.length];

/** 1 when `to` comes after `from` in the line-up, -1 when before. Stepping over either end counts as one step. */
export const directionBetween = (from: Car, to: Car): -1 | 0 | 1 => {
  const diff = indexOf(to) - indexOf(from);
  if (diff === 0) return 0;
  const wrapped = Math.abs(diff) === SHOWROOM.length - 1;
  return diff > 0 !== wrapped ? 1 : -1;
};
