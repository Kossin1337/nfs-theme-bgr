import { expect, test } from "vitest";
import { Color } from "three";
import { beforeFilm } from "./page";

/** The dark end of NeutralToneMapping, as three's shader has it. */
const film = ({ r, g, b }: Color) => {
  const x = Math.min(r, g, b);
  const offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  return [r - offset, g - offset, b - offset];
};

test("the film curve turns the stage colour into the page colour", () => {
  for (const hex of ["#050005", "#1f0c08", "#12151a", "#08101f", "#2b2b33"]) {
    const page = new Color(hex);
    film(beforeFilm(page.clone())).forEach((part, i) => expect(part).toBeCloseTo([page.r, page.g, page.b][i], 6));
  }
});
