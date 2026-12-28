import { useInView } from "motion/react";
import { lazy, Suspense, useRef } from "react";

import { BRAND_DISPLAY, brandName } from "../../data/brands";
import type { Car } from "../../data/fleet";
import { thumbOf } from "../../data/thumbs";

import "./CarPicture.scss";

// The emblem drawings weigh about 90 kB and sit far down the page, so they are
// fetched when a card that needs one comes near, not with the first download.
const BrandMark = lazy(() => import("./BrandMark"));

const Placeholder = ({ car }: { car: Car }) => {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { once: true, margin: "600px 0px" });
  return (
    <div className="car-picture placeholder" ref={box}>
      {BRAND_DISPLAY !== "logo" ? (
        <strong aria-hidden="true">{brandName(car.brand)}</strong>
      ) : (
        // The empty box holds the emblem's place, so the caption doesn't jump when it arrives.
        <Suspense fallback={<span className="mark-loading" />}>{near ? <BrandMark brand={car.brand} /> : <span className="mark-loading" />}</Suspense>
      )}
      <span>Photo coming soon</span>
    </div>
  );
};

/** Studio shot of the car, or its brand while there is no picture yet. */
const CarPicture = ({ car }: { car: Car }) => {
  const thumb = thumbOf(car.id);
  if (thumb) return <img className="car-picture" src={thumb} alt="" width="640" height="320" loading="lazy" decoding="async" />;
  return <Placeholder car={car} />;
};

export default CarPicture;
