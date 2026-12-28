import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";

/**
 * Text that counts from the number it showed last to the new one. It is written straight
 * into the element, so nothing re-renders sixty times a second. Hide the element from screen
 * readers and give them the final value separately.
 */
export const useCountUp = <T extends HTMLElement>(value: number, decimals = 0, seconds = 0.8) => {
  const ref = useRef<T>(null);
  const shown = useRef(value);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const write = (current: number) => {
      shown.current = current;
      element.textContent = current.toFixed(decimals);
    };
    if (reducedMotion || shown.current === value) return write(value);
    write(shown.current);
    const controls = animate(shown.current, value, { duration: seconds, ease: [0.16, 1, 0.3, 1], onUpdate: write });
    return () => controls.stop();
  }, [value, decimals, seconds, reducedMotion]);

  return ref;
};
