import { describe, expect, it } from "vitest";
import { type Eye, heroEye, raiseWord, sizeWord, type Viewport, WALL, wallWindow } from "./backdropLayout";

const desktop: Viewport = { width: 1440, height: 900, top: 161, right: 296, bottom: 266, left: 340, fov: 28 };
const phone: Viewport = { width: 390, height: 437, top: 0, right: 0, bottom: 0, left: 0, fov: 28 };
const supercar: [number, number, number] = [4.947, 2.033, 1.16];
const offRoader: [number, number, number] = [4.662, 1.76, 1.931];

describe("lettering on the wall", () => {
  it("stands the resting camera further back the less room the car has", () => {
    const wide = heroEye(supercar, desktop);
    const narrow = heroEye(supercar, phone);
    expect(wide.toCar).toBeGreaterThan(8);
    expect(narrow.toCar).toBeGreaterThan(wide.toCar);
    // It looks slightly down on the car from above its roof.
    expect(wide.height).toBeGreaterThan(supercar[2]);
    expect(wide.tilt).toBeGreaterThan(0);
  });

  it("sees a stretch of wall wider than the car, above its roof and below the heading", () => {
    for (const car of [supercar, offRoader]) {
      const window = wallWindow(car[2], desktop, heroEye(car, desktop));
      expect(window.width).toBeGreaterThan(Math.hypot(car[0], car[1]));
      expect(window.width).toBeLessThan(2 * WALL);
      expect(window.top).toBeGreaterThan(window.roof);
      expect(window.roof).toBeLessThan(car[2]);
    }
  });

  it("makes a long name smaller than a short one, and neither a billboard", () => {
    const resting = wallWindow(supercar[2], desktop, heroEye(supercar, desktop));
    const long = sizeWord(11, resting);
    const short = sizeWord(2.5, resting);
    expect(long).toBeGreaterThan(0.28);
    expect(long).toBeLessThan(short);
    expect(long * 11).toBeLessThan(resting.width);
    expect(short).toBeLessThanOrEqual(1.7);
  });

  it("shrinks the word for a camera that came closer, and leaves it out when there is no room", () => {
    const resting = wallWindow(supercar[2], desktop, heroEye(supercar, desktop));
    expect(sizeWord(11, resting, resting.width / 2)).toBeCloseTo(sizeWord(11, resting) / 2);
    expect(sizeWord(11, resting, resting.width * 2)).toBe(sizeWord(11, resting));
    expect(sizeWord(40, resting)).toBe(0);
    expect(sizeWord(11, { ...resting, top: 0.3 })).toBe(0);
  });

  it("keeps the letters' heads above the roof, under the heading and off the floor", () => {
    const eye = heroEye(offRoader, desktop);
    const window = wallWindow(offRoader[2], desktop, eye);
    const height = sizeWord(9, window);
    const centre = raiseWord(height, window);
    expect(centre + height / 2).toBeGreaterThan(window.roof);
    expect(centre + height / 2).toBeLessThan(window.top);
    expect(centre - height / 2).toBeGreaterThan(0);

    // Looking down from high up nothing of the wall is behind the roof: the word rests on the floor line.
    const above: Eye = { height: 12, toCar: 1.5, tilt: 1.4 };
    const low = raiseWord(height, wallWindow(offRoader[2], desktop, above));
    expect(low - height / 2).toBeGreaterThan(0);
    expect(low).toBeLessThan(centre);
  });
});
