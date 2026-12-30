import type { Color } from "three";
import { pageNow, type Rgb } from "../../../utils/pageColor";

/**
 * The film curve of the stage (three's neutral tone mapping) also shifts dark colours: it takes away
 * a share of their weakest channel. The page around the canvas knows no film curve, so a stage colour
 * that has to come out exactly like the page starts from what the curve will turn into it.
 * Works for colours whose weakest channel ends below 0.04 (linear), which every page shade does.
 */
export const beforeFilm = (color: Color) => {
  const weakest = Math.min(color.r, color.g, color.b);
  const lost = 0.4 * Math.sqrt(weakest) - weakest;
  return color.setRGB(color.r + lost, color.g + lost, color.b + lost);
};

const read = (color: Color, [r, g, b]: Rgb) => color.setRGB(r, g, b, "srgb");

/** The page colour of this moment for something that goes through the film curve. */
export const readPage = (color: Color) => beforeFilm(read(color, pageNow.page));
/** The same for something that does not. */
export const readRawPage = (color: Color) => read(color, pageNow.page);
export const readGlow = (color: Color) => read(color, pageNow.glow);
