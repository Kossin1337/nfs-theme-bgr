/**
 * The OG Garage logo, drawn for this site: it uses no font.
 *
 * The emblem spells OG: a turbo's wheel is the O, a rev counter inside of it the G, with the needle as its bar.
 * Plain strings, because the page's own HTML (vite.config.ts) and the icons (tools/icons.mjs) need them too.
 */

const BLADES = 9;

const at = (radius: number, angle: number) => `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(50 - radius * Math.cos(angle)).toFixed(2)}`;

/** Swept blades between two radii: wide at the rim, trailing off towards the hub. `cover` is their share of the rim. */
const blades = (outer: number, inner: number, cover: number, sweep: number) =>
  Array.from({ length: BLADES }, (_, i) => {
    const from = (2 * Math.PI * i) / BLADES;
    const to = from + (2 * Math.PI * cover) / BLADES;
    const middle = (outer + inner) / 2;
    return `M${at(outer, from)}A${outer} ${outer} 0 0 1 ${at(outer, to)}Q${at(middle, to - sweep * 0.35)} ${at(inner, to - sweep)}A${inner} ${inner} 0 0 0 ${at(inner, from - sweep * 0.75)}Q${at(middle, from - sweep * 0.25)} ${at(outer, from)}Z`;
  }).join("");

export const WHEEL = blades(49, 34.5, 0.84, 0.42);
/** Drawn as a line, GAUGE_WIDTH wide. */
export const GAUGE = "M64.14 33.15A22 22 0 1 0 72 50";
export const GAUGE_WIDTH = 10;
export const NEEDLE = "M77 45.6V54.4L50 56.2A6.2 6.2 0 1 1 50 43.8Z";

export const WHEEL_COLORS = ["#ffa51f", "#ff5200"];
export const NEEDLE_COLOR = "#ff8400";

/** Each letter is one line, 100 high with a 22 wide stroke; its width is the first number. */
const LETTERS: Record<string, [number, string]> = {
  O: [96, "M33 11H63Q85 11 85 33V67Q85 89 63 89H33Q11 89 11 67V33Q11 11 33 11Z"],
  G: [96, "M92 11H33Q11 11 11 33V67Q11 89 33 89H85V51H52"],
  A: [96, "M11 100V42L42 11H63Q85 11 85 33V100M34 63H85"],
  R: [98, "M11 100V11H66Q85 11 85 30V41Q85 60 66 60H34M58 60L88 100"],
  E: [92, "M92 11H33Q11 11 11 33V67Q11 89 33 89H90M34 50H84"],
};

const SPACE = 40;
const TRACKING = 13;

/** The letters of the name with their places on the line. OG is in the colour of the emblem. */
export const WORD: { x: number; d: string; color: string }[] = [];
let x = 0;
for (const letter of "OG GARAGE") {
  if (letter === " ") {
    x += SPACE;
    continue;
  }
  const [width, d] = LETTERS[letter];
  WORD.push({ x, d, color: WORD.length < 2 ? NEEDLE_COLOR : "currentColor" });
  x += width + TRACKING;
}

/** The letters lean; this keeps the whole line inside the picture. */
export const WORD_SLANT = "translate(26.8 0) skewX(-15)";
export const WORD_WIDTH = Math.ceil(x - TRACKING + 26.8);
export const LETTER_STROKE = 22;

/** The emblem as HTML. `id` names its colour gradient and must be unique on the page. */
export const emblemHtml = (id: string) => `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">
<linearGradient id="${id}" x2="1" y2="1"><stop stop-color="${WHEEL_COLORS[0]}"/><stop offset="1" stop-color="${WHEEL_COLORS[1]}"/></linearGradient>
<path class="emblem-wheel" fill="url(#${id})" d="${WHEEL}"/>
<path fill="none" stroke="#fff" stroke-width="${GAUGE_WIDTH}" d="${GAUGE}"/>
<path class="emblem-needle" fill="${NEEDLE_COLOR}" d="${NEEDLE}"/></svg>`;

/** The name as HTML. */
export const WORDMARK_HTML = `<svg class="wordmark" viewBox="0 0 ${WORD_WIDTH} 100" aria-hidden="true"><g transform="${WORD_SLANT}" fill="none" stroke-width="${LETTER_STROKE}" stroke-miterlimit="8">${WORD.map(
  (letter) => `<path stroke="${letter.color}" transform="translate(${letter.x} 0)" d="${letter.d}"/>`
).join("")}</g></svg>`;
