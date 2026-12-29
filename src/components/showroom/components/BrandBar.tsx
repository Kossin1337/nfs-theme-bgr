import { useEffect, useRef } from "react";

import { BRAND_ICON_PATHS } from "../../../data/brandIcons";
import { BRAND_DISPLAY, BRANDS, type BrandId } from "../../../data/brands";
import { SHOWROOM } from "../../../data/fleet";

import "./BrandBar.scss";

const SPEED = 42; // px per second
const RESUME_MS = 3500;
/** Share of the ticker's width that fades out at each end. Keep in step with $fade in BrandBar.scss. */
const EDGE = 0.08;

const ICONS: Partial<Record<BrandId, string>> = BRAND_DISPLAY === "logo" ? BRAND_ICON_PATHS : {};
const IN_3D = BRANDS.filter(({ id }) => SHOWROOM.some((car) => car.brand === id));

interface BrandBarProps {
  active: BrandId;
  onSelect: (brand: BrandId) => void;
  /** The pointer or the keyboard is on a brand: a good moment to start loading its first car. */
  onPeek?: (brand: BrandId) => void;
}

/** TV-style ticker: drifts on its own, but it is a normal scroller you can swipe. */
const BrandBar = ({ active, onSelect, onPeek }: BrandBarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const arrived = useRef(false);

  // The brand changed (here, by the arrow keys, from the fleet list): bring it to the middle and hold still a while.
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const first = !arrived.current;
    arrived.current = true;
    const view = bar.getBoundingClientRect();
    const middle = view.left + view.width / 2;
    // Both ends of the ticker fade out: a brand there does not count as in sight.
    const edge = view.width * EDGE;
    const copies = [...bar.querySelectorAll<HTMLElement>(".brand.active")].map((button) => button.getBoundingClientRect());
    if (!copies.length || copies.some((box) => box.left >= view.left + edge && box.right <= view.right - edge)) return;
    // Of the two copies, the nearer one the scroller can actually bring to the middle.
    const reach = bar.scrollWidth - bar.clientWidth;
    const targets = copies.map((box) => bar.scrollLeft + box.left + box.width / 2 - middle).filter((left) => left >= 0 && left <= reach);
    if (!targets.length) return;
    const left = targets.reduce((a, b) => (Math.abs(b - bar.scrollLeft) < Math.abs(a - bar.scrollLeft) ? b : a));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pausedUntil.current = performance.now() + RESUME_MS;
    // On arrival the ticker simply starts there; later it glides.
    bar.scrollTo({ left, behavior: reducedMotion || first ? "auto" : "smooth" });
  }, [active]);

  useEffect(() => {
    const bar = ref.current;
    if (!bar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = performance.now();
    let position = bar.scrollLeft;
    let hovering = false;
    let visible = true;

    const tick = (now: number) => {
      const delta = Math.min(now - last, 100);
      last = now;
      const loop = bar.scrollWidth / 2;
      // Stands still under the mouse and under keyboard focus: a moving target cannot be used.
      if (hovering || now < pausedUntil.current || bar.querySelector(":focus-visible")) {
        position = bar.scrollLeft;
      } else {
        position += (SPEED * delta) / 1000;
        if (position >= loop) position -= loop;
        bar.scrollLeft = position;
      }
      if (visible) frame = requestAnimationFrame(tick);
    };
    const hold = () => (pausedUntil.current = performance.now() + RESUME_MS);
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
            onPointerEnter={() => onPeek?.(id)}
            onFocus={() => onPeek?.(id)}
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
