import type { CSSProperties } from "react";
import photos from "./photos.json";

const images = import.meta.glob<string>("../../assets/hero/*.{avif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

export type Kind = "desktop" | "phone";

const WIDTHS: Record<Kind, number[]> = { desktop: [1000, 1600, 2200], phone: [720, 1170] };

/** How wide each photo is drawn. Keep in step with .photo in Main.scss and the preloads in index.html. */
export const SIZES: Record<Kind, string> = { desktop: "max(72vw, 138vh)", phone: "max(100vw, 66vh)" };

const srcSet = (kind: Kind, photo: number, format: "avif" | "webp") =>
  WIDTHS[kind].map((w) => `${images[`../../assets/hero/${kind}-${photo}-${w}.${format}`]} ${w}w`).join(", ");

/** Made by tools/hero.mjs. AVIF is 20-40% smaller than WebP here; WebP stays for browsers without it. */
const views = (photo: number, kind: Kind) => ({
  avif: srcSet(kind, photo, "avif"),
  webp: srcSet(kind, photo, "webp"),
  fallback: images[`../../assets/hero/${kind}-${photo}-${WIDTHS[kind][1]}.webp`],
  ratio: photos[photo - 1][kind].ratio,
  lamps: photos[photo - 1][kind].lamps.map(
    ({ x, y, size, color }) => ({ "--x": `${x * 100}%`, "--y": `${y * 100}%`, "--size": `${size * 100}%`, "--color": color }) as CSSProperties
  ),
});

/** A quote is a set-up in small type and the line it leads to, in two halves that each fit a phone. */
const slide = (photo: number, alt: string, setup: string, punch: [string, string], glow = 0) => ({
  id: photo,
  alt,
  setup,
  punch,
  /** How much the lamps go on glowing once the car is lit: 0 for cars that were photographed with them off. */
  glow,
  desktop: views(photo, "desktop"),
  phone: views(photo, "phone"),
});

export type Slide = ReturnType<typeof slide>;

export const SLIDES = [
  slide(1, "White Chevrolet Camaro with its headlights on in a dark garage", "Boys never grow up, their toys just get", ["bigger and", "more expensive"], 0.3),
  slide(2, "Blue Porsche Taycan seen from the front in a dark hall", "Die with", ["memories", "not dreams"]),
  slide(3, "Rear wheel of an orange Lamborghini Huracán at night", "If everything seems under control", ["you’re not going", "fast enough"], 0.3),
  slide(4, "White Porsche 911 GT3 in a dark hangar", "I spent a lot of money on fast cars", ["the rest I just", "squandered"]),
];
