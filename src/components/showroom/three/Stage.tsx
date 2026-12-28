import type { Car } from "../../../data/fleet";
import { Backdrop } from "./Backdrop";
import { Floor } from "./Floor";
import type { CarLook } from "./look";
import { Turntable } from "./Turntable";

export { CarShadow } from "./CarShadow";

export interface StageProps {
  car: Car;
  look: CarLook;
  /** Mirror floor and other costly extras; off on phones and tablets. */
  reflections: boolean;
}

const stillPreferred = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Everything around the car: floor, turntable and backdrop. */
export const Stage = ({ car, reflections }: StageProps) => (
  <>
    <Backdrop />
    <Floor mirror={reflections} car={car} />
    <Turntable still={stillPreferred()} />
  </>
);
