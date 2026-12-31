import { type RefObject, useLayoutEffect } from "react";

/** Puts the bar under the menu entry with this address (--x and --w on the list); without one the bar folds away. */
export const useNavMark = (list: RefObject<HTMLElement | null>, to: string | undefined) => {
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const place = () => {
      const word = to && box.querySelector<HTMLElement>(`[data-to="${to}"]`);
      box.style.setProperty("--on", word ? "1" : "0");
      if (!word) return;
      box.style.setProperty("--x", `${word.offsetLeft}px`);
      box.style.setProperty("--w", `${word.offsetWidth}`);
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    // The words change width when their font arrives.
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [list, to]);
};
