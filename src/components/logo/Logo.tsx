import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useId } from "react";

import { GAUGE, GAUGE_WIDTH, LETTER_STROKE, NEEDLE, NEEDLE_COLOR, WHEEL, WHEEL_COLORS, WORD, WORD_SLANT, WORD_WIDTH } from "./shapes";

import "./Logo.scss";

/** How far the wheel turns while the page moves by one pixel. */
const DEGREES_PER_PIXEL = 0.4;

const Emblem = () => {
  const id = `wheel-${useId().replace(/\W/g, "")}`;
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const turn = useTransform(scrollY, (y) => y * DEGREES_PER_PIXEL);
  // The wheel has weight: it spins up behind the page and coasts to a stop after it.
  const spin = useSpring(turn, { stiffness: 55, damping: 13 });
  return (
    <svg className="emblem" viewBox="0 0 100 100" aria-hidden="true">
      <linearGradient id={id} x2="1" y2="1">
        <stop stopColor={WHEEL_COLORS[0]} />
        <stop offset="1" stopColor={WHEEL_COLORS[1]} />
      </linearGradient>
      <motion.g style={{ rotate: still ? 0 : spin, transformBox: "view-box", transformOrigin: "50% 50%" }}>
        <path className="emblem-wheel" fill={`url(#${id})`} d={WHEEL} />
      </motion.g>
      <path fill="none" stroke="#fff" strokeWidth={GAUGE_WIDTH} d={GAUGE} />
      <path className="emblem-needle" fill={NEEDLE_COLOR} d={NEEDLE} />
    </svg>
  );
};

/** Emblem and name. The wheel spins as the page scrolls; pointing at the logo revs it. */
const Logo = () => (
  <span className="og-logo">
    <Emblem />
    <svg className="wordmark" viewBox={`0 0 ${WORD_WIDTH} 100`} aria-hidden="true">
      <g transform={WORD_SLANT} fill="none" strokeWidth={LETTER_STROKE} strokeMiterlimit="8">
        {WORD.map(({ x, d, color }) => (
          <path key={x} stroke={color} transform={`translate(${x} 0)`} d={d} />
        ))}
      </g>
    </svg>
  </span>
);

export default Logo;
