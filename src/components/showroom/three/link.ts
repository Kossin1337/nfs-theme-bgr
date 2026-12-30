import type { Group } from "three";
import type { Car } from "../../../data/fleet";

export type ViewName = "hero" | "front" | "side" | "rear" | "top" | "wheel";

/** What a visitor can do by touching the car itself. */
export type CarPart = "paint" | "wheel" | "lights";

/** A car that has just come on stage. */
export interface Arrival {
  car: Car;
  /** Grows with every arrival, so the same car coming back still counts as new. */
  serial: number;
  /** 1 when it follows the previous car in the line-up, -1 when it precedes it, 0 at the start. */
  from: -1 | 0 | 1;
  /** A change of brand, or the very first car: a slightly bigger entrance. */
  big: boolean;
  /** The model has lamps that can be switched. */
  lights: boolean;
}

/** Seconds the turntable waits after the visitor did something. */
export const RESUME = { drag: 4, view: 8, reset: 1.2 };

/**
 * The few live values the camera, the turntable and the clickable car share.
 * They change every frame, so they live outside React state.
 */
export class StageLink {
  /** Turntable angle of the car on stage. */
  yaw = 0;
  /** Current turning speed, radians per second. */
  spin = 0;
  /** Seconds left before the turntable may turn again. */
  hold = 0;
  /** The camera is at a wheel: the turntable stays put so the wheel doesn't swing away. */
  closeUp = false;
  /** Strength of the light pulse the next arrival sends across the floor, 0 for none. */
  pulse = 0;
  /** Seconds until the car that is leaving has cleared the middle of the stage. */
  clear = 0;
  /** Tyre smoke left on the floor since the last frame (Smoke.tsx). */
  puffs: { x: number; z: number; power: number }[] = [];
  /** How brightly the stage is lit: 1 with a car standing on it, lower while cars change places, a little above 1 for the flash of an arrival. */
  light = 1;
  /** When the view was last reset by a double click or tap, so that tap doesn't also count as a click on the car. */
  resetAt = -1e9;
  /** The car on stage, in its own coordinates: nose to +Z, wheels on y = 0. */
  car: Group | null = null;

  pause(seconds: number) {
    this.hold = Math.max(this.hold, seconds);
  }
}
