import { type Ref, useImperativeHandle, useRef } from "react";

export interface StageHintHandle {
  /** Puts the label next to a point of the stage, in CSS pixels from its top left corner. */
  moveTo: (x: number, y: number) => void;
}

interface StageHintProps {
  /** What to say; nothing hides the label. */
  text: string | null;
  handle: Ref<StageHintHandle>;
}

/** Small label next to the pointer: tells what a click on that part of the car does. */
const StageHint = ({ text, handle }: StageHintProps) => {
  const label = useRef<HTMLDivElement>(null);
  // Position follows the mouse; writing it directly keeps React out of every mouse move.
  useImperativeHandle(handle, () => ({
    moveTo: (x, y) => {
      const element = label.current;
      const stage = element?.parentElement;
      if (!element || !stage) return;
      // Stay inside the stage: flip to the other side of the pointer near the right edge.
      const flip = x > stage.clientWidth - 190;
      element.style.transform = `translate(${Math.round(x + (flip ? -14 : 14))}px, ${Math.round(Math.max(8, y - 34))}px) translateX(${flip ? "-100%" : "0"})`;
    },
  }));
  return (
    <div className={text ? "stage-hint shown" : "stage-hint"} ref={label} aria-hidden="true">
      {text}
    </div>
  );
};

export default StageHint;
