import { MathUtils, type PerspectiveCamera, Vector3 } from "three";

export interface Pose {
  /** Compass angle around the car: 0 looks at its nose, a quarter turn at its left flank. */
  theta: number;
  /** Angle down from straight above. */
  phi: number;
  dist: number;
  target: Vector3;
}

export interface Limits {
  phi: [number, number];
  dist: [number, number];
  /** Set while the camera circles one wheel, so it can't swing through the body. */
  theta: [number, number] | null;
}

/** How quickly the camera catches up with its goal, as a time constant in seconds. */
export const FOLLOW = { drag: 0.07, glide: 0.3, fly: 0.42, slow: 0.75 };

/** Lowest the lens may get: it never dips under the floor. */
const FLOOR = 0.12;

/** The equivalent of `angle` that is nearest to `from`, so turns take the short way round. */
export const nearestTurn = (angle: number, from: number) => angle + Math.round((from - angle) / (Math.PI * 2)) * Math.PI * 2;

/**
 * An orbiting camera described by angles and a distance. It always eases towards a goal,
 * which is what a drag, a pinch, the buttons and the animated moves all write to.
 */
export class Orbit {
  theta = 0;
  phi = 1.4;
  dist = 10;
  target = new Vector3();
  goal: Pose = { theta: 0, phi: 1.4, dist: 10, target: new Vector3() };
  limits: Limits = { phi: [0.12, 1.5], dist: [1, 30], theta: null };
  private follow = FOLLOW.fly;

  private clamp() {
    const { goal, limits } = this;
    goal.phi = MathUtils.clamp(goal.phi, ...limits.phi);
    goal.dist = MathUtils.clamp(goal.dist, ...limits.dist);
    if (limits.theta) goal.theta = MathUtils.clamp(goal.theta, ...limits.theta);
  }

  /** Animated move. Missing parts of the pose stay as they are. */
  flyTo(pose: Partial<Pose>, follow = FOLLOW.fly) {
    const { goal } = this;
    if (pose.theta !== undefined) goal.theta = nearestTurn(pose.theta, this.theta);
    if (pose.phi !== undefined) goal.phi = pose.phi;
    if (pose.dist !== undefined) goal.dist = pose.dist;
    if (pose.target) goal.target.copy(pose.target);
    this.follow = follow;
    this.clamp();
  }

  /** Jump to the goal without animation. */
  snap() {
    const { goal } = this;
    this.theta = goal.theta;
    this.phi = goal.phi;
    this.dist = goal.dist;
    this.target.copy(goal.target);
  }

  /** A hand took over: forget any move in progress and follow the hand closely. */
  grab() {
    const { goal } = this;
    goal.theta = this.theta;
    goal.phi = this.phi;
    goal.dist = this.dist;
    goal.target.copy(this.target);
    this.follow = FOLLOW.drag;
  }

  rotate(theta: number, phi: number) {
    this.goal.theta += theta;
    this.goal.phi += phi;
    this.clamp();
  }

  /** Let go while moving: the camera coasts on for a moment. */
  coast(theta: number, phi: number) {
    this.rotate(theta * FOLLOW.glide, phi * FOLLOW.glide);
    this.follow = FOLLOW.glide;
  }

  dolly(factor: number, follow = FOLLOW.drag) {
    this.goal.dist *= factor;
    this.follow = follow;
    this.clamp();
  }

  update(delta: number) {
    const { goal } = this;
    const k = 1 - Math.exp(-delta / this.follow);
    this.theta += (goal.theta - this.theta) * k;
    this.phi += (goal.phi - this.phi) * k;
    this.dist += (goal.dist - this.dist) * k;
    this.target.lerp(goal.target, k);
  }

  place(camera: PerspectiveCamera) {
    const { theta, dist, target } = this;
    // Keep the lens above the floor even when the target sits low, as it does at a wheel.
    const phi = Math.min(this.phi, Math.acos(MathUtils.clamp((FLOOR - target.y) / dist, -1, 1)));
    const flat = dist * Math.sin(phi);
    camera.position.set(target.x + flat * Math.sin(theta), target.y + dist * Math.cos(phi), target.z + flat * Math.cos(theta));
    camera.lookAt(target);
  }
}

/** Where the camera rests: a front three-quarter view, relative to the car's nose. */
export const HERO = { theta: 0.62, phi: 1.42 };
/** Share of the free area the car may fill. */
export const BREATHING = 0.93;
