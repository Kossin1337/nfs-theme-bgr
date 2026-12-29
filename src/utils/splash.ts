/** Longest the loading screen stays if a font or the first photo is slow: the page is usable without them. */
const MAX_WAIT_MS = 3500;

const loaded = (image: HTMLImageElement) =>
  new Promise<void>((done) => {
    if (image.complete) return done();
    image.addEventListener("load", () => done(), { once: true });
    image.addEventListener("error", () => done(), { once: true });
  });

/**
 * Takes the loading screen from index.html away once the first screen is ready to be seen:
 * the page has rendered, its fonts are in, and the first photo on it has arrived.
 */
export const dismissSplash = () => {
  const splash = document.getElementById("splash");
  if (!splash || splash.classList.contains("gone")) return;
  const photo = document.querySelector<HTMLImageElement>("#root img");
  const ready = Promise.all([document.fonts.ready, photo ? loaded(photo) : null]);
  const patience = new Promise((done) => setTimeout(done, MAX_WAIT_MS));
  void Promise.race([ready, patience]).then(() => {
    splash.classList.add("gone");
    // After the fade (or at once, where motion is reduced and no transition runs).
    setTimeout(() => splash.remove(), 400);
  });
};
