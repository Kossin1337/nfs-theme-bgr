import type { BRAND_ICON_PATHS } from "./brandIcons";

export type BrandId = keyof typeof BRAND_ICON_PATHS;

/**
 * "logo" shows manufacturer emblems in the brand bar, "wordmark" shows the names
 * in plain type. Names are the legally safer choice - see README, "Trademarks".
 */
export const BRAND_DISPLAY: "logo" | "wordmark" = "logo";

export const BRANDS: { id: BrandId; name: string }[] = [
  { id: "mercedes", name: "Mercedes-Benz" },
  { id: "bmw", name: "BMW" },
  { id: "porsche", name: "Porsche" },
  { id: "audi", name: "Audi" },
  { id: "ferrari", name: "Ferrari" },
  { id: "lamborghini", name: "Lamborghini" },
  { id: "mclaren", name: "McLaren" },
  { id: "astonmartin", name: "Aston Martin" },
  { id: "bentley", name: "Bentley" },
  { id: "rollsroyce", name: "Rolls-Royce" },
  { id: "maserati", name: "Maserati" },
  { id: "landrover", name: "Land Rover" },
  { id: "toyota", name: "Toyota" },
  { id: "cadillac", name: "Cadillac" },
  { id: "chevrolet", name: "Chevrolet" },
  { id: "nissan", name: "Nissan" },
];

export const brandName = (id: BrandId) => BRANDS.find((b) => b.id === id)?.name ?? id;
