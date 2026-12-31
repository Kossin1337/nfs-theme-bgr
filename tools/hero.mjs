// Prepares the photos of the first screen: npm run hero
//
// The originals (design-assets) were taken by day and by night, indoors and out. Here they all become the
// same night: each keeps the light on its car, the rest sinks into black, so the page can take over where
// the photo ends. After changing one photo, name it: npm run hero -- 4. Writes src/assets/hero/* and src/components/main/photos.json (shape and lamps of each).
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import sharp from "sharp";

const OUT = "src/assets/hero";
const WIDTHS = { desktop: [1000, 1600, 2200], phone: [720, 1170] };

/**
 * All positions are in pixels of the original.
 * crop: [left, top, width, height]; it may reach past the photo, that part is black.
 * pool: [x, y, half width, half height] of the light around the car. `night` is what is left of the light
 * outside of it, `gain` and `gamma` set the light inside, `cold` how much colour goes and turns blue outside.
 * lamps: [x, y, size, colour].
 */
const PHOTOS = [
  {
    file: "design-assets/hero/mustBe2.jpg",
    desktop: [1000, 0, 4357, 3164],
    phone: [2250, -60, 3107, 3224],
    pool: [3750, 1900, 2100, 1500],
    night: 0.75, gain: 1.22, gamma: 1.08, cold: 0.2,
    lamps: [[2560, 1780, 1500, "#cfe0ff"], [4180, 1870, 1700, "#cfe0ff"]],
  },
  {
    file: "design-assets/hero/mustBe1.jpeg",
    desktop: [-760, 0, 5560, 3644],
    phone: [560, -300, 4300, 4300],
    pool: [2730, 1750, 2500, 1500],
    night: 0.7, gain: 1.12, gamma: 1.1, cold: 0.2,
    lamps: [[1110, 1735, 1500, "#dcebff"], [4270, 1735, 1500, "#dcebff"]],
  },
  {
    file: "design-assets/hero/mustBe3.jpeg",
    desktop: [900, 0, 5064, 3749],
    phone: [1950, 150, 3650, 3599],
    pool: [4300, 1950, 2300, 1500],
    night: 0.07, gain: 1.02, gamma: 1.3, cold: 0.75,
    lamps: [[2390, 1230, 1300, "#ff3a20"]],
  },
  {
    file: "design-assets/unused/mustBe6.jpg",
    desktop: [40, 520, 4150, 3000],
    phone: [980, 380, 3250, 3300],
    pool: [2620, 2250, 1650, 850],
    night: 0.1, gain: 1.0, gamma: 1.25, cold: 0.7,
    // The number plate belongs to someone.
    hide: [1470, 2435, 300, 140],
    lamps: [[1395, 2205, 1000, "#e6efff"], [2475, 2215, 1200, "#e6efff"]],
  },
];

const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const graded = async (photo, [left, top, width, height], outWidth) => {
  const scale = outWidth / width;
  const size = { width: outWidth, height: Math.round(height * scale) };
  const meta = await sharp(photo.file).metadata();
  const inside = { left: Math.max(0, left), top: Math.max(0, top) };
  inside.width = Math.min(meta.width, left + width) - inside.left;
  inside.height = Math.min(meta.height, top + height) - inside.top;
  const cut = await sharp(photo.file).extract(inside).toBuffer();
  const { data, info } = await sharp(cut)
    .extend({ left: inside.left - left, top: inside.top - top, right: left + width - inside.left - inside.width, bottom: top + height - inside.top - inside.height, background: "#000" })
    .toBuffer()
    .then((buffer) => sharp(buffer).resize(size.width, size.height, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  const [px, py, pw, ph] = photo.pool;
  for (let y = 0; y < info.height; y++) {
    const oy = top + y / scale;
    // Where a crop reaches past the photo, its edge must not show.
    const rim = top < 0 || top + height > meta.height ? smooth(0, 500, oy) * smooth(0, 500, meta.height - oy) : 1;
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      const ox = left + x / scale;
      const edge = left < 0 ? rim * smooth(0, 700, ox) : rim;
      const lit = 1 - smooth(0.62, 1.35, Math.hypot((ox - px) / pw, (oy - py) / ph));
      let [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
      if (photo.hide) {
        const [hx, hy, hw, hh] = photo.hide;
        const cover = smooth(0, 14, ox - hx) * smooth(0, 14, hx + hw - ox) * smooth(0, 14, oy - hy) * smooth(0, 14, hy + hh - oy);
        [r, g, b] = [r, g, b].map((v) => v + (0.1 - v) * cover);
      }
      const grey = 0.3 * r + 0.59 * g + 0.11 * b;
      const cold = photo.cold * (1 - lit);
      r += (grey * 0.82 - r) * cold;
      g += (grey * 0.95 - g) * cold;
      b += (grey * 1.25 - b) * cold;
      const light = (photo.night + (photo.gain - photo.night) * lit) * edge;
      const tone = (v) => {
        const curved = Math.max(0, v - 0.018) ** photo.gamma * light;
        // Highlights roll off instead of burning out.
        return 255 * (curved > 0.8 ? 0.8 + 0.2 * (1 - Math.exp(-(curved - 0.8) / 0.2)) : curved);
      };
      data[i] = tone(r);
      data[i + 1] = tone(g);
      data[i + 2] = tone(b);
    }
  }
  return sharp(data, { raw: info });
};

await mkdir(OUT, { recursive: true });
const SHAPES = "src/components/main/photos.json";
const only = process.argv.slice(2).map(Number);
const wanted = (number) => !only.length || only.includes(number);
for (const file of await readdir(OUT)) if (wanted(Number(file.split("-")[1]))) await unlink(`${OUT}/${file}`);
const before = only.length ? JSON.parse(await readFile(SHAPES, "utf8")) : [];

const round = (value) => Math.round(value * 1000) / 1000;
const shapes = await Promise.all(
  PHOTOS.map(async (photo, i) => {
    if (!wanted(i + 1)) return before[i];
    const shape = {};
    for (const kind of ["desktop", "phone"]) {
      const crop = photo[kind];
      const largest = await graded(photo, crop, WIDTHS[kind].at(-1)).then((image) => image.png({ compressionLevel: 0 }).toBuffer());
      await Promise.all(
        WIDTHS[kind].flatMap((width) => {
          const image = sharp(largest).resize(width);
          const name = `${OUT}/${kind}-${i + 1}-${width}`;
          return [image.clone().avif({ quality: 56, effort: 5 }).toFile(`${name}.avif`), image.clone().webp({ quality: 78, effort: 5 }).toFile(`${name}.webp`)];
        })
      );
      shape[kind] = {
        ratio: round(crop[2] / crop[3]),
        // Shares of the picture's width and height; size is a share of its width.
        lamps: photo.lamps.map(([x, y, size, color]) => ({ x: round((x - crop[0]) / crop[2]), y: round((y - crop[1]) / crop[3]), size: round(size / crop[2]), color })),
      };
    }
    return shape;
  })
);
await writeFile(SHAPES, `${JSON.stringify(shapes, null, 2)}\n`);
