import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router";

import { brandName } from "../../../data/brands";
import type { Car } from "../../../data/fleet";
import { useCountUp } from "../../../hooks/useCountUp";
import { displayText } from "../../../utils/displayText";
import { priceLabel } from "../../../utils/price";

interface CountProps {
  value: number;
  unit: string;
  decimals?: number;
}

/** A figure that counts to its new value. Screen readers get the finished number only. */
const Count = ({ value, unit, decimals = 0 }: CountProps) => {
  const ref = useCountUp<HTMLSpanElement>(value, decimals);
  return (
    <dd>
      <span aria-hidden="true">
        <span ref={ref} /> {unit}
      </span>
      <span className="visually-hidden">
        {value.toFixed(decimals)} {unit}
      </span>
    </dd>
  );
};

/** Slides away towards where the old car went and in from where the new one comes. With reduced motion only the fade remains. */
const swap = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36, skewX: direction * -6 }),
  center: { opacity: 1, x: 0, skewX: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -36, skewX: direction * 6 }),
};

interface HeadingProps {
  car: Car;
  direction: number;
  className: string;
  /** The panel carries the real heading; the caption over the stage only repeats it for the eye. */
  decorative?: boolean;
}

/** Brand and model name, swapped with a slide when the car changes. */
export const CarHeading = ({ car, direction, className, decorative }: HeadingProps) => (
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
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="car-brand">{brandName(car.brand)}</span>
          {decorative ? <span className="car-name">{displayText(car.name)}</span> : <h3 className="car-name">{displayText(car.name)}</h3>}
        </motion.div>
      </AnimatePresence>
    </div>
);

interface CarInfoProps {
  car: Car;
  /** 1 when the car follows the previous one in the line-up, -1 when it precedes it. */
  direction: number;
  hidden: boolean;
}

/** Name, figures, price and the way to book. */
const CarInfo = ({ car, direction, hidden }: CarInfoProps) => (
  <div className="car-info" data-covers={hidden ? undefined : "left"} inert={hidden}>
    <CarHeading car={car} direction={direction} className="car-title" />
    <dl>
      <div>
        <dt>Power</dt>
        <Count value={car.power} unit="hp" />
      </div>
      <div>
        <dt>0-100 km/h</dt>
        <Count value={car.sprint} unit="s" decimals={1} />
      </div>
      <div>
        <dt>Top speed</dt>
        <Count value={car.topSpeed} unit="km/h" />
      </div>
      <div>
        <dt>Seats / drive</dt>
        <dd>
          <motion.span key={car.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            {car.seats} / {car.drive}
          </motion.span>
        </dd>
      </div>
    </dl>
    <motion.p key={car.id} className="price" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.12 }}>
      {priceLabel(car)}
    </motion.p>
    <Link className="cta" to={`/contact?car=${car.id}`}>
      Request this car
    </Link>
    {/* One calm announcement per car instead of every changing figure. */}
    <p className="visually-hidden" aria-live="polite">
      {brandName(car.brand)} {car.name}, {car.power} horsepower
    </p>
  </div>
);

export default CarInfo;
