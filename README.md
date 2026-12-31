# OG Garage

Car rental site with a 3D showroom. React 19, TypeScript, SCSS, Vite, Motion and three.js (react-three-fiber).

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # type-check + production build in /build
npm test
npm run lint
```

Needs Node 22.22 or newer.

## Before going live

1. **Contact form.** Copy `.env.example` to `.env.local` and set `VITE_CONTACT_ENDPOINT` to a URL that accepts a JSON POST (Formspree, your own API...). Until then the form tells visitors that nothing was sent.
2. **Fleet.** `src/data/fleet.ts` holds a sample line-up. Keep the cars you really have and check their figures. Set `pricePerDay` (EUR) to replace "Price on request".
3. **Social links.** Fill in `src/data/site.ts`.
4. **Fonts and trademarks.** Read the two sections below.
5. **Hosting.** Send unknown paths to `index.html`, otherwise refreshing `/contact` gives a 404.

## Adding a car

Add an entry to `src/data/fleet.ts` and its further figures (engine, torque, weight, ...) to `src/data/specs.ts`; they appear under "All specs". Without a 3D model it shows in the fleet list with its brand and "Photo coming soon"; save a 640x320 picture as `src/assets/thumbs/<id>.webp` to replace that.

To put it in the 3D showroom:

1. Get a model you may use commercially, as a `.glb`. Check that the uploader really made it: many "free" car models are ripped from games, and a licence from someone who doesn't own the work is worth nothing.
2. Add a recipe to `tools/models.config.mjs` and run `npm run models -- <folder with the .glb> <id>`. It scales the car to its real length, removes plates and props, names the paint, rims, calipers, glass and lights, and compresses the file into `public/models`.
3. Add its credit to `src/data/models.ts`. This also puts it on the credits page.
4. Render its picture: `npm run thumbs -- <id>` (first time only: `npx playwright install chromium`).

`tools/bmw-x5.py` is the Blender script that assembled the X5 from BMW's published parts. `tools/landcruiser.py` builds our own Land Cruiser 300 model from nothing, also with Blender.

## The showroom

`src/components/showroom` holds the page section, `three/` the 3D scene: `Studio` (lighting), `materials.ts` (how paint, glass, tyres and lamps look), `Stage` (floor, turntable, and a backdrop with a horizon glow and the brand name in large letters), `Rig` (camera), `Transition` (how cars arrive and leave) and `Interactive` (clicks on the car). Phones and tablets skip the mirror floor and the glow. 

Wheels roll as a car drives in and out: `three/wheels.ts` cuts them out of the model when it loads. It needs a material named `tire` and four round tyres on the floor; a car without them simply keeps its wheels still.

Choosing a car sends the current one drifting off at once (`three/drift.ts`, with `three/Smoke.tsx` for the tyre smoke); the new one slides in when its model has loaded. If that takes longer than the exit, the loader fills the empty stage.

The page background is black with a hint of the car's paint: `src/utils/pageColor.ts` turns a paint into `--page` and `--glow`, and both the styles and the 3D stage read them.

The first screen (`src/components/main`) lights one car after the other. `npm run hero` makes its photos from the originals in `design-assets`: it keeps the light on the car, sinks the rest into black, and notes where the lamps are (`photos.json`). Quotes and photos are paired in `slides.ts`; `index.html` preloads the first photo by file name.

The logo (`src/components/logo/shapes.ts`) is drawn for this site and uses no font: a turbo's wheel is the O, a rev counter in it the G. The menu, the loading screen, the neon sign and the icons all come from that one file; `npm run icons` redraws the icons after a change. Sections come to life through `src/components/reveal`: it only adds the class `seen`, each section's own styles do the rest.

The loading screen (a drifting car, `src/components/loader`) is built into `index.html` by `vite.config.ts`, so it shows before any script has arrived.

## Fonts

Headings, the menu and the names of the cars are set in OG Display, our own cut of [Audiowide](https://fonts.google.com/specimen/Audiowide) by Astigmatic: heavier, slanted, with pointed tips. `tools/display-font.py` makes it. Audiowide is under the SIL Open Font License, which allows commercial use and changes; the changed font keeps that licence (`src/assets/fonts/og-display.LICENSE.txt`) and must not be called Audiowide. It covers Western European letters. To use another face, change `$font-display` in `src/styles/_tokens.scss`.

The NFS font the site used before is not part of it any more: it was not licensed for commercial use. Its original files are still in `design-assets/fonts`; do not put them on a website.

Orbitron is under the SIL Open Font License and is self-hosted.

## Trademarks

Car makers' names and emblems are registered trademarks. Naming the car you rent is generally accepted; showing the emblem is riskier without permission. The same goes for the shape of the cars: a model's licence covers the artist's work, not the car maker's design and trademark rights. Photos of your own cars are the safest pictures. To switch the brand bar to names only, set `BRAND_DISPLAY` to `"wordmark"` in `src/data/brands.ts`. This is not legal advice.

## Credits

- 3D cars: every author, source and licence is in `src/data/models.ts` and shown on the `/credits` page. Most are CC BY 4.0: keep the credit visible and commercial use is allowed. The 911 Carrera 4S (991) and the Range Rover Sport are CC BY-SA 4.0, so changed versions of those files must stay under the same licence. The six cars from openx-assets are also under MPL 2.0. The Land Cruiser 300 is our own model and needs no credit. The files in `public/models` are the changed versions.
- Brand icon paths: [Simple Icons](https://simpleicons.org) (CC0; the marks belong to their owners).

`design-assets/` keeps the original photos and font files. It is not part of the build.
