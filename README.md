# BGR Garage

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

Add an entry to `src/data/fleet.ts`. The 3D body is generated from the real `dimensions` (mm), the body `style` and the `face` options; `shape` fine-tunes the proportions. Then render its picture:

```bash
npm run thumbs -- your-car-id
```

(First time only: `npx playwright install chromium`.)

Mid-engine cars share one detailed concept model scaled to their dimensions. To use a dedicated model for any car, put a licensed GLB in `public/models` and set `model: "/models/file.glb"`. Materials named like `CarPaint`, `Rim`, `Glass` or `Caliper` pick up the colour options.

## Fonts

`NFS-webfont` has no licence for commercial use: its own metadata says "by DaXaka (exclusive for nfs-game.com)". Replace it, or get written permission, before the site goes public. To swap it, change `$font-display` in `src/styles/_tokens.scss`. It also has no accented letters.

Orbitron is under the SIL Open Font License and is self-hosted.

## Trademarks

Car makers' names and emblems are registered trademarks. Naming the car you rent is generally accepted; showing the emblem is riskier without permission. To switch the brand bar to names only, set `BRAND_DISPLAY` to `"wordmark"` in `src/data/brands.ts`. This is not legal advice.

## Credits

- `public/models/supercar.glb`: "Car Concept" by Eric Chadwick, (c) 2024 Darmstadt Graphics Group GmbH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). Modified: compressed, parts removed, recoloured at runtime.
- Brand icon paths: [Simple Icons](https://simpleicons.org) (CC0; the marks belong to their owners).

`design-assets/` keeps the original photos and font files. It is not part of the build.
