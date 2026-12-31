import { useInView } from "motion/react";
import { type ElementType, type ReactNode, useRef } from "react";

import "./Reveal.scss";

interface SeenProps {
  as?: ElementType;
  className?: string;
  /** How much of it must be on screen. */
  amount?: number;
  children: ReactNode;
  [attribute: string]: unknown;
}

/** Gets the class "seen" once it has come into view; the styles of each section decide what happens then. */
export const Seen = ({ as: Tag = "div", className = "", amount = 0.35, children, ...rest }: SeenProps) => {
  const box = useRef<HTMLElement>(null);
  const seen = useInView(box, { once: true, amount });
  return (
    <Tag ref={box} className={`${className}${seen ? " seen" : ""}`.trim() || undefined} {...rest}>
      {children}
    </Tag>
  );
};

/** A section's heading, uncovered along the slant of its letters like the lines on the first screen. */
export const Title = ({ as = "h2", className, children }: { as?: "h1" | "h2"; className: string; children: ReactNode }) => (
  <Seen as={as} className="title-line">
    <span className={className}>{children}</span>
  </Seen>
);
