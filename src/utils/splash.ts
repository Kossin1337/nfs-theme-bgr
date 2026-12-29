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
    splash.classList.add("leaving");
    setTimeout(() => splash.remove(), LEAVE_MS);
  });
};
