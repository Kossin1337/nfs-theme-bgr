// Renders the fleet pictures in src/assets/thumbs from the 3D models.
//   npm run thumbs                 every car
//   npm run thumbs -- bmw-m5 ...   only these ids
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";

const only = process.argv.slice(2);
const server = await createServer({ server: { port: 3199 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

const worker = async (index, count) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.goto("http://localhost:3199/tools/thumbs.html");
  await page.waitForFunction(() => window.shoot);
  const ids = (await page.evaluate(() => window.carIds)).filter((id) => !only.length || only.includes(id));
  for (const id of ids.filter((_, i) => i % count === index)) {
    await page.evaluate((next) => window.shoot(next), id);
    await page.waitForFunction((next) => window.onStage === next, id);
    await page.waitForTimeout(700); // reflections and shaders
    const data = await page.evaluate(() => {
      const small = document.createElement("canvas");
      small.width = 640;
      small.height = 320;
      const context = small.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(document.querySelector("canvas"), 0, 0, 640, 320);
      return small.toDataURL("image/webp", 0.8);
    });
    const target = new URL(`../src/assets/thumbs/${id}.webp`, import.meta.url);
    await writeFile(target, Buffer.from(data.split(",")[1], "base64"));
    console.log(id);
  }
};

await Promise.all([0, 1, 2].map((i) => worker(i, 3)));
await browser.close();
await server.close();
