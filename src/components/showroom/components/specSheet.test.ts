import { describe, expect, it } from "vitest";

import { type Car, FLEET } from "../../../data/fleet";
import { SPECS } from "../../../data/specs";
import { DRIVELINE } from "./DriveIcon";
import { powerToWeight, sheetOf, specLevel } from "./specSheet";

const named = (id: string) => FLEET.find((car) => car.id === id) as Car;
const labels = (car: Car) => sheetOf(car).groups.flatMap(({ rows }) => rows.map(({ label }) => label));

describe("the full spec sheet", () => {
  it("has something to say about every car, and never an empty value", () => {
    for (const car of FLEET) {
      const { bars, groups } = sheetOf(car);
      expect(bars.length, car.id).toBeGreaterThan(0);
      for (const { level } of bars) expect(level >= 0 && level <= 1, car.id).toBe(true);
      for (const { rows } of groups) for (const { value } of rows) expect(value, car.id).not.toMatch(/undefined|NaN|^$/);
    }
  });

  it("names a dry weight as one and does not rank it", () => {
    const dry = FLEET.filter(({ id }) => SPECS[id].dryWeight);
    expect(dry.length).toBeGreaterThan(0);
    for (const car of dry) {
      expect(sheetOf(car).bars.map(({ metric }) => metric)).toEqual(["torque"]);
      expect(labels(car)).toContain("Dry weight");
      expect(specLevel(car, "weight")).toBeNull();
    }
  });

  it("leaves out what is not known", () => {
    const unknown = FLEET.find(({ id }) => SPECS[id].boot === undefined && SPECS[id].consumption === undefined && SPECS[id].range === undefined) as Car;
    expect(labels(unknown)).not.toContain("Boot");
    expect(sheetOf(unknown).groups.map(({ title }) => title)).not.toContain("Efficiency");
  });

  it("measures electric cars in energy", () => {
    const row = sheetOf(named("porsche-taycan")).groups.flatMap(({ rows }) => rows).find(({ label }) => label === "Consumption");
    expect(row?.value).toMatch(/kWh/);
  });

  it("works out horsepower per tonne", () => expect(powerToWeight(500, 2000)).toBe(250));

  it("has a picture for every drive type in the fleet", () => {
    for (const { drive } of FLEET) expect(DRIVELINE[drive]).toBeDefined();
    expect(DRIVELINE.FWD).toMatchObject({ front: true, rear: false });
    expect(DRIVELINE.RWD).toMatchObject({ front: false, rear: true });
  });
});
