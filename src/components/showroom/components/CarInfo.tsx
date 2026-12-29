import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";

import { brandName } from "../../../data/brands";
import type { Car } from "../../../data/fleet";
import { displayText } from "../../../utils/displayText";
import { priceLabel } from "../../../utils/price";
import DriveIcon from "./DriveIcon";
import { CaretIcon } from "./icons";
import { levelOf, type Metric, placeInBrand } from "./performance";
import Specs from "./Specs";
import Stat from "./Stat";
import { useScrollEdges } from "./useScrollEdges";

const EASE = [0.16, 1, 0.3, 1] as const;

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

/** Seconds the spec sheet takes to open or close. Keep in step with $sheet-time in Specs.scss. */
const OPENING = 0.45;

/** Name, figures, price and the way to book. The rest of the spec sheet opens under the three headline figures. */
const CarInfo = ({ car, direction, hidden }: CarInfoProps) => {
  const panel = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  // The one entrance of the panel: its figures run up when it is first scrolled into view.
  const seen = useInView(panel, { once: true, amount: 0.35 });
  // Stays open from car to car: whoever compares cars keeps looking at the same rows.
  const [open, setOpen] = useState(false);
  /** The sheet is on its way out: the panel keeps its open layout until it is gone. */
  const [closing, setClosing] = useState(false);
  const sheetId = useId();
  const reducedMotion = useReducedMotion();
  // Beside the stage the panel cannot grow past the car picker: there the sheet scrolls inside it.
  const more = useScrollEdges(sheet, `${open}${car.id}`);
  const scrolls = more.up || more.down;

  const flip = () => {
    setClosing(open);
    setOpen(!open);
  };

  const classes = ["car-info", (open || closing) && "specs-open", closing && "specs-closing", more.up && "more-up", more.down && "more-down"]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes} ref={panel} data-covers={hidden ? undefined : "left"} inert={hidden}>
      <CarHeading car={car} direction={direction} className="car-title" />
      <motion.ul key={car.id} className="car-meta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.08 }}>
        <li>{car.category}</li>
        <li>{car.seats === 1 ? "1 seat" : `${car.seats} seats`}</li>
        <li>
          <DriveIcon drive={car.drive} />
          {car.drive}
        </li>
      </motion.ul>
      <div className="car-figures">
        {/* Where the open sheet has to scroll, these three close up into one row to make room for it. */}
        <div className="car-headline">
          <dl className="car-stats">
            {STATS.map(({ metric, label, unit, decimals, value }) => (
              <Stat key={metric} label={label} value={value(car)} unit={unit} decimals={decimals} level={levelOf(car, metric)} awake={seen} />
            ))}
          </dl>
        </div>
        <button type="button" className="specs-toggle" aria-expanded={open} aria-controls={open ? sheetId : undefined} onClick={flip}>
          All specs
          <CaretIcon />
        </button>
        <AnimatePresence initial={false} onExitComplete={() => setClosing(false)}>
          {open && (
            <motion.div
              className="car-specs"
              id={sheetId}
              ref={sheet}
              role="group"
              aria-label="All specs"
              // A focus stop only while there is something to scroll, so the keyboard can reach the rows below.
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={scrolls ? 0 : undefined}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : OPENING, ease: EASE }}
            >
              <Specs car={car} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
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
