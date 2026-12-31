import { useInView } from "motion/react";
import { type CSSProperties, useRef } from "react";

import { WORD, WORD_SLANT, WORD_WIDTH } from "./shapes";

import "./NeonSign.scss";

/** The name as the neon sign over the garage door. Its tubes catch one after the other when it comes into view. */
const NeonSign = () => {
  const sign = useRef<SVGSVGElement>(null);
  const seen = useInView(sign, { once: true, amount: 0.6 });
  return (
    <svg ref={sign} className={seen ? "neon-sign seen" : "neon-sign"} viewBox={`-20 -20 ${WORD_WIDTH + 40} 140`} aria-hidden="true">
      <g transform={WORD_SLANT} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {WORD.map(({ x, d }, i) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path className="tube" d={d} />
            <g className="light" style={{ "--i": i } as CSSProperties}>
              <path className="halo" d={d} />
              <path className="halo near" d={d} />
              <path className="gas" d={d} />
              <path className="core" d={d} />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
};

export default NeonSign;
