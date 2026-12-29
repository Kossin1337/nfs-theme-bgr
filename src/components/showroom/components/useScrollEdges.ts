import { type RefObject, useEffect, useState } from "react";

const NONE = { up: false, down: false };

/**
 * Whether a scrolling box has more above or below what it shows: for fading its edges
 * and for letting the keyboard in only when there is something to scroll.
 * Read again on every scroll, when the box or its children change size, and whenever `refresh` changes.
 */
export const useScrollEdges = (box: RefObject<HTMLElement | null>, refresh: unknown) => {
  const [edges, setEdges] = useState(NONE);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const read = () => {
      const up = element.scrollTop > 1;
      const down = element.scrollTop + element.clientHeight < element.scrollHeight - 1;
      setEdges((current) => (current.up === up && current.down === down ? current : { up, down }));
    };
    read();
    element.addEventListener("scroll", read, { passive: true });
    if (typeof ResizeObserver === "undefined") return () => element.removeEventListener("scroll", read);
    const observer = new ResizeObserver(read);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => {
      element.removeEventListener("scroll", read);
      observer.disconnect();
    };
  }, [box, refresh]);

  return edges;
};
