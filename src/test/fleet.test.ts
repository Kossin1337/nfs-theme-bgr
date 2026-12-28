import { Box3 } from "three";
import { describe, expect, it } from "vitest";

import { createGreenhouse, createLowerBody } from "../components/showroom/three/bodyGeometry";
import { BRANDS } from "../data/brands";
import { findCar, FLEET } from "../data/fleet";
import { buildShape } from "../data/shapes";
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

  it("has a studio picture for every car", () => {
    expect(FLEET.filter(({ id }) => !thumbOf(id))).toEqual([]);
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

describe("generated bodies", () => {
  const generated = FLEET.filter(({ style }) => style !== "mid-engine");

  it.each(generated.map((car) => [car.id, car] as const))("%s matches its real dimensions", (_, car) => {
    const shape = buildShape(car.style, car.dimensions, car.shape);
    const box = new Box3();
    for (const geometry of [createLowerBody(shape), createGreenhouse(shape)]) {
      expect([...geometry.attributes.position.array].every(Number.isFinite)).toBe(true);
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox!);
    }
    expect(box.max.z - box.min.z).toBeCloseTo(shape.length, 1);
    expect(box.max.y).toBeCloseTo(shape.height, 1);
    expect(Math.abs(box.max.x - box.min.x - shape.width)).toBeLessThan(0.08);
    expect(box.min.y).toBeGreaterThan(0.05);
  });
});
