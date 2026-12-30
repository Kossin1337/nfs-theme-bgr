import { useFrame } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Camera, Color, type Group, MathUtils, ShaderMaterial, Vector3 } from "three";
import type { Car } from "../../../data/fleet";
import { directionBetween } from "../order";
import { trimModels } from "./cache";
import { CarModel } from "./CarModel";
import { type DriftPose, driftOut, oppositeLock, SLIP, slideIn } from "./drift";
import { EDGE } from "./glsl";
import { Interactive, type PartHandler } from "./Interactive";
import { LampPools } from "./LampPools";
import type { Arrival, StageLink } from "./link";
import type { CarLook } from "./look";
import { type Anatomy, anatomyOf } from "./parts";
import type { SceneHandle } from "./Rig";
import { CarShadow } from "./Stage";
import { rollWheels, type Wheel, wheelsOf } from "./wheels";

type Side = -1 | 0 | 1;

interface Slot {
  key: number;
  car: Car;
  /** Loading: not on stage yet. On: the car being shown, arriving or settled. Off: driving away. */
  phase: "loading" | "on" | "off";
  from: Side;
  big: boolean;
  /** Side of the picture the car should leave by, set when another one is chosen. */
  leave: Side;
  anatomy: Anatomy | null;
}

/** A stretch of a circle, driven forwards, that ends on the turntable with the nose along +Z. */
interface Arc {
  radius: number;
  /** Which side the circle's centre is on: 1 is the car's left. */
  bend: 1 | -1;
  /** Length of the stretch as an angle. */
  sweep: number;
}

// Every car slides in out of the dark: "next" from the right, "previous" from the left,
// a new brand from straight behind, lights on.
const ARRIVALS: Record<"next" | "previous" | "brand", Arc & { seconds: number }> = {
  next: { radius: 7.5, bend: 1, sweep: 1.45, seconds: 1.6 },
  previous: { radius: 8, bend: -1, sweep: 1.7, seconds: 1.7 },
  brand: { radius: 9, bend: -1, sweep: 1.25, seconds: 1.8 },
};
const LEAVE_SECONDS = 1.55;
/** Seconds after which the car that leaves has cleared the way for the next one. */
const CLEAR_AFTER = 0.8;
/** Which way cars leave, as seen by the camera: mostly into the depth, a little to one side. */
const WAY_OUT = { deep: 0.8, aside: 1 };
/** Seconds between two puffs of tyre smoke from each rear wheel. */
const PUFF_EVERY = 0.07;
/** Turntable speed, radians per second: about one turn a minute. */
const SPIN = 0.11;
const SETTLE_SECONDS = 2.2;
/** Frames a new car spends on stage at the size of a pinhead, so its shaders and buffers are ready before it moves. */
const WARM_UP_FRAMES = 2;
/** Headlights come on as the car stops: a flash, a blink, then steady. Seconds after the lamps first fire. */
const FLICKER = { blink: 0.07, steady: 0.16 };
/**
 * The stage lights (link.light) while cars change places: down to `low` within `down` seconds as the
 * old car pulls away, back up over the last stretch of the arrival, with a flash that dies away as the car stops.
 */
const HOUSE_LIGHTS = { low: 0.3, down: 0.3, upFrom: 0.5, flash: 0.5, flashSeconds: 0.3, follow: 0.07 };

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Position and heading on an arc, `angle` before its end. */
const along = ({ radius, bend }: Arc, angle: number) => ({
  x: bend * radius * (1 - Math.cos(angle)),
  z: -radius * Math.sin(angle),
  heading: -bend * angle,
});

const right = new Vector3();
const ahead = new Vector3();
const wheel = new Vector3();

/** The heading that takes a car out of the picture: away from the camera, towards one side. */
const wayOut = (camera: Camera, side: Side) => {
  camera.getWorldDirection(ahead).setY(0).normalize();
  right.set(-ahead.z, 0, ahead.x);
  ahead.multiplyScalar(WAY_OUT.deep).addScaledVector(right, (side || 1) * WAY_OUT.aside);
  return Math.atan2(ahead.x, ahead.z);
};

/** Tyre smoke from the rear wheels, evenly spaced in time. `due` is the time the next puff is due in. */
const smokeFrom = (car: Group, anatomy: Anatomy | null, link: StageLink, power: number, step: number, due: number) => {
  let left = due - step;
  if (power < 0.05 || !anatomy) return Math.max(left, 0);
  car.updateMatrixWorld();
  for (; left <= 0; left += PUFF_EVERY) {
    for (const rear of anatomy.wheels.slice(2)) {
      const { x, z } = wheel.copy(rear).applyMatrix4(car.matrixWorld);
      link.puffs.push({ x, z, power });
    }
  }
  return left;
};

