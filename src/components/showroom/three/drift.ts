import { MathUtils } from "three";

/** Where a sliding car is: metres on the floor plan and its heading, 0 along +Z. */
export interface DriftPose {
  x: number;
  z: number;
  heading: number;
  /** Metres its wheels have rolled. */
  rolled: number;
  /** Angle of the front wheels to the car, positive to the left: opposite lock. */
  steer: number;
  /** How hard the tyres smoke, 0 to 1. */
  smoke: number;
}

/** Sideways angle of a car in full slide, radians. */
export const SLIP = { in: 0.62, out: 0.5 };
/** As far as front wheels turn. */
const LOCK = 0.4;
/** Metres the leaving car covers: far enough to be gone in the dark. */
const AWAY = 17;
const STEPS = 90;

/** Shortest turn from one heading to another. */
export const turnTo = (from: number, to: number) => MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;

/** Where the driver points the front wheels while the car hangs sideways by `slip`: along the way it travels. */
export const oppositeLock = (slip: number) => MathUtils.clamp(-slip, -LOCK, LOCK);

/**
 * The way off the stage, starting at the origin with heading `yaw`: the driver lights up the rear
 * tyres, the tail comes round until the nose points along `out`, and the car is gone.
 * Returns the pose for any share (0 to 1) of the time it takes.
 */
export const driftOut = (yaw: number, out: number) => {
  const turn = turnTo(yaw, out);
  const side = Math.sign(turn) || 1;
  const poses: DriftPose[] = [];
  let x = 0;
  let z = 0;
  let rolled = 0;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    // The body turns first, the way it travels follows: that is what makes it a slide.
    const body = MathUtils.smootherstep(t, 0, 0.66);
    const course = MathUtils.smoothstep(t, 0.12, 0.74);
    // Held a little longer than needed, then caught.
    const over = Math.sin(Math.PI * MathUtils.clamp((t - 0.22) / 0.78, 0, 1)) ** 2;
    const heading = yaw + turn * body + side * SLIP.out * over * (0.35 + 0.65 * Math.min(1, Math.abs(turn)));
    const travel = yaw + turn * course;
    if (i) {
      const metres = (AWAY * 2.7 * ((i - 0.5) / STEPS) ** 1.7) / STEPS;
      x += Math.sin(travel) * metres;
      z += Math.cos(travel) * metres;
      // Wheelspin at first, grip later.
      rolled += metres + (6 * (1 - t) ** 2) / STEPS;
    }
    poses.push({ x, z, heading, rolled, steer: oppositeLock(heading - travel), smoke: MathUtils.smoothstep(t, 0.02, 0.16) * (1 - MathUtils.smoothstep(t, 0.6, 0.95)) });
  }
  return (share: number, into: DriftPose) => {
    const at = MathUtils.clamp(share, 0, 1) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(at));
    for (const key of ["x", "z", "heading", "rolled", "steer", "smoke"] as const) into[key] = MathUtils.lerp(poses[i][key], poses[i + 1][key], at - i);
    return into;
  };
};

/** How far sideways an arriving car hangs, 0 to 1: in full slide halfway, straight as it stops. */
export const slideIn = (progress: number) => Math.sin(Math.PI * MathUtils.clamp(progress, 0, 1) ** 0.85) ** 2;
