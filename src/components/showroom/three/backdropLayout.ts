import { MathUtils } from "three";
import { EDGE_FROM } from "./glsl";
import { BREATHING, HERO } from "./orbit";

/** Radius of the wall behind the turntable, metres. */
export const WALL = 9.5;

// The size of the lettering is set for the camera's resting place, with the circle Rig.tsx keeps
// free for a full turn of the car.

/** Car length, width and height, metres. */
type Size3 = [number, number, number];

export interface Viewport {
  /** The canvas, CSS pixels. */
  width: number;
  height: number;
  /** Pixels of it that page elements cover on each side (Rig.tsx). */
  top: number;
  right: number;
  bottom: number;
  left: number;
  /** Vertical field of view of the camera, degrees. */
  fov: number;
}

/** Where a camera is, as far as the wall behind the car is concerned. */
export interface Eye {
  /** Height above the floor, metres. */
  height: number;
  /** Distance to the middle of the turntable, along the floor. */
  toCar: number;
  /** How far it looks down, radians. */
  tilt: number;
}

/** The resting camera: the same sum the Rig does to frame a car. */
export const heroEye = ([length, width, height]: Size3, view: Viewport): Eye => {
  const tan = Math.tan(MathUtils.degToRad(view.fov / 2)) * BREATHING;
  const across = (tan * Math.max(view.width - view.left - view.right, view.width * 0.3)) / view.height;
  const up = (tan * Math.max(view.height - view.top - view.bottom, view.height * 0.3)) / view.height;
  const [sinT, cosT, sinP, cosP] = [Math.sin(HERO.theta), Math.cos(HERO.theta), Math.sin(HERO.phi), Math.cos(HERO.phi)];
  const diagonal = Math.hypot(length, width);
  let distance = 0;
  for (let i = 0; i < 32; i++) {
    const angle = (i >> 1) * (Math.PI / 8);
    const radius = (diagonal / 2) * (i & 1 ? 0.62 : 1);
    const [x, y, z] = [radius * Math.cos(angle), (i & 1 ? height : 0) - height * 0.44, radius * Math.sin(angle)];
    const towards = x * sinP * sinT + y * cosP + z * sinP * cosT;
    const sideways = Math.abs(x * cosT - z * sinT);
    const upwards = Math.abs(-x * cosP * sinT + y * sinP - z * cosP * cosT);
    distance = Math.max(distance, sideways / across + towards, upwards / up + towards);
  }
  return { height: height * 0.44 + distance * cosP, toCar: distance * sinP, tilt: Math.PI / 2 - HERO.phi };
};

export interface WallWindow {
  /** Width of wall seen between the panels, metres. */
  width: number;
  /** Height on the wall where the free area ends, or where the picture begins to fade if that comes first. */
  top: number;
  /** Height on the wall that the car's roof reaches up to. */
  roof: number;
}

/**
 * The stretch of wall straight behind a car `carHeight` tall that a camera sees between the panels.
 * Written into `window` when one is given: this runs every frame.
 */
export const wallWindow = (carHeight: number, view: Viewport, eye: Eye, window: WallWindow = { width: 0, top: 0, roof: 0 }): WallWindow => {
  const toWall = eye.toCar + WALL;
  // Tangent of the angle one pixel covers, near the middle of the picture.
  const pixel = (2 * Math.tan(MathUtils.degToRad(view.fov / 2))) / view.height;
  // The Rig puts the camera's axis in the middle of the free area.
  const axis = view.top + (view.height - view.top - view.bottom) / 2;
  const ceiling = Math.max(view.top, ((1 - EDGE_FROM) / 2) * view.height);
  window.width = pixel * (view.width - view.left - view.right) * Math.hypot(toWall, eye.height);
  window.top = eye.height + toWall * Math.tan(Math.atan(pixel * (axis - ceiling)) - eye.tilt);
  window.roof = eye.height - ((eye.height - carHeight) * toWall) / Math.max(eye.toCar, 0.5);
  return window;
};

/** Share of the free width the word may take. */
const SPAN = 0.84;
/** Letters taller than this stop being a backdrop. */
const TALLEST = 1.7;
/** Letters smaller than this are not worth drawing. */
const SMALLEST = 0.28;
/** Clear space under the top of the free area and above the floor. */
const MARGIN = 0.12;

/**
 * Size of a word `aspect` times as wide as its letters are high: as large as the stretch of wall
 * the resting camera sees allows. A camera that has come closer sees less wall between the
 * panels (`widthNow`); the word shrinks with it rather than run under them.
 */
export const sizeWord = (aspect: number, resting: WallWindow, widthNow = resting.width) => {
  const height = Math.min((Math.min(resting.width, widthNow) * SPAN) / aspect, TALLEST, resting.top - 2 * MARGIN);
  return height >= SMALLEST ? height : 0;
};

/**
 * Height of the middle of letters `height` tall, for the camera as it stands now: they rise
 * from behind the roof of the car, about a third of them hidden, and never reach into the
 * heading above the stage or below the floor.
 */
export const raiseWord = (height: number, now: WallWindow) =>
  MathUtils.clamp(now.roof + height * 0.18, MARGIN + height / 2, Math.max(now.top - MARGIN - height / 2, MARGIN + height / 2));
