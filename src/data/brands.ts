import type { BRAND_ICON_PATHS } from "./brandIcons";

/** Brands without an icon always show their name only. */
export type BrandId = keyof typeof BRAND_ICON_PATHS | "pagani" | "gmc";

/**
 * "logo" shows manufacturer emblems in the brand bar, "wordmark" shows the names
 * in plain type. Names are the legally safer choice - see README, "Trademarks".
 */
export const BRAND_DISPLAY: "logo" | "wordmark" = "logo";

export const BRANDS: { id: BrandId; name: string }[] = [
  { id: "lamborghini", name: "Lamborghini" },
  { id: "porsche", name: "Porsche" },
  { id: "mercedes", name: "Mercedes-Benz" },
  { id: "bmw", name: "BMW" },
  { id: "audi", name: "Audi" },
  { id: "ferrari", name: "Ferrari" },
  { id: "mclaren", name: "McLaren" },
  { id: "bugatti", name: "Bugatti" },
  { id: "koenigsegg", name: "Koenigsegg" },
  { id: "pagani", name: "Pagani" },
  { id: "rollsroyce", name: "Rolls-Royce" },
  { id: "bentley", name: "Bentley" },
  { id: "astonmartin", name: "Aston Martin" },
  { id: "maserati", name: "Maserati" },
  { id: "landrover", name: "Land Rover" },
  { id: "toyota", name: "Toyota" },
  { id: "nissan", name: "Nissan" },
  { id: "chevrolet", name: "Chevrolet" },
  { id: "gmc", name: "GMC" },
];

export const brandName = (id: BrandId) => BRANDS.find((b) => b.id === id)?.name ?? id;