interface SlotBodyProps {
  slot: Slot;
  /** The car the visitor has chosen, which may still be loading. */
  chosen: boolean;
  look: CarLook;
  link: StageLink;
  reducedMotion: boolean;
  rig: RefObject<SceneHandle | null>;
  onHover: PartHandler;
  onPart: PartHandler;
  onReady: (key: number, anatomy: Anatomy) => void;
  onGone: (key: number) => void;
}

/** One car and its life on stage: warm up unseen, drift in, stand on the turntable, drift off. */
const SlotBody = ({ slot, chosen, look, link, reducedMotion, rig, onHover, onPart, onReady, onGone }: SlotBodyProps) => {
  const group = useRef<Group>(null);
  /** The car without its shadow and the light it throws: only this leans and dips, those stay flat on the floor. */
  const leaning = useRef<Group>(null);
  // A car keeps the look it had when the visitor moved on: the next car's paint is not its paint.
  const [own, setOwn] = useState(look);
  if (chosen && own !== look) setOwn(look);
  // Lamps stay dark until the car has arrived; null hands them back to the visitor's switch.
  // A new brand has them on all the way: two lights coming out of the dark.
  const [lamps, setLamps] = useState<boolean | null>(slot.big ? null : false);
  const life = useRef({
    phase: "loading" as Slot["phase"],
    frames: 0,
    time: 0,
    flicker: -1,
    /** When the pulse went out, and how strong; before that, -1. */
    pulsed: -1,
    power: 0,
    /** How bright the stage was when this car set off. */
    lightFrom: 1,
    wheels: [] as Wheel[],
    /** Seconds it waits for the previous car to clear the way. */
    wait: 0,
    exit: null as ReturnType<typeof driftOut> | null,
    pose: { x: 0, z: 0, heading: 0, rolled: 0, steer: 0, smoke: 0 } as DriftPose,
    from: new Vector3(),
    /** Metres the wheels had rolled when it set off. */
    rolled: 0,
    puff: 0,
    heading: 0,
    done: false,
  });
  const arc = ARRIVALS[slot.big ? "brand" : slot.from < 0 ? "previous" : "next"];

  useFrame(({ camera }, delta) => {
    const car = group.current;
    const body = leaning.current;
    const now = life.current;
    if (!car || !body) return;
    const step = Math.min(delta, 0.05);

    if (slot.phase === "loading") {
      if (++now.frames === WARM_UP_FRAMES) {
        now.wheels = wheelsOf(car);
        onReady(slot.key, anatomyOf(car, slot.car));
      }
      return;
    }
    if (now.phase !== slot.phase) {
      now.phase = slot.phase;
      now.time = 0;
      if (slot.phase === "on") {
        car.scale.setScalar(1);
        link.yaw = 0;
        link.spin = 0;
        link.closeUp = false;
        now.wait = reducedMotion ? 0 : link.clear;
        link.hold = (reducedMotion ? 0 : arc.seconds + now.wait) + SETTLE_SECONDS;
        now.lightFrom = link.light;
      } else {
        // Not in the picture yet: nothing to see off.
        if (!car.visible || reducedMotion) {
          car.visible = false;
          now.done = true;
          onGone(slot.key);
          return;
        }
        now.from.copy(car.position);
        now.heading = car.rotation.y;
        now.exit = driftOut(now.heading, wayOut(camera, slot.leave));
        link.clear = CLEAR_AFTER;
        // From a wheel close-up the camera has to step back, or the car would drive through it.
        if (link.closeUp) rig.current?.reset();
      }
    }
    now.time += step;

    if (slot.phase === "on") {
      const progress = reducedMotion ? 1 : MathUtils.clamp((now.time - now.wait) / arc.seconds, 0, 1);
      const rest = 1 - easeOut(progress);
      const pose = along(arc, arc.sweep * rest);
      // Out of sight until it moves: on a very wide stage its starting point would be in the picture.
      car.visible = progress > 0;
      car.position.set(pose.x, 0, pose.z);
      // Tail out: the nose points further into the bend than the car travels, until it catches itself.
      const slide = slideIn(progress);
      car.rotation.y = pose.heading + arc.bend * SLIP.in * slide + link.yaw;
      now.rolled = -arc.radius * arc.sweep * rest;
      rollWheels(now.wheels, now.rolled, oppositeLock(arc.bend * SLIP.in * slide));
      // Braking: the nose dips while the car slows down and comes back up as it stops. The body leans out of the bend.
      body.rotation.x = 0.02 * Math.sin(Math.PI * progress) * progress;
      body.rotation.z = arc.bend * 0.022 * slide;
      if (progress > 0 && progress < 1) now.puff = smokeFrom(car, slot.anatomy, link, slide * (1 - progress * 0.5), step, now.puff);
      if (progress > 0.72 && now.pulsed < 0 && !reducedMotion) {
        now.pulsed = now.time;
        now.power = slot.big ? 1 : 0.45;
        link.pulse = now.power;
      }
      if (reducedMotion) link.light = 1;
      else {
        const down = MathUtils.lerp(now.lightFrom, HOUSE_LIGHTS.low, MathUtils.smoothstep(now.time, 0, HOUSE_LIGHTS.down));
        const flash = now.pulsed < 0 ? 0 : HOUSE_LIGHTS.flash * now.power * Math.exp(-(now.time - now.pulsed) / HOUSE_LIGHTS.flashSeconds);
        const wanted = MathUtils.lerp(down, 1, MathUtils.smoothstep(progress, HOUSE_LIGHTS.upFrom, 1)) + flash;
        link.light += (wanted - link.light) * (1 - Math.exp(-step / HOUSE_LIGHTS.follow));
      }
      if (progress > 0.8 && lamps !== null) {
        if (now.flicker < 0) now.flicker = now.time;
        const since = now.time - now.flicker;
        const next = reducedMotion || since >= FLICKER.steady ? null : since < FLICKER.blink;
        if (next !== lamps) setLamps(next);
      }
      return;
    }

    if (!now.exit || now.done) return;
    const progress = Math.min(1, now.time / LEAVE_SECONDS);
    const pose = now.exit(progress, now.pose);
    car.position.set(now.from.x + pose.x, 0, now.from.z + pose.z);
    car.rotation.y = pose.heading;
    rollWheels(now.wheels, now.rolled + pose.rolled, pose.steer);
    // Pulling away: the car squats on its rear wheels and leans out of the slide.
    body.rotation.x = -0.03 * Math.sin(Math.PI * Math.min(1, progress * 1.6));
    body.rotation.z = MathUtils.damp(body.rotation.z, 0.025 * pose.smoke * Math.sign(pose.heading - now.heading), 10, step);
    now.heading = pose.heading;
    now.puff = smokeFrom(car, slot.anatomy, link, pose.smoke, step, now.puff);
    if (progress >= 1) {
      now.done = true;
      onGone(slot.key);
    }
  });

  const lit = slot.phase === "on" && own.lights && (lamps ?? true);
  const shown = useMemo(() => ({ ...own, lights: lit }), [own, lit]);

  return (
    <group ref={group} scale={0.001} position-y={0.3}>
      <group ref={leaning}>
        <Interactive enabled={slot.phase === "on"} anatomy={slot.anatomy} link={link} rig={rig} onHover={onHover} onPart={onPart}>
          <CarModel car={slot.car} look={shown} still={reducedMotion} />
        </Interactive>
      </group>
      <CarShadow car={slot.car} />
      {slot.anatomy?.lights && <LampPools car={slot.car} lit={lit} still={reducedMotion} />}
    </group>
  );
};

