import { motion } from "motion/react";
import { useEffect, useRef } from "react";

import { brandName } from "../../../data/brands";
import type { Car } from "../../../data/fleet";
import { thumbOf } from "../../../data/thumbs";
import { stepFrom } from "../order";
import { ChevronIcon } from "./icons";

interface CarStripProps {
  cars: Car[];
  active: Car;
  onSelect: (car: Car) => void;
  /** One car on (1) or back (-1) through the whole line-up, across brands. */
  onStep: (step: 1 | -1) => void;
  /** The pointer or the keyboard is on a car: a good moment to start loading it. */
  onPeek?: (car: Car) => void;
}

const list = { shown: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 14 }, shown: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } } };

/** The chosen brand's cars. A plain scroller: swipe it on a phone, tab through it on a keyboard. */
const CarStrip = ({ cars, active, onSelect, onStep, onPeek }: CarStripProps) => {
  const strip = useRef<HTMLUListElement>(null);

  // Keep the chosen car visible in the strip without moving the page.
  useEffect(() => {
    const scroller = strip.current;
    const chip = scroller?.querySelector<HTMLElement>(".active");
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (scroller && chip) scroller.scrollTo({ left: chip.offsetLeft - (scroller.clientWidth - chip.clientWidth) / 2, behavior });
  }, [active.id]);

  return (
    <div className="car-picker">
      <button type="button" className="car-step" onClick={() => onStep(-1)} onPointerEnter={() => onPeek?.(stepFrom(active, -1))} aria-label="Previous car">
        <ChevronIcon />
      </button>
      {/* A new brand deals its cars in one after another. */}
      <motion.ul className="car-strip" ref={strip} key={active.brand} aria-label={`${brandName(active.brand)} cars`} variants={list} initial="hidden" animate="shown">
      {cars.map((car) => {
        const chosen = car.id === active.id;
        return (
          <motion.li key={car.id} variants={item}>
            <button
              type="button"
              className={chosen ? "car-chip active" : "car-chip"}
              aria-pressed={chosen}
              onClick={() => onSelect(car)}
              onPointerEnter={() => onPeek?.(car)}
              onFocus={() => onPeek?.(car)}
            >
              <img src={thumbOf(car.id)} alt="" width="320" height="160" loading="lazy" />
              <span>{car.name}</span>
              {/* One marker that slides from chip to chip. */}
              {chosen && <motion.i className="marker" layoutId="car-chip-marker" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            </button>
          </motion.li>
        );
      })}
      </motion.ul>
      <button type="button" className="car-step" onClick={() => onStep(1)} onPointerEnter={() => onPeek?.(stepFrom(active, 1))} aria-label="Next car">
        <ChevronIcon flip />
      </button>
    </div>
  );
};

export default CarStrip;
