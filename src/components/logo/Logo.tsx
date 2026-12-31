import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useId } from "react";

import { GAUGE, GAUGE_WIDTH, LETTER_STROKE, NEEDLE, NEEDLE_COLOR, TYRE, TYRE_COLORS, WORD, WORD_SLANT, WORD_WIDTH } from "./shapes";

import "./Logo.scss";

/** Roughly how far a tyre of the menu bar's size turns on a pixel of road, slowed down to be calm. */
const DEGREES_PER_PIXEL = 0.4;

const Emblem = () => {
  const id = `tyre-${useId().replace(/\W/g, "")}`;
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const turn = useTransform(scrollY, (y) => y * DEGREES_PER_PIXEL);
  return (
    <svg className="emblem" viewBox="0 0 100 100" aria-hidden="true">
      <linearGradient id={id} x2="1" y2=".6">
        <stop stopColor={TYRE_COLORS[0]} />
        <stop offset="1" stopColor={TYRE_COLORS[1]} />
      </linearGradient>
      <motion.g style={{ rotate: still ? 0 : turn, transformBox: "view-box", transformOrigin: "50% 50%" }}>
        <path className="emblem-tyre" fill={`url(#${id})`} d={TYRE} />
      </motion.g>
      <path fill="none" stroke="#fff" strokeWidth={GAUGE_WIDTH} d={GAUGE} />
      <path className="emblem-needle" fill={NEEDLE_COLOR} d={NEEDLE} />
    </svg>
  );
};

/** Emblem and name. The tyre rolls along as the page scrolls; pointing at the logo revs it. */
const Logo = () => (
  <span className="og-logo">
    <Emblem />
    <svg className="wordmark" viewBox={`0 0 ${WORD_WIDTH} 100`} aria-hidden="true">
      <g transform={WORD_SLANT} fill="none" stroke="currentColor" strokeWidth={LETTER_STROKE} strokeMiterlimit="8">
        {WORD.map(({ x, d }) => (
          <path key={x} transform={`translate(${x} 0)`} d={d} />
        ))}
      </g>
    </svg>
  </span>
);

export default Logo;
