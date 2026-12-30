import type { Car } from "../../../data/fleet";
import { Backdrop } from "./Backdrop";
import { Floor } from "./Floor";
import type { StageLink } from "./link";
import type { Frame } from "./Rig";
import { Smoke } from "./Smoke";
import { Turntable } from "./Turntable";

export { CarShadow } from "./CarShadow";

export interface StageProps {
  car: Car;
  /** Mirror floor and other costly extras; off on phones and tablets. */
  reflections: boolean;
  /** Parts of the canvas hidden behind panels and buttons. */
  frame: Frame;
  link: StageLink;
  reducedMotion: boolean;
}

/** Everything around the car: floor, turntable and backdrop. */
export const Stage = ({ car, reflections, frame, link, reducedMotion }: StageProps) => (
  <>
    <Backdrop car={car} frame={frame} link={link} still={reducedMotion} sharp={reflections} />
    <Floor mirror={reflections} car={car} link={link} />
    <Turntable link={link} still={reducedMotion} />
    <Smoke link={link} />
  </>
);