/** A ring of light that runs out across the floor when a car comes to a stop. */
const Pulse = ({ link }: { link: StageLink }) => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uRadius: { value: 0 }, uPower: { value: 0 }, uColor: { value: new Color("#10a8f0") } },
        vertexShader: "varying vec2 p; varying vec4 vClip; void main(){ p = position.xy; gl_Position = vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p; varying vec4 vClip; uniform float uRadius; uniform float uPower; uniform vec3 uColor;
          ${EDGE}
          void main(){
            float d = length(p) - uRadius;
            float ring = exp(-d * d / 0.004) + 0.15 * exp(-d * d / 0.5) * step(d, 0.0);
            gl_FragColor = vec4(uColor * ring * uPower * (1.0 - edge()), 1.0);
          }`,
      }),
    []
  );
  const state = useRef({ time: 1, power: 0 });
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const now = state.current;
    if (link.pulse > 0) {
      now.time = 0;
      now.power = link.pulse;
      link.pulse = 0;
    }
    if (now.time >= 1) return;
    now.time = Math.min(1, now.time + Math.min(delta, 0.05) / 0.9);
    material.uniforms.uRadius.value = 1.2 + 5.6 * easeOut(now.time);
    material.uniforms.uPower.value = now.power * (1 - now.time) ** 2;
  });

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.012} material={material} renderOrder={3}>
      <circleGeometry args={[7.5, 96]} />
    </mesh>
  );
};

interface ShowcaseProps {
  car: Car;
  look: CarLook;
  link: StageLink;
  autoRotate: boolean;
  reducedMotion: boolean;
  rig: RefObject<SceneHandle | null>;
  onHover: PartHandler;
  onPart: PartHandler;
  /** The old car has gone and the next one is still downloading. */
  onWait: () => void;
  /** A car is on stage: its model is loaded and its entrance has begun. */
  onArrive: (arrival: Arrival) => void;
}

/**
 * The cars on stage. Choosing a car sends the current one off at once; the new one comes as soon
 * as its model has loaded and the way is clear. Any number of quick choices in a row end with the
 * last one on stage and nothing left behind.
 */
export const Showcase = ({ car, look, link, autoRotate, reducedMotion, rig, onHover, onPart, onWait, onArrive }: ShowcaseProps) => {
  const [slots, setSlots] = useState<Slot[]>(() => [{ key: 0, car, phase: "loading", from: 0, big: true, leave: 0, anatomy: null }]);

  // The newest slot that isn't leaving is the visitor's current choice.
  const current = slots.findLast(({ phase }) => phase !== "off");
  if (current?.car.id !== car.id) {
    const before = (current ?? slots.at(-1))?.car;
    const key = Math.max(-1, ...slots.map((slot) => slot.key)) + 1;
    const from = before ? directionBetween(before, car) : 0;
    // Enter right, exit left. A car that was still loading is no longer wanted.
    const leaving = slots.filter(({ phase }) => phase !== "loading").map((slot): Slot => (slot.phase === "on" ? { ...slot, phase: "off", leave: from > 0 ? -1 : 1 } : slot));
    setSlots([...leaving, { key, car, phase: "loading", from, big: before?.brand !== car.brand, leave: 0, anatomy: null }]);
  }

  const ready = useCallback(
    (key: number, anatomy: Anatomy) =>
      setSlots((previous) => previous.map((slot) => (slot.key === key && slot.phase === "loading" ? { ...slot, phase: "on", anatomy } : slot))),
    []
  );
  const gone = useCallback((key: number) => setSlots((previous) => previous.filter((slot) => slot.key !== key)), []);

  // Until the first car drives in, the stage waits in half-light.
  useLayoutEffect(() => {
    if (!reducedMotion) link.light = HOUSE_LIGHTS.low;
    // Only when the stage is built: later the arrivals set the light.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [link]);

  const staged = slots.find(({ phase }) => phase === "on");
  useEffect(() => {
    if (staged) onArrive({ car: staged.car, serial: staged.key, from: staged.from, big: staged.big, lights: !!staged.anatomy?.lights });
    // One announcement per arrival, whatever else re-renders.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [staged?.key]);

  const onStage = slots.map((slot) => slot.car.id).join();
  useEffect(() => trimModels(onStage.split(",")), [onStage]);

  const waited = useRef(false);
  // The turntable: eases in and out instead of starting with a jerk.
  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    if (link.hold > 0) link.hold -= step;
    if (link.clear > 0) link.clear -= step;
    if (staged) waited.current = false;
    else if (!waited.current && slots.every(({ phase }) => phase === "loading")) {
      waited.current = true;
      onWait();
    }
    // An empty stage waits in half-light; a car on it sets the light itself.
    if (!staged && !reducedMotion) link.light += (HOUSE_LIGHTS.low - link.light) * (1 - Math.exp(-step / HOUSE_LIGHTS.down));
    const wanted = autoRotate && !link.closeUp && link.hold <= 0 ? SPIN : 0;
    link.spin += (wanted - link.spin) * (1 - Math.exp(-step / 0.6));
    link.yaw += link.spin * step;
  });

  return (
    <>
      {slots.map((slot) => (
        <Suspense key={slot.key} fallback={null}>
          <SlotBody
            slot={slot}
            chosen={slot.car.id === car.id && slot.phase !== "off"}
            look={look}
            link={link}
            reducedMotion={reducedMotion}
            rig={rig}
            onHover={onHover}
            onPart={onPart}
            onReady={ready}
            onGone={gone}
          />
        </Suspense>
      ))}
      <Pulse link={link} />
    </>
  );
};
