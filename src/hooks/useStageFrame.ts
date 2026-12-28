import { type RefObject, useEffect, useState } from "react";

import type { Frame } from "../components/showroom/three/Rig";

const CLEAR: Frame = { top: 0, right: 0, bottom: 0, left: 0 };
/** Breathing room between the car and whatever covers the stage. */
const MARGIN = 12;

/**
 * How far the elements marked with `data-covers="left|right|top|bottom"` reach over the stage
 * from each side. The 3D camera frames the car in the area that is left.
 * Measured again when the layout changes size and whenever `refresh` changes.
 */
export const useStageFrame = (section: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>, refresh: unknown) => {
  const [frame, setFrame] = useState(CLEAR);

  useEffect(() => {
    const root = section.current;
    const area = stage.current;
    if (!root || !area || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const box = area.getBoundingClientRect();
      const next = { ...CLEAR };
      for (const element of root.querySelectorAll<HTMLElement>("[data-covers]")) {
        const side = element.dataset.covers as keyof Frame;
        const cover = element.getBoundingClientRect();
        const apart = cover.left >= box.right || cover.right <= box.left || cover.top >= box.bottom || cover.bottom <= box.top;
        if (apart || !cover.width || !cover.height) continue;
        const reach = { left: cover.right - box.left, right: box.right - cover.left, top: cover.bottom - box.top, bottom: box.bottom - cover.top }[side];
        // Never give up more than most of the stage, whatever the layout does.
        const limit = (side === "left" || side === "right" ? box.width : box.height) * 0.45;
        next[side] = Math.round(Math.max(next[side], Math.min(reach + MARGIN, limit)));
      }
      setFrame((current) => (Object.entries(next).every(([side, value]) => current[side as keyof Frame] === value) ? current : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(area);
    for (const element of root.querySelectorAll("[data-covers]")) observer.observe(element);
    return () => observer.disconnect();
  }, [section, stage, refresh]);

  return frame;
};
