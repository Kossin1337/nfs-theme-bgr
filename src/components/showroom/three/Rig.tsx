import { useFrame, useThree } from "@react-three/fiber";
import { type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { type Fog, MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { type Arrival, RESUME, type StageLink, type ViewName } from "./link";
import { FOLLOW, nearestTurn, Orbit } from "./orbit";
import { anatomyOf, nearestWheel } from "./parts";

export interface SceneHandle {
  zoom: (factor: number) => void;
  view: (name: ViewName) => void;
  reset: () => void;
  /** Flies to the wheel nearest to a point on the car (in the car's own coordinates). */
  focusWheel: (point?: Vector3) => void;
}

/** Pixels of the canvas that page elements cover on each side. The car is framed in what is left. */
export interface Frame {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface RigProps {
  arrival: Arrival;
  frame: Frame;
  link: StageLink;
  reducedMotion: boolean;
  handle: Ref<SceneHandle>;
  /** The preset the camera is at, or null once the visitor moved it by hand. */
  onView: (view: ViewName | null) => void;
}

/** Where each preset looks from, relative to the car's nose. */
const ANGLES: Record<Exclude<ViewName, "wheel">, { theta: number; phi: number }> = {
  hero: { theta: 0.62, phi: 1.42 },
  front: { theta: 0, phi: 1.47 },
  side: { theta: Math.PI / 2, phi: 1.49 },
  rear: { theta: Math.PI, phi: 1.44 },
  top: { theta: Math.PI / 2, phi: 0.14 },
};

const WHEEL_PHI = 1.4;
/** Share of the free area the car may fill. */
const BREATHING = 0.93;
const UP = new Vector3(0, 1, 0);
const TURN = Math.PI * 2;
const DOUBLE_TAP_MS = 280;
const here = new Vector3();

/** Camera: orbit, zoom, preset views and the framing of the car. */
export const Rig = ({ arrival, frame, link, reducedMotion, handle, onView }: RigProps) => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const orbit = useMemo(() => new Orbit(), []);
  const view = useRef<ViewName | null>("hero");
  const arrived = useRef<number | null>(null);
  /** Second half of a two-part move, and when it starts. */
  const queued = useRef<{ wait: number; run: () => void } | null>(null);
  const shift = useRef({ x: 0, y: 0, set: false });

  const [length, width, height] = arrival.car.dimensions.map((mm) => mm / 1000);
  const diagonal = Math.hypot(length, width);

  /**
   * Distance from which every one of these points (given relative to the target) is inside
   * the free part of the canvas, seen from the given angles. Perspective counted: what is
   * nearer the lens looks bigger, which matters on small stages where the camera is close.
   */
  const fit = useCallback(
    (points: Vector3[], theta: number, phi: number) => {
      const tan = Math.tan(MathUtils.degToRad(camera.fov / 2)) * BREATHING;
      const across = (tan * Math.max(size.width - frame.left - frame.right, size.width * 0.3)) / size.height;
      const up = (tan * Math.max(size.height - frame.top - frame.bottom, size.height * 0.3)) / size.height;
      const [sinT, cosT, sinP, cosP] = [Math.sin(theta), Math.cos(theta), Math.sin(phi), Math.cos(phi)];
      let distance = 0;
      for (const { x, y, z } of points) {
        const towards = x * sinP * sinT + y * cosP + z * sinP * cosT;
        const sideways = Math.abs(x * cosT - z * sinT);
        const upwards = Math.abs(-x * cosP * sinT + y * sinP - z * cosP * cosT);
        distance = Math.max(distance, sideways / across + towards, upwards / up + towards);
      }
      return distance;
    },
    [camera, size.width, size.height, frame.left, frame.right, frame.top, frame.bottom]
  );

  const setView = useCallback(
    (next: ViewName | null) => {
      if (view.current !== next) onView(next);
      view.current = next;
    },
    [onView]
  );

  /** The whole pose of a preset for the car on stage. */
  const poseOf = useCallback(
    (name: Exclude<ViewName, "wheel">) => {
      const angles = ANGLES[name];
      if (name === "hero") {
        // The turntable shows the car from every side, so make room for a full turn:
        // the corners of the body sweep one circle on the floor, the roof a smaller one above.
        const target = new Vector3(0, height * 0.44, 0);
        const sweep = Array.from({ length: 32 }, (_, i) => {
          const angle = (i >> 1) * (Math.PI / 8);
          const radius = (diagonal / 2) * (i & 1 ? 0.62 : 1);
          return new Vector3(radius * Math.cos(angle), (i & 1 ? height : 0) - target.y, radius * Math.sin(angle));
        });
        return { ...angles, dist: fit(sweep, angles.theta, angles.phi), target };
      }
      const target = new Vector3(0, height / 2, 0);
      // From above, lay the car along the longer side of the free area.
      const upright = name === "top" && size.width - frame.left - frame.right < size.height - frame.top - frame.bottom;
      const theta = (upright ? 0 : angles.theta) + link.yaw;
      const corners = [-1, 1].flatMap((x) =>
        [-1, 1].flatMap((z) => [0, 1].map((top) => new Vector3((x * width) / 2, top * height - target.y, (z * length) / 2).applyAxisAngle(UP, link.yaw)))
      );
      return { theta, phi: angles.phi, dist: fit(corners, theta, angles.phi), target };
    },
    [fit, link, diagonal, length, width, height, size.width, size.height, frame.left, frame.right, frame.top, frame.bottom]
  );

  /** How far the camera may zoom around the whole car. */
  const roam = useCallback(() => {
    const far = poseOf("hero").dist;
    link.closeUp = false;
    orbit.limits = { phi: [0.12, 1.5], dist: [Math.max(far * 0.5, diagonal / 2 + 1), far * 1.3], theta: null };
  }, [poseOf, orbit, link, diagonal]);

  const go = useCallback(
    (name: ViewName, follow = FOLLOW.fly) => {
      if (name === "wheel") return;
      const pose = poseOf(name);
      roam();
      orbit.flyTo(name === "hero" ? { ...pose, theta: pose.theta + link.yaw } : pose, reducedMotion ? 0.001 : follow);
      queued.current = null;
      setView(name);
    },
    [poseOf, roam, orbit, link, reducedMotion, setView]
  );

  const focusWheel = useCallback(
    (point?: Vector3) => {
      const car = link.car;
      if (!car) return;
      const anatomy = anatomyOf(car, arrival.car);
      // From the button: the front wheel on the side the camera is on.
      const from = point ?? car.worldToLocal(here.copy(camera.position)).setZ(length);
      const wheel = nearestWheel(from, anatomy);
      const outward = nearestTurn(link.yaw + Math.sign(wheel.x) * (Math.PI / 2), orbit.theta);
      // Stand a little towards the end of the car, looking back along the flank.
      const lean = Math.sign(wheel.x) * Math.sign(wheel.z) * 0.5;
      const theta = outward - lean;
      // The wheel fills the free area; the rest of the car may run under the panels.
      const reach = anatomy.wheelRadius * 1.3;
      const around = [-1, 1].flatMap((y) => [-1, 1].map((z) => new Vector3(0, y * reach, z * reach * 1.25).applyAxisAngle(UP, link.yaw)));
      const dist = fit(around, theta, WHEEL_PHI);
      link.closeUp = true;
      // Never further round than the flank, or the lens would end up inside the car.
      orbit.limits = { phi: [0.5, 1.5], dist: [Math.max(1.1, dist * 0.5), dist * 1.8], theta: [outward - 1.15, outward + 1.15] };
      orbit.flyTo({ theta, phi: WHEEL_PHI, dist, target: car.localToWorld(wheel.clone()) }, reducedMotion ? 0.001 : FOLLOW.fly);
      queued.current = null;
      setView("wheel");
    },
    [link, orbit, arrival.car, camera, length, fit, reducedMotion, setView]
  );

  const reset = useCallback(() => {
    link.resetAt = performance.now();
    link.hold = RESUME.reset;
    go("hero");
  }, [link, go]);

  // The pointer listeners below outlive arrivals and resizes: a drag must not be cut off when `reset` changes.
  const resetNow = useRef(reset);
  useEffect(() => {
    resetNow.current = reset;
  }, [reset]);

  // A new car: glide to the hero angle. New space around the car: keep the angle, refit the distance.
  useEffect(() => {
    const first = arrived.current === null;
    const isNew = arrived.current !== arrival.serial;
    arrived.current = arrival.serial;
    if (!isNew) {
      if (view.current === "wheel") focusWheel(link.car?.worldToLocal(here.copy(orbit.goal.target)));
      else if (view.current) go(view.current);
      else {
        const { dist, target } = poseOf("hero");
        roam();
        orbit.flyTo({ dist, target }, reducedMotion ? 0.001 : FOLLOW.fly);
      }
      return;
    }
    // The turntable starts again from zero under a new car (Transition.tsx); the camera must not aim by the old angle.
    link.yaw = 0;
    link.spin = 0;
    go("hero");
    if (arrival.big && !first && !reducedMotion) {
      // A bigger moment: meet the car low and close, then pull back.
      const hero = orbit.goal;
      orbit.flyTo({ theta: hero.theta - 0.42, phi: 1.5, dist: hero.dist * 0.86 });
      queued.current = { wait: 0.95, run: () => go("hero", FOLLOW.slow) };
    }
    if (first || reducedMotion) orbit.snap();
    // Only an arrival or new framing starts a move; the other values change together with `go`.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [arrival.serial, go]);

  useEffect(() => {
    const el = gl.domElement;
    // Vertical swipes scroll the page; horizontal ones turn the car.
    el.style.touchAction = "pan-y";
    const pointers = new Map<number, { x: number; y: number }>();
    const speed = { theta: 0, phi: 0, at: 0 };
    const tap = { at: 0, x: 0, y: 0 };
    let grabbed = false;
    /** The camera is in the visitor's hand: set by the first real movement, not by the press. */
    let held = false;
    let travel = 0;
    let downAt = 0;
    let spread = 0;

    const gap = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const take = () => {
      if (held) return;
      held = true;
      queued.current = null;
      orbit.grab();
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      el.setPointerCapture(event.pointerId);
      grabbed = true;
      link.pause(RESUME.drag);
      if (pointers.size === 1) {
        // A press may still become a click on the car or a scroll of the page: the camera keeps its course.
        held = false;
        travel = 0;
        downAt = event.timeStamp;
        speed.theta = speed.phi = 0;
      } else {
        take();
        spread = gap();
      }
    };
    const move = (event: PointerEvent) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      link.pause(RESUME.drag);
      if (pointers.size > 1) {
        const next = gap();
        if (spread > 0 && next > 0) orbit.dolly(spread / next);
        spread = next;
        return;
      }
      travel += Math.abs(dx) + Math.abs(dy);
      if (travel < 4) return;
      take();
      // A full turn for a drag as long as the stage is high, as people expect from 3D viewers.
      const theta = (-dx * TURN) / el.clientHeight;
      const phi = (-dy * TURN) / el.clientHeight;
      orbit.rotate(theta, phi);
      const elapsed = Math.max(event.timeStamp - speed.at, 1) / 1000;
      speed.theta = MathUtils.lerp(speed.theta, theta / elapsed, 0.5);
      speed.phi = MathUtils.lerp(speed.phi, phi / elapsed, 0.5);
      speed.at = event.timeStamp;
      if (travel > 6 && view.current !== "wheel") setView(null);
    };
    const up = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return;
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
      if (pointers.size) return;
      const still = event.timeStamp - speed.at > 80;
      // A cancelled touch became a page scroll: the car must not spin off with it.
      if (event.type === "pointerup" && !still && !reducedMotion) orbit.coast(speed.theta, speed.phi);
      if (event.pointerType === "mouse" || event.type !== "pointerup" || travel > 10 || event.timeStamp - downAt > 300) return;
      const again = event.timeStamp - tap.at < DOUBLE_TAP_MS && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 32;
      tap.at = again ? 0 : event.timeStamp;
      tap.x = event.clientX;
      tap.y = event.clientY;
      if (again) resetNow.current();
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") grabbed = false;
    };
    // The wheel scrolls the page until the visitor has actually grabbed the car.
    // A pinch on a trackpad arrives as ctrl + wheel and can only mean zoom.
    const wheel = (event: WheelEvent) => {
      if (!grabbed && !event.ctrlKey) return;
      const before = orbit.goal.dist;
      const pixels = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
      orbit.dolly(Math.exp(MathUtils.clamp(pixels, -240, 240) * (event.ctrlKey ? 0.008 : 0.0016)), FOLLOW.glide);
      // At the end of the zoom the wheel belongs to the page again.
      if (orbit.goal.dist === before && !event.ctrlKey) {
        grabbed = false;
        return;
      }
      event.preventDefault();
      queued.current = null;
      link.pause(RESUME.drag);
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    const twice = () => resetNow.current();
    el.addEventListener("dblclick", twice);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("dblclick", twice);
      el.removeEventListener("wheel", wheel);
    };
  }, [gl, orbit, link, reducedMotion, setView]);

  useImperativeHandle(
    handle,
    () => ({
      zoom: (factor) => {
        orbit.dolly(factor, FOLLOW.glide);
        link.pause(RESUME.drag);
      },
      view: (name) => {
        link.pause(RESUME.view);
        if (name === "wheel") focusWheel();
        else go(name);
      },
      reset,
      focusWheel,
    }),
    [orbit, link, go, reset, focusWheel]
  );

  useFrame(({ scene }, delta) => {
    const step = Math.min(delta, 0.05);
    const next = queued.current;
    if (next && (next.wait -= step) <= 0) {
      queued.current = null;
      next.run();
    }
    // The table turns again: a preset framed the car from one side only, so pull back to where a full turn fits.
    if (view.current && view.current !== "wheel" && Math.abs(link.spin) > 0.02) {
      if (view.current !== "hero") {
        const { phi, dist, target } = poseOf("hero");
        orbit.flyTo({ phi, dist, target }, FOLLOW.slow);
      }
      setView(null);
    }
    orbit.update(step);
    orbit.place(camera);

    // Slide the picture so the car sits in the middle of the free area, not of the canvas.
    const x = (frame.left - frame.right) / 2;
    const y = (frame.top - frame.bottom) / 2;
    const offset = shift.current;
    const ease = offset.set && !reducedMotion ? 1 - Math.exp(-step / 0.25) : 1;
    const moved = Math.abs(x - offset.x) + Math.abs(y - offset.y) > 0.3;
    if (moved || !offset.set || camera.view?.fullWidth !== size.width || camera.view?.fullHeight !== size.height) {
      offset.x = moved ? offset.x + (x - offset.x) * ease : x;
      offset.y = moved ? offset.y + (y - offset.y) * ease : y;
      offset.set = true;
      camera.setViewOffset(size.width, size.height, -offset.x, -offset.y, size.width, size.height);
    }

    // Darkness starts just behind the car, wherever the camera is: cars drive in and out of it.
    const fog = scene.fog as Fog | null;
    if (fog) {
      fog.near = camera.position.length() + diagonal / 2 + 1.5;
      fog.far = fog.near + 9;
    }
  });

  useEffect(() => () => camera.clearViewOffset(), [camera]);

  return null;
};
