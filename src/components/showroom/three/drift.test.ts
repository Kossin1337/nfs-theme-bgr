import { expect, test } from "vitest";
import { type DriftPose, driftOut, oppositeLock, slideIn, turnTo } from "./drift";

const pose = (): DriftPose => ({ x: 0, z: 0, heading: 0, rolled: 0, steer: 0, smoke: 0 });

test("turns take the short way round", () => {
  expect(turnTo(0, 3)).toBeCloseTo(3);
  expect(turnTo(0, 4)).toBeCloseTo(4 - Math.PI * 2);
  expect(turnTo(-3, 3)).toBeCloseTo(6 - Math.PI * 2);
});

test("a car leaves from where it stands, in the direction asked for, whichever way it faces", () => {
  for (const yaw of [0, 1, 2.5, -2, 9]) {
    for (const out of [-2.2, 0.4, 3]) {
      const at = driftOut(yaw, out);
      expect(at(0, pose())).toEqual({ x: 0, z: 0, heading: yaw, rolled: 0, steer: expect.closeTo(0), smoke: 0 });
      const { x, z, heading, smoke } = at(1, pose());
      expect(x * Math.sin(out) + z * Math.cos(out)).toBeGreaterThan(12);
      expect(Math.cos(heading - out)).toBeCloseTo(1, 3);
      expect(smoke).toBeCloseTo(0);
    }
  }
});

test("it never strays far towards the camera on its way round", () => {
  // The worst case: nose at the camera (+Z), way out straight behind it.
  const at = driftOut(0, Math.PI - 0.6);
  let closest = 0;
  for (let t = 0; t <= 1; t += 0.02) closest = Math.max(closest, at(t, pose()).z);
  expect(closest).toBeLessThan(1.6);
});

test("an arriving car starts and ends straight", () => {
  expect(slideIn(0)).toBeCloseTo(0);
  expect(slideIn(0.45)).toBeGreaterThan(0.9);
  expect(slideIn(1)).toBeCloseTo(0);
});

test("the front wheels point where the car travels, as far as they turn", () => {
  expect(oppositeLock(0.2)).toBeCloseTo(-0.2);
  expect(oppositeLock(2)).toBeCloseTo(-0.4);
});
