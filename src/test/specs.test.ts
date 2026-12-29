import { describe, expect, it } from "vitest";

import { FLEET } from "../data/fleet";
import { SPECS } from "../data/specs";

const entries = Object.entries(SPECS);
/** "Two electric motors", "Three electric motors". */
const ELECTRIC_ENGINE = /electric motors?/i;

describe("extra car figures", () => {
  it("has an entry for every car and none for cars that are not in the fleet", () => {
    expect(Object.keys(SPECS).sort()).toEqual(FLEET.map(({ id }) => id).sort());
  });

  it("lists the cars in fleet order", () => {
    expect(Object.keys(SPECS)).toEqual(FLEET.map(({ id }) => id));
  });

  it.each(entries)("%s has plausible figures", (_id, specs) => {
    expect(specs.torque).toBeGreaterThanOrEqual(100);
    expect(specs.torque).toBeLessThanOrEqual(2500);
    expect(specs.weight).toBeGreaterThanOrEqual(800);
    expect(specs.weight).toBeLessThanOrEqual(4500);
    expect(specs.year).toBeGreaterThanOrEqual(1950);
    expect(specs.year).toBeLessThanOrEqual(2026);
    expect(specs.engine.trim()).not.toBe("");
    expect(specs.gearbox.trim()).not.toBe("");
    for (const optional of [specs.boot, specs.consumption, specs.range]) {
      if (optional !== undefined) expect(optional).toBeGreaterThan(0);
    }
  });

  it("calls a car electric exactly when its engine is electric motors", () => {
    const mismatched = entries.filter(([, { engine, fuel }]) => ELECTRIC_ENGINE.test(engine) !== (fuel === "Electric"));
    expect(mismatched.map(([id]) => id)).toEqual([]);
  });

  it("gives electric cars a range and no combustion engine", () => {
    const electric = entries.filter(([, { fuel }]) => fuel === "Electric");
    expect(electric.length).toBeGreaterThan(0);
    for (const [id, { engine, range }] of electric) {
      expect(range, id).toBeGreaterThan(0);
      expect(engine, id).not.toMatch(/V\d|inline|flat|W\d/);
    }
  });

  it("gives a range only to cars that can drive on electricity", () => {
    const wrong = entries.filter(([, { fuel, range }]) => range !== undefined && fuel !== "Electric" && fuel !== "Plug-in hybrid");
    expect(wrong.map(([id]) => id)).toEqual([]);
  });

  it("names a hybrid in the engine text exactly when the fuel says so", () => {
    const plugIn = entries.filter(([, { engine, fuel }]) => engine.includes("plug-in hybrid") !== (fuel === "Plug-in hybrid"));
    expect(plugIn.map(([id]) => id)).toEqual([]);
  });
});
