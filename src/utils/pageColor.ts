/**
 * The page is black with a hint of the car in the showroom: the background leans a touch towards the
 * colour of its paint, and a slightly lighter shade makes soft glows. The styles read it from the CSS variables
 * --page and --glow, the 3D stage (which melts into the page) from `pageNow`. Both are written in the
 * same frame, so the edge between them never shows.
 */

export type Rgb = [number, number, number];

const toRgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb;
export const toHex = (rgb: Rgb) => `#${rgb.map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("")}`;

const fromHsl = (hue: number, saturation: number, lightness: number) =>
  [0, 8, 4].map((n) => {
    const k = (n + hue / 30) % 12;
    return lightness - saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  }) as Rgb;

/** Hue of the shade behind white, silver, grey and black cars: the last warmth of a dead fire. */
const NEUTRAL_HUE = 20;

/** Dark yellow and orange look like mud: they lean towards ember instead, the way a yellow lamp dims. */
const dimmed = (hue: number) => (hue < 18 || hue > 100 ? hue : hue < 70 ? 18 + (hue - 18) * 0.35 : 36.2 + (hue - 70) * 2.127);

/** The background and the glow that go with a paint colour. */
export const shadesOf = (paint: string): { page: Rgb; glow: Rgb } => {
  const [r, g, b] = toRgb(paint);
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  // How colourful the paint looks: a near-black with a tint counts as black, a cream as white.
  const colour = max ? (span / max) * Math.min(1, max / 0.35) : 0;
  const tinted = colour > 0.16;
  const sector = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  const hue = tinted ? dimmed(sector * 60) : NEUTRAL_HUE;
  const saturation = tinted ? 0.3 + 0.2 * colour : 0.2;
  // Blue looks darker than the same lightness of any other hue.
  const lift = 1 + 0.25 * Math.max(0, Math.cos(((hue - 240) * Math.PI) / 180));
  return { page: fromHsl(hue, saturation, 0.02 * lift), glow: fromHsl(hue, saturation, 0.062 * lift) };
};

/** What is on screen this very moment, 0 to 1 per channel as in CSS. */
export const pageNow: { page: Rgb; glow: Rgb } = { page: [0.02, 0, 0.02], glow: [0.1, 0.05, 0.15] };

const show = (page: Rgb, glow: Rgb) => {
  pageNow.page = page;
  pageNow.glow = glow;
  const { style } = document.documentElement;
  style.setProperty("--page", toHex(page));
  style.setProperty("--glow", toHex(glow));
};

const FADE_MS = 1300;
let running = 0;

/** Turns the page to the shade of a paint colour: gradually, or at once. */
export const paintPage = (paint: string, atOnce = false) => {
  cancelAnimationFrame(running);
  const to = shadesOf(paint);
  // The bar of a phone's browser follows in one step.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", toHex(to.page));
  // Nothing to fade from yet: index.html already starts in the shade of the first car.
  if (atOnce || !document.documentElement.style.getPropertyValue("--page")) return show(to.page, to.glow);
  const from = { ...pageNow };
  const start = performance.now();
  const step = (time: number) => {
    const t = Math.min(1, Math.max(0, (time - start) / FADE_MS));
    const share = t * t * (3 - 2 * t);
    const mix = (a: Rgb, b: Rgb) => a.map((part, i) => part + (b[i] - part) * share) as Rgb;
    show(mix(from.page, to.page), mix(from.glow, to.glow));
    if (t < 1) running = requestAnimationFrame(step);
  };
  running = requestAnimationFrame(step);
};
