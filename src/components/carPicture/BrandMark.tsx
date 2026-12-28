import { BRAND_ICON_PATHS } from "../../data/brandIcons";
import { type BrandId, brandName } from "../../data/brands";

/** Brand emblem for a car without a picture, or the brand's name where we have no emblem drawing. */
const BrandMark = ({ brand }: { brand: BrandId }) => {
  if (!(brand in BRAND_ICON_PATHS)) return <strong aria-hidden="true">{brandName(brand)}</strong>;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={BRAND_ICON_PATHS[brand as keyof typeof BRAND_ICON_PATHS]} />
    </svg>
  );
};

export default BrandMark;
