// Makes the browser and home screen icons from the logo: npm run icons
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

import { emblemHtml, GAUGE, NEEDLE, NEEDLE_COLOR, WHEEL_COLORS } from "../src/components/logo/shapes.ts";

const xmlns = 'xmlns="http://www.w3.org/2000/svg"';
const emblem = emblemHtml("wheel").replace("<svg", `<svg ${xmlns}`).replaceAll("\n", "");

/** The blades turn to mush at the size of a browser tab: a plain ring and a bolder G there. */
const small = `<svg ${xmlns} viewBox="0 0 100 100"><linearGradient id="t" x2="1" y2="1"><stop stop-color="${WHEEL_COLORS[0]}"/><stop offset="1" stop-color="${WHEEL_COLORS[1]}"/></linearGradient><circle cx="50" cy="50" r="50" fill="#050303"/><circle cx="50" cy="50" r="43.5" fill="none" stroke="url(#t)" stroke-width="13"/><path fill="none" stroke="#fff" stroke-width="13" d="${GAUGE}"/><path fill="${NEEDLE_COLOR}" transform="translate(50 50) scale(1.03 1.25) translate(-50 -50)" d="${NEEDLE}"/></svg>`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / 100 + 72 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** On a dark tile, small enough that phones can cut the tile to any shape. */
const tile = async (size) =>
  sharp({ create: { width: size, height: size, channels: 3, background: "#070404" } })
    .composite([{ input: await png(emblem, Math.round(size * 0.72)) }])
    .png({ compressionLevel: 9 })
    .toBuffer();

/** An .ico is a small table of contents followed by the PNGs. */
const ico = async (sizes) => {
  const images = await Promise.all(sizes.map((size) => png(small, size)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const entry = 6 + 16 * i;
    head.writeUInt8(sizes[i], entry);
    head.writeUInt8(sizes[i], entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(image.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([head, ...images]);
};

await Promise.all([
  writeFile("public/favicon.svg", small),
  ico([16, 32, 48]).then((file) => writeFile("public/favicon.ico", file)),
  tile(192).then((file) => writeFile("public/logo192.png", file)),
  tile(512).then((file) => writeFile("public/logo512.png", file)),
]);
