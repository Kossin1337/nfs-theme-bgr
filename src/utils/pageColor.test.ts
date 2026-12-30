import { expect, test } from "vitest";
import { FLEET } from "../data/fleet";
import { paintPage, pageNow, shadesOf, toHex } from "./pageColor";

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test("every car's page is as good as black, with small print easy to read on it", () => {
  for (const { id, color } of FLEET) {
    const { page, glow } = shadesOf(color);
    // White text on the glow, the lightest the background gets: well beyond the 4.5 that small print needs.
    expect(1.05 / (luminance(glow) + 0.05), id).toBeGreaterThan(15);
    expect(Math.max(...page), id).toBeLessThan(0.05);
    // The stage undoes the film curve for the page colour, which works up to here (three/page.ts).
    expect(Math.min(...page), id).toBeLessThan(0.2);
  }
});

test("the shade keeps the hue of the paint", () => {
  const [r, g, b] = shadesOf("#c40a12").page;
  expect(r).toBeGreaterThan(g * 1.5);
  expect(r).toBeGreaterThan(b * 1.5);
  const blue = shadesOf("#1f6fd6").page;
  expect(blue[2]).toBeGreaterThan(blue[0] * 1.5);
});

test("white, black and grey cars share the neutral shade", () => {
  expect(shadesOf("#f2f2ee")).toEqual(shadesOf("#0d0f14"));
  expect(shadesOf("#ffffff")).toEqual(shadesOf("#000000"));
});

test("writes the colour where the styles and the stage read it", () => {
  paintPage("#c40a12", true);
  expect(pageNow.page).toEqual(shadesOf("#c40a12").page);
  expect(document.documentElement.style.getPropertyValue("--page")).toBe(toHex(shadesOf("#c40a12").page));
});
