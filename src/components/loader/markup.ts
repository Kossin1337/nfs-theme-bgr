/**
 * The loader as plain HTML, so that the page itself can carry it before any script has arrived
 * (vite.config.ts puts it into index.html) and Loader.tsx can show exactly the same thing later.
 *
 * Everything that moves is a box of its own animated by transform and opacity only: the browser
 * can run that apart from the page's scripts, so the car keeps drifting while the 3D code starts.
 */

const PUFFS = 36;
/** Degrees the smoking rear wheels trail behind the middle of the car. */
const LAG = 13;

/** Repeatable scatter: the same smoke in the page and in the app. */
const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const puff = (_: unknown, i: number) => {
  const turn = i / PUFFS;
  const angle = turn * 360 - LAG;
  const radius = 38 + scatter(i, 1) * 9;
  const size = 0.8 + scatter(i, 2) * 0.55;
  return `<i style="--a:${angle.toFixed(1)}deg;--r:${radius.toFixed(1)};--s:${size.toFixed(2)};--at:${turn.toFixed(4)}"></i>`;
};

/** A coupe from above, nose to the right. */
const CAR = `<svg viewBox="-27 -14 54 28" aria-hidden="true">
<g fill="#08080b"><rect x="-19" y="-12.4" width="9" height="3.6" rx="1.2"/><rect x="-19" y="8.8" width="9" height="3.6" rx="1.2"/>
<rect class="drift-steer" x="9.5" y="-12" width="8" height="3.2" rx="1.1"/><rect class="drift-steer" x="9.5" y="8.8" width="8" height="3.2" rx="1.1"/></g>
<path fill="#f4f7fa" d="M24.6 0C24.6-5.6 22.9-9 19-10.1 14-11.2 8-10.3 2-10.3-6-10.3-13-11.6-19.5-11-23-10.6-24.2-8.6-24.4-5.5L-24.6 0l.2 5.5c.2 3.1 1.4 5.1 4.9 5.5C-13 11.6-6 10.3 2 10.3 8 10.3 14 11.2 19 10.1 22.9 9 24.6 5.6 24.6 0Z"/>
<path fill="#c3ccd6" d="M20.5-6.2C16-7.3 12-7.4 8.6-7.1 9.6-2.4 9.6 2.4 8.6 7.1 12 7.4 16 7.3 20.5 6.2 18 3 18-3 20.5-6.2Z"/>
<path fill="#0b1119" d="M7.8-7.6C9.4-2.6 9.4 2.6 7.8 7.6L1.6 6.2C2.4 2 2.4-2 1.6-6.2ZM-16.6-6.4C-17.6-2.2-17.6 2.2-16.6 6.4L-10.2 5.4C-10.8 1.8-10.8-1.8-10.2-5.4ZM6-8.7.6-7.3-9.6-6.9-14-8.3C-7-9.3 0-9.4 6-8.7ZM6 8.7.6 7.3-9.6 6.9-14 8.3C-7 9.3 0 9.4 6 8.7Z"/>
<path fill="#f4f7fa" d="M7.4-9.6 5.6-12.7 4-12.4 4.9-9.5ZM7.4 9.6 5.6 12.7 4 12.4 4.9 9.5Z"/>
<rect fill="#1a2027" x="-24.4" y="-9.4" width="3" height="18.8" rx="1.2"/>
<path fill="#dff6ff" d="M23.7-4.6C23.2-7.2 22-8.6 19.4-9.2 20-7.4 21.4-5.4 23.7-4.6ZM23.7 4.6C23.2 7.2 22 8.6 19.4 9.2 20 7.4 21.4 5.4 23.7 4.6Z"/>
<path fill="#ff2a22" d="M-24.9-8.6h1.5v5h-1.5ZM-24.9 3.6h1.5v5h-1.5Z"/>
</svg>`;

/** What goes inside `<div class="drift">`. */
export const DRIFT_HTML = `<div class="drift-smoke">${Array.from({ length: PUFFS }, puff).join("")}</div>
<div class="drift-orbit"><div class="drift-marks"></div><div class="drift-burst"></div><div class="drift-launch"><div class="drift-streaks"></div><div class="drift-body"><div class="drift-glow"></div><div class="drift-beams"></div>${CAR}</div></div></div>`;
