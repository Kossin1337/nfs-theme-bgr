import { useEffect, useRef } from "react";

import { BRAND_ICON_PATHS } from "../../../data/brandIcons";
import { BRAND_DISPLAY, BRANDS, type BrandId } from "../../../data/brands";
import { SHOWROOM } from "../../../data/fleet";

import "./BrandBar.scss";

const SPEED = 42; // px per second
const RESUME_MS = 3500;

const ICONS: Partial<Record<BrandId, string>> = BRAND_DISPLAY === "logo" ? BRAND_ICON_PATHS : {};
const IN_3D = BRANDS.filter(({ id }) => SHOWROOM.some((car) => car.brand === id));

interface BrandBarProps {
  active: BrandId;
  onSelect: (brand: BrandId) => void;
}

/** TV-style ticker: drifts on its own, but it is a normal scroller you can swipe. */
const BrandBar = ({ active, onSelect }: BrandBarProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = ref.current;
    if (!bar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = performance.now();
    let position = bar.scrollLeft;
    let pausedUntil = 0;
    let hovering = false;
    let visible = true;

    const tick = (now: number) => {
      const delta = Math.min(now - last, 100);
      last = now;
      const loop = bar.scrollWidth / 2;
      if (hovering || now < pausedUntil) {
        position = bar.scrollLeft;
      } else {
        position += (SPEED * delta) / 1000;
        if (position >= loop) position -= loop;
        bar.scrollLeft = position;
      }
      if (visible) frame = requestAnimationFrame(tick);
    };
    const hold = () => (pausedUntil = performance.now() + RESUME_MS);
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && (hovering = true);
    const leave = () => (hovering = false);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(bar);
    for (const type of ["pointerdown", "touchmove", "wheel", "focusin"]) bar.addEventListener(type, hold, { passive: true });
    bar.addEventListener("pointerenter", enter);
    bar.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const type of ["pointerdown", "touchmove", "wheel", "focusin"]) bar.removeEventListener(type, hold);
      bar.removeEventListener("pointerenter", enter);
      bar.removeEventListener("pointerleave", leave);
    };
  }, []);

  // The list is rendered twice so the loop has no visible seam.
  const list = (copy: boolean) => (
    <ul aria-hidden={copy}>
      {IN_3D.map(({ id, name }) => (
        <li key={id}>
          <button
            type="button"
            className={id === active ? "brand active" : "brand"}
            onClick={() => onSelect(id)}
            aria-label={name}
            aria-pressed={id === active}
            tabIndex={copy ? -1 : 0}
          >
            {ICONS[id] && (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[id]} />
              </svg>
            )}
            <span>{name}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="brand-bar" ref={ref} role="group" aria-label="Brands">
      {list(false)}
      {list(true)}
    </div>
  );
};

export default BrandBar;
