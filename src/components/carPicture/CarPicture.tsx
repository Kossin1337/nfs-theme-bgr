import { BRAND_ICON_PATHS } from "../../data/brandIcons";
import { BRAND_DISPLAY, brandName } from "../../data/brands";
import type { Car } from "../../data/fleet";
import { thumbOf } from "../../data/thumbs";

import "./CarPicture.scss";

/** Studio shot of the car, or its brand while there is no picture yet. */
const CarPicture = ({ car }: { car: Car }) => {
  const thumb = thumbOf(car.id);
  if (thumb) return <img className="car-picture" src={thumb} alt="" width="640" height="320" loading="lazy" />;
  const icon = BRAND_DISPLAY === "logo" && car.brand in BRAND_ICON_PATHS && BRAND_ICON_PATHS[car.brand as keyof typeof BRAND_ICON_PATHS];
  return (
    <div className="car-picture placeholder">
      {icon ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={icon} />
        </svg>
      ) : (
        <strong aria-hidden="true">{brandName(car.brand)}</strong>
      )}
      <span>Photo coming soon</span>
    </div>
  );
};

export default CarPicture;
