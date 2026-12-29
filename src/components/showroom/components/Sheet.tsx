import { motion, type PanInfo, useDragControls } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";

import { CloseIcon } from "./icons";

interface SheetProps {
  id: string;
  title: string;
  /** Docked to the right edge instead of the bottom: for phones held sideways. */
  side: boolean;
  onClose: () => void;
  /** The slide-in has finished, so the sheet's final place can be measured. */
  onSettled: () => void;
  children: ReactNode;
}

/**
 * A small sheet that stays over the page while the car remains in view and usable above it.
 * Not a modal: the page behind it keeps working. Escape, the close button or a swipe away closes it.
 */
const Sheet = ({ id, title, side, onClose, onSettled, children }: SheetProps) => {
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const away = side ? { x: "105%" } : { y: "105%" };

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  // Once, on opening: take the focus, and hand it back to where it came from on closing.
  useEffect(() => {
    const node = sheet.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => event.key === "Escape" && close.current();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      // Not if the visitor has already moved on to something else.
      const now = document.activeElement;
      if (opener?.isConnected && (!now || now === document.body || node?.contains(now))) opener.focus({ preventScroll: true });
    };
  }, []);

  const dropped = (_: unknown, { offset, velocity }: PanInfo) => {
    const [moved, speed] = side ? [offset.x, velocity.x] : [offset.y, velocity.y];
    if (moved > 70 || speed > 500) onClose();
  };

  return (
    <motion.div
      className={side ? "sheet side" : "sheet"}
      id={id}
      ref={sheet}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      data-covers={side ? "right" : undefined}
      initial={away}
      animate={{ x: 0, y: 0 }}
      exit={away}
      transition={{ type: "spring", stiffness: 380, damping: 36 }}
      onAnimationComplete={onSettled}
      drag={side ? "x" : "y"}
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
      dragElastic={{ top: 0, left: 0, bottom: 0.8, right: 0.8 }}
      onDragEnd={dropped}
    >
      {/* Only the header drags the sheet, so the swatch rows inside can scroll sideways. */}
      <div className="sheet-header" onPointerDown={(event) => drag.start(event)}>
        <span className="grip" aria-hidden="true" />
        <span className="sheet-title">{title}</span>
        <button
          type="button"
          className="sheet-close"
          onClick={onClose}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={`Close ${title.toLowerCase()}`}
        >
          <CloseIcon />
        </button>
      </div>
      {children}
    </motion.div>
  );
};

export default Sheet;
