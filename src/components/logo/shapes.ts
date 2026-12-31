/**
 * The OG Garage logo, drawn for this site: it uses no font.
 *
 * The emblem spells OG: a tyre is the O, a rev counter inside of it the G, with the needle as its bar.
 * Plain strings, because the page's own HTML (vite.config.ts) and the icons (tools/icons.mjs) need them too.
 */

const BLOCKS = 12;
/** The tyre looks the same after every turn by this many degrees. */
export const TYRE_STEP = 360 / BLOCKS;

const at = (radius: number, angle: number) => `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(50 - radius * Math.cos(angle)).toFixed(2)}`;

/** Tread blocks between two radii, their cuts leaning like the grooves of a tyre. */
const tread = (outer: number, inner: number, gap: number, lean: number) =>
  Array.from({ length: BLOCKS }, (_, i) => {
    const [from, to] = [i, i + 1].map((n) => (2 * Math.PI * n) / BLOCKS);
    const [o, n] = [gap / 2 / outer, gap / 2 / inner];
    return `M${at(outer, from + o)}A${outer} ${outer} 0 0 1 ${at(outer, to - o)}L${at(inner, to - n - lean)}A${inner} ${inner} 0 0 0 ${at(inner, from + n - lean)}Z`;
  }).join("");

export const TYRE = tread(49, 37.5, 2.6, 0.18);
/** Drawn as a line, GAUGE_WIDTH wide. */
export const GAUGE = "M65.43 31.62A24 24 0 1 0 74 50";
export const GAUGE_WIDTH = 10.5;
export const NEEDLE = "M79.25 45.6V54.4L50 56.4A6.4 6.4 0 1 1 50 43.6Z";

export const TYRE_COLORS = ["#0a8fe6", "#19d3ff"];
export const NEEDLE_COLOR = "#ffa600";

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

/** The letters of the name with their places on the line. */
export const WORD: { x: number; d: string }[] = [];
let x = 0;
for (const letter of "OG GARAGE") {
  if (letter === " ") {
    x += SPACE;
    continue;
  }
  const [width, d] = LETTERS[letter];
  WORD.push({ x, d });
  x += width + TRACKING;
}

/** The letters lean; this keeps the whole line inside the picture. */
export const WORD_SLANT = "translate(26.8 0) skewX(-15)";
export const WORD_WIDTH = Math.ceil(x - TRACKING + 26.8);
export const LETTER_STROKE = 22;

/** The emblem as HTML. `id` names its colour gradient and must be unique on the page. */
export const emblemHtml = (id: string) => `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">
<linearGradient id="${id}" x2="1" y2=".6"><stop stop-color="${TYRE_COLORS[0]}"/><stop offset="1" stop-color="${TYRE_COLORS[1]}"/></linearGradient>
<path class="emblem-tyre" fill="url(#${id})" d="${TYRE}"/>
<path fill="none" stroke="#fff" stroke-width="${GAUGE_WIDTH}" d="${GAUGE}"/>
<path class="emblem-needle" fill="${NEEDLE_COLOR}" d="${NEEDLE}"/></svg>`;

/** The name as HTML. */
export const WORDMARK_HTML = `<svg class="wordmark" viewBox="0 0 ${WORD_WIDTH} 100" aria-hidden="true"><g transform="${WORD_SLANT}" fill="none" stroke="currentColor" stroke-width="${LETTER_STROKE}" stroke-miterlimit="8">${WORD.map(
  (letter) => `<path transform="translate(${letter.x} 0)" d="${letter.d}"/>`
).join("")}</g></svg>`;
