import { LEAVE_MS } from "../components/loader/useDeparture";

/** Longest the loading screen stays if a font or the first photo is slow: the page is usable without them. */
const MAX_WAIT_MS = 3500;
/** Shorter than this and the car would only flash by. Counted from the start of the visit, so slow loads wait for nothing. */
const MIN_SHOWN_MS = 900;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const loaded = (image: HTMLImageElement) =>
  new Promise<void>((done) => {
    if (image.complete) return done();
    image.addEventListener("load", () => done(), { once: true });
    image.addEventListener("error", () => done(), { once: true });
  });

/** The emblem the car was drifting around flies to its place in the menu bar, which takes over when the loading screen is gone. */
const sendEmblemHome = (splash: HTMLElement) => {
  const emblem = splash.querySelector(".emblem");
  const home = document.querySelector(".navigation .emblem");
  if (!emblem?.animate || !home) return;
  const [from, to] = [emblem, home].map((element) => element.getBoundingClientRect());
  if (!from.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const move = `translate(${to.x + to.width / 2 - from.x - from.width / 2}px, ${to.y + to.height / 2 - from.y - from.height / 2}px) scale(${to.width / from.width})`;
  emblem.animate([{ transform: "none" }, { transform: move }], { duration: LEAVE_MS - 40, easing: "cubic-bezier(0.6, 0, 0.15, 1)", fill: "forwards" });
};

/**
 * Ends the loading screen from index.html once the first screen is ready to be seen (the page has
 * rendered, its fonts are in, and the first photo on it has arrived): the car shoots off and the page
 * appears behind it.
 */
export const dismissSplash = () => {
  const splash = document.getElementById("splash");
  if (!splash) return;
  const photo = document.querySelector<HTMLImageElement>("#root img");
  const ready = Promise.all([document.fonts.ready, photo ? loaded(photo) : null, wait(MIN_SHOWN_MS - performance.now())]);
  void Promise.race([ready, wait(MAX_WAIT_MS)]).then(() => {
    sendEmblemHome(splash);
    splash.classList.add("leaving");
    setTimeout(() => splash.remove(), LEAVE_MS);
  });
};
