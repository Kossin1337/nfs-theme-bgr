const images = import.meta.glob<string>("../../assets/hero/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

const srcSet = (kind: "desktop" | "phone", slide: number, widths: number[]) =>
  widths.map((w) => `${images[`../../assets/hero/${kind}-${slide}-${w}.webp`]} ${w}w`).join(", ");

const slide = (id: number, alt: { desktop: string; phone: string }, lines: string[]) => ({
  id,
  lines,
  alt,
  desktop: srcSet("desktop", id, [1280, 1920, 2560]),
  phone: srcSet("phone", id, [640, 1080]),
  fallback: images[`../../assets/hero/desktop-${id}-1920.webp`],
});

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
