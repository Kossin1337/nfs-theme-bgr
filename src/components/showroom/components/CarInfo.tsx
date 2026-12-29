import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef } from "react";
import { Link } from "react-router";

import { brandName } from "../../../data/brands";
import type { Car } from "../../../data/fleet";
import { useCountUp } from "../../../hooks/useCountUp";
import { displayText } from "../../../utils/displayText";
import { priceLabel } from "../../../utils/price";
import { levelOf, type Metric, placeInBrand } from "./performance";

const EASE = [0.16, 1, 0.3, 1] as const;

interface StatProps {
  label: string;
  value: number;
  unit: string;
  decimals?: number;
  /** How the figure compares with the rest of the fleet, 0 to 1: the length of the bar. */
  level: number;
  /** False until the panel has been seen: figure and bar wait at nought, then run up. */
  awake: boolean;
}

/**
 * A figure that counts to its new value over a bar that slides to its new length.
 * Screen readers get the finished number only; the bar says nothing the number doesn't.
 */
const Stat = ({ label, value, unit, decimals = 0, level, awake }: StatProps) => {
  const ref = useCountUp<HTMLSpanElement>(awake ? value : 0, decimals);
  const reach = awake ? level : 0;
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>
        <span className="figure" aria-hidden="true">
          <span ref={ref} /> <small>{unit}</small>
        </span>
        <span className="visually-hidden">
          {value.toFixed(decimals)} {unit}
        </span>
        <span className="bar" aria-hidden="true">
          {/* Slides rather than stretches, so the bright tip keeps its shape. */}
          <motion.i initial={false} animate={{ x: `${((reach - 1) * 100).toFixed(2)}%` }} transition={{ duration: 0.9, ease: EASE }} />
        </span>
      </dd>
    </div>
  );
};

const STATS: { metric: Metric; label: string; unit: string; decimals?: number; value: (car: Car) => number }[] = [
  { metric: "power", label: "Power", unit: "hp", value: (car) => car.power },
  { metric: "acceleration", label: "0-100 km/h", unit: "s", decimals: 1, value: (car) => car.sprint },
  { metric: "topSpeed", label: "Top speed", unit: "km/h", value: (car) => car.topSpeed },
];

/** Slides away towards where the old car went and in from where the new one comes. With reduced motion only the fade remains. */
const swap = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36, skewX: direction * -6 }),
  center: { opacity: 1, x: 0, skewX: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -36, skewX: direction * 6 }),
};

const LONG_NAME = 18;
const twoDigits = (count: number) => String(count).padStart(2, "0");

interface HeadingProps {
  car: Car;
  direction: number;
  className: string;
  /** The panel carries the real heading; the caption over the stage only repeats it for the eye. */
  decorative?: boolean;
}

/** Brand, place in the brand's line-up and model name, swapped with a slide when the car changes. */
export const CarHeading = ({ car, direction, className, decorative }: HeadingProps) => {
  const { place, of } = placeInBrand(car);
  // Names that would run to three lines in the panel are set a size smaller.
  const naming = car.name.length > LONG_NAME ? "car-name long" : "car-name";
  return (
    <div className={className} aria-hidden={decorative}>
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.div
          key={car.id}
          className="car-heading"
          custom={direction}
          variants={swap}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.38, ease: EASE }}
        >
          <div className="car-kicker">
            <span className="car-brand">{brandName(car.brand)}</span>
            {of > 1 && (
              <>
                <span className="car-index" aria-hidden="true">
                  <b>{twoDigits(place)}</b>
                  <span>/ {twoDigits(of)}</span>
                </span>
                <span className="visually-hidden">
                  , {place} of {of}
                </span>
              </>
            )}
          </div>
          {decorative ? <span className={naming}>{displayText(car.name)}</span> : <h3 className={naming}>{displayText(car.name)}</h3>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

interface CarInfoProps {
  car: Car;
  /** 1 when the car follows the previous one in the line-up, -1 when it precedes it. */
  direction: number;
  hidden: boolean;
}

/** Name, figures, price and the way to book. */
const CarInfo = ({ car, direction, hidden }: CarInfoProps) => {
  const panel = useRef<HTMLDivElement>(null);
  // The one entrance of the panel: its figures run up when it is first scrolled into view.
  const seen = useInView(panel, { once: true, amount: 0.35 });
  return (
    <div className="car-info" ref={panel} data-covers={hidden ? undefined : "left"} inert={hidden}>
      <CarHeading car={car} direction={direction} className="car-title" />
      <motion.ul key={car.id} className="car-meta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.08 }}>
        <li>{car.category}</li>
        <li>{car.seats === 1 ? "1 seat" : `${car.seats} seats`}</li>
        <li>{car.drive}</li>
      </motion.ul>
      <dl className="car-stats">
        {STATS.map(({ metric, label, unit, decimals, value }) => (
          <Stat key={metric} label={label} value={value(car)} unit={unit} decimals={decimals} level={levelOf(car, metric)} awake={seen} />
        ))}
      </dl>
      <div className="car-order">
        <motion.p key={car.id} className="price" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.12 }}>
          {priceLabel(car)}
        </motion.p>
        <Link className="cta" to={`/contact?car=${car.id}`}>
          Request this car
        </Link>
      </div>
    </div>
  );
};

export default CarInfo;
