import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { BRANDS } from "../data/brands";
import { findCar, FLEET, SHOWROOM } from "../data/fleet";
import { LICENSE_URLS, MODELS } from "../data/models";
import { thumbOf } from "../data/thumbs";
import { priceLabel } from "../utils/price";

describe("fleet data", () => {
  it("has unique ids", () => {
    expect(new Set(FLEET.map(({ id }) => id)).size).toBe(FLEET.length);
  });

  it("has a car for every brand and a brand for every car", () => {
    const used = new Set(FLEET.map(({ brand }) => brand));
    expect([...used].sort()).toEqual(BRANDS.map(({ id }) => id).sort());
  });

  it("has a studio picture for every 3D car", () => {
    expect(SHOWROOM.filter(({ id }) => !thumbOf(id))).toEqual([]);
  });

  it("formats prices only when one is set", () => {
    expect(priceLabel(FLEET[0])).toBe("Price on request");
    expect(priceLabel({ ...FLEET[0], pricePerDay: 1200 })).toBe("€1,200 / day");
  });

  it("finds cars by id and tolerates junk", () => {
    expect(findCar("bmw-m5")?.name).toBe("M5");
    expect(findCar("nope")).toBeUndefined();
    expect(findCar(null)).toBeUndefined();
  });
});

/** Material names inside a GLB, read from its JSON header. */
const materialNames = (file: string) => {
  const bytes = readFileSync(file);
  const json = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
  return (json.materials as { name: string }[]).map(({ name }) => name);
};

describe("3D models", () => {
  it("publishes no model without a car and a credit", () => {
    const files = readdirSync("public/models").map((file) => file.replace(".glb", ""));
    expect(files.sort()).toEqual(Object.keys(MODELS).sort());
    expect(SHOWROOM.map(({ id }) => id).sort()).toEqual(files);
  });

  it.each(Object.entries(MODELS))("%s is credited, light enough and offers only the options it has", (id, credit) => {
    const file = `public/models/${id}.glb`;
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(3_000_000);
    expect(credit.author && credit.title).toBeTruthy();
    if (credit.license !== "Own work") {
      expect(credit.source).toMatch(/^https:\/\//);
      for (const name of credit.license.split(", ")) expect(LICENSE_URLS[name]).toBeDefined();
    }
    const names = materialNames(file);
    for (const [option, material] of [["paint", "paint"], ["rims", "rim"], ["calipers", "caliper"]] as const)
      expect(names.includes(material)).toBe(!credit.fixed?.includes(option));
  });
});
