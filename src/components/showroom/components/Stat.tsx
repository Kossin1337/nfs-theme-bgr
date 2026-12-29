import { motion } from "motion/react";

import { useCountUp } from "../../../hooks/useCountUp";

const EASE = [0.16, 1, 0.3, 1] as const;

interface StatProps {
  label: string;
  value: number;
  unit: string;
  decimals?: number;
  /** How the figure compares with the rest of the fleet, 0 to 1: the length of the bar. */
  level: number;
  /** False until the figure has been seen: number and bar wait at nought, then run up. */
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

export default Stat;
