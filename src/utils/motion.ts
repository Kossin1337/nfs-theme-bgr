import type { Variants } from "motion/react";

export const navVariants: Variants = {
  hidden: { opacity: 0, y: -80, transition: { type: "spring", stiffness: 300, damping: 140 } },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 150, delay: 1 } },
};

export const navMobileVariants: Variants = {
  hidden: { opacity: 0, y: "-100vh", transition: { type: "spring", stiffness: 75, damping: 60 } },
  visible: { opacity: 1, y: 20, transition: { type: "spring", stiffness: 50 } },
};

type Direction = "left" | "right" | "up" | "down";

export const fadeIn = (
  direction: Direction,
  type: "tween" | "spring",
  delay: number,
  duration: number
): Variants => ({
  hidden: {
    x: direction === "left" ? 100 : direction === "right" ? -100 : 0,
    y: direction === "up" ? 100 : direction === "down" ? -100 : 0,
    opacity: 0,
  },
  visible: { x: 0, y: 0, opacity: 1, transition: { type, delay, duration, ease: "easeOut" } },
});

export const footerVariants: Variants = {
  hidden: { opacity: 0, y: "120%", transition: { type: "spring", stiffness: 120, damping: 50 } },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 120, delay: 0 } },
};
