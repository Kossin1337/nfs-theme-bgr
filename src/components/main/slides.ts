const images = import.meta.glob<string>("../../assets/hero/*.{avif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

type Kind = "desktop" | "phone";

const WIDTHS: Record<Kind, number[]> = { desktop: [1280, 1920, 2560], phone: [640, 1080] };

const srcSet = (kind: Kind, slide: number, format: "avif" | "webp") =>
  WIDTHS[kind].map((w) => `${images[`../../assets/hero/${kind}-${slide}-${w}.${format}`]} ${w}w`).join(", ");

/** AVIF is 20-40% smaller than WebP here; WebP stays for browsers without it. */
const sources = (kind: Kind, slide: number) => ({ avif: srcSet(kind, slide, "avif"), webp: srcSet(kind, slide, "webp") });

const slide = (id: number, alt: Record<Kind, string>, lines: string[]) => ({
  id,
  lines,
  alt,
  desktop: sources("desktop", id),
  phone: sources("phone", id),
  fallback: images[`../../assets/hero/desktop-${id}-1920.webp`],
});

export type Slide = ReturnType<typeof slide>;

export const SLIDES = [
  slide(1, { desktop: "Blue Porsche Taycan in a dark showroom", phone: "Blue BMW M4 parked by the road" }, [
    "Die with memories",
    "not dreams",
  ]),
  slide(2, { desktop: "White Chevrolet Camaro in a garage", phone: "Row of colourful sports cars" }, [
    "BOYS NEVER GROW UP",
    "THEIR TOYS JUST GET BIGGER",
    "AND MORE EXPENSIVE",
  ]),
  slide(3, { desktop: "Rear wheel of an orange Lamborghini Huracán", phone: "Red leather Porsche interior" }, [
    "IF EVERYTHING SEEMS UNDER CONTROL",
    "YOU'RE NOT GOING FAST ENOUGH",
  ]),
  slide(4, { desktop: "Three classic Porsche 911s", phone: "Black Mercedes-AMG GT at a petrol station at night" }, [
    "I spend a lot of money on women, booze and fast cars",
    "The rest is just squandered",
  ]),
];
