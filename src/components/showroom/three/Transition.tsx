import { useFrame } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Camera, Color, type Group, MathUtils, ShaderMaterial, Vector3 } from "three";
import type { Car } from "../../../data/fleet";
import { directionBetween } from "../order";
import { trimModels } from "./cache";
import { CarModel } from "./CarModel";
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
  /** Side of the picture the car should leave by, set when its successor is ready. */
  leave: Side;
  anatomy: Anatomy | null;
}

/** A stretch of a circle driven along the car's own axis. */
interface Arc {
  radius: number;
  /** Which side the circle's centre is on: 1 is the car's left. */
  bend: 1 | -1;
  /** 1 drives forwards along it, -1 backwards. */
  gear: 1 | -1;
  /** Length of the stretch as an angle. */
  sweep: number;
}

// "Next" drives in from the right and turns its nose to the camera. "Previous" is the same film
// run backwards: the car backs in from the left, which keeps it clear of the one leaving at the
// back. A new brand drives straight out of the dark, lights on.
const ARRIVALS: Record<"next" | "previous" | "brand", Arc & { seconds: number }> = {
  next: { radius: 7, bend: 1, gear: -1, sweep: 1.4, seconds: 1.4 },
  previous: { radius: 7, bend: -1, gear: 1, sweep: 1.3, seconds: 1.4 },
  brand: { radius: 9, bend: -1, gear: -1, sweep: 1.2, seconds: 1.75 },
};
const LEAVE_SECONDS = 0.75;
/** Head start of the car that leaves, so the two never share the middle of the stage. */
const ARRIVE_AFTER = 0.32;
const LEAVE: Pick<Arc, "radius" | "sweep"> = { radius: 8, sweep: 1.45 };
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
const easeIn = (t: number) => t ** 1.8;

/** Position and heading after driving `angle` along an arc that starts at the origin facing +Z. */
const along = ({ radius, bend, gear }: Arc, angle: number) => ({
  x: bend * radius * (1 - Math.cos(angle)),
  z: gear * radius * Math.sin(angle),
  heading: bend * gear * angle,
});

/** Metres rolled forwards at that point of the arc; the wheels come to rest the way the file has them. */
const driven = ({ radius, gear }: Arc, angle: number) => gear * radius * angle;

const point = new Vector3();
const right = new Vector3();
const ahead = new Vector3();

/**
 * The way out for a car with heading `yaw`: forwards or backwards, bending left or right.
 * It never drives at the camera, and it keeps to the side the next car does not come from.
 */
const wayOut = (camera: Camera, yaw: number, prefer: Side): Arc => {
  camera.getWorldDirection(ahead).setY(0).normalize();
  right.set(-ahead.z, 0, ahead.x);
  let best: Arc = { ...LEAVE, gear: 1, bend: 1 };
  let bestScore = -Infinity;
  for (const gear of [1, -1] as const) {
    for (const bend of [1, -1] as const) {
      const arc = { ...LEAVE, gear, bend };
      let score = 0;
      for (const part of [0.45, 0.75, 1]) {
        const { x, z } = along(arc, LEAVE.sweep * part);
        point.set(x * Math.cos(yaw) + z * Math.sin(yaw), 0, z * Math.cos(yaw) - x * Math.sin(yaw));
        const sideways = point.dot(right);
        const closer = -point.dot(ahead);
        score += (prefer ? sideways * prefer : Math.abs(sideways)) - Math.max(0, closer - 1) * 6;
      }
      if (score > bestScore) [best, bestScore] = [arc, score];
    }
  }
  return best;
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

/** One car and its life on stage: warm up unseen, drive in, stand on the turntable, drive off. */
const SlotBody = ({ slot, chosen, look, link, reducedMotion, rig, onHover, onPart, onReady, onGone }: SlotBodyProps) => {
  const group = useRef<Group>(null);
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
    exit: null as Arc | null,
    from: new Vector3(),
    yaw: 0,
    done: false,
  });
  const arc = ARRIVALS[slot.big ? "brand" : slot.from < 0 ? "previous" : "next"];

  useFrame(({ camera }, delta) => {
    const car = group.current;
    const now = life.current;
    if (!car) return;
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
        // Turn first, then pitch: the nose dips along the car, whichever way it faces.
        car.rotation.order = "YXZ";
        link.yaw = 0;
        link.spin = 0;
        link.closeUp = false;
        link.hold = (reducedMotion ? 0 : arc.seconds + ARRIVE_AFTER) + SETTLE_SECONDS;
        now.lightFrom = link.light;
      } else {
        now.from.copy(car.position);
        now.yaw = car.rotation.y;
        now.exit = wayOut(camera, now.yaw, slot.leave);
      }
    }
    now.time += step;

    if (slot.phase === "on") {
      const wait = slot.from === 0 ? 0 : ARRIVE_AFTER;
      const progress = reducedMotion ? 1 : MathUtils.clamp((now.time - wait) / arc.seconds, 0, 1);
      const rest = 1 - easeOut(progress);
      const pose = along(arc, arc.sweep * rest);
      // Out of sight until it moves: on a very wide stage its starting point would be in the picture.
      car.visible = progress > 0;
      car.position.set(pose.x, 0, pose.z);
      car.rotation.y = pose.heading + link.yaw;
      rollWheels(now.wheels, driven(arc, arc.sweep * rest));
      // Braking: the nose dips while the car slows down and comes back up as it stops.
      car.rotation.x = -arc.gear * 0.02 * Math.sin(Math.PI * progress) * progress;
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
    const progress = reducedMotion ? 1 : Math.min(1, now.time / LEAVE_SECONDS);
    const angle = now.exit.sweep * easeIn(progress);
    const pose = along(now.exit, angle);
    rollWheels(now.wheels, driven(now.exit, angle));
    const cos = Math.cos(now.yaw);
    const sin = Math.sin(now.yaw);
    car.position.set(now.from.x + pose.x * cos + pose.z * sin, 0, now.from.z + pose.z * cos - pose.x * sin);
    car.rotation.y = now.yaw + pose.heading;
    // Pulling away: the car squats on its driven end.
    car.rotation.x = -now.exit.gear * 0.025 * Math.sin(Math.PI * Math.min(1, progress * 1.6));
    if (progress >= 1) {
      now.done = true;
      onGone(slot.key);
    }
  });

  const lit = slot.phase === "on" && own.lights && (lamps ?? true);
  const shown = useMemo(() => ({ ...own, lights: lit }), [own, lit]);

  return (
    <group ref={group} scale={0.001} position-y={0.3}>
      <Interactive enabled={slot.phase === "on"} anatomy={slot.anatomy} link={link} rig={rig} onHover={onHover} onPart={onPart}>
        <CarModel car={slot.car} look={shown} still={reducedMotion} />
      </Interactive>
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
  /** A car is on stage: its model is loaded and its entrance has begun. */
  onArrive: (arrival: Arrival) => void;
}

/**
 * The cars on stage. Choosing a car starts loading it while the current one stays; once
 * it is ready the old car drives off and the new one drives on. Any number of quick
 * choices in a row end with the last one on stage and nothing left behind.
 */
export const Showcase = ({ car, look, link, autoRotate, reducedMotion, rig, onHover, onPart, onArrive }: ShowcaseProps) => {
  const [slots, setSlots] = useState<Slot[]>(() => [{ key: 0, car, phase: "loading", from: 0, big: true, leave: 0, anatomy: null }]);

  // The newest slot that isn't leaving is the visitor's current choice.
  const current = slots.findLast(({ phase }) => phase !== "off");
  if (current?.car.id !== car.id) {
    const staged = slots.find(({ phase }) => phase === "on");
    const kept = slots.filter(({ phase }) => phase !== "loading");
    if (staged?.car.id === car.id) setSlots(kept);
    else {
      const before = staged?.car ?? current?.car;
      const key = Math.max(-1, ...slots.map((slot) => slot.key)) + 1;
      const from = before ? directionBetween(before, car) : 0;
      setSlots([...kept, { key, car, phase: "loading", from, big: before?.brand !== car.brand, leave: 0, anatomy: null }]);
    }
  }

  const ready = useCallback((key: number, anatomy: Anatomy) => {
    setSlots((previous) => {
      const arriving = previous.find((slot) => slot.key === key);
      if (arriving?.phase !== "loading") return previous;
      const next: Slot[] = [];
      for (const slot of previous) {
        if (slot.key === key) next.push({ ...slot, phase: "on", anatomy });
        // Enter right, exit left. Cars that were already leaving are dropped: one exit at a time.
        else if (slot.phase === "on") next.push({ ...slot, phase: "off", leave: arriving.from > 0 ? -1 : 1 });
        else if (slot.phase === "loading") next.push(slot);
      }
      return next;
    });
  }, []);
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

  // The turntable: eases in and out instead of starting with a jerk.
  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    if (link.hold > 0) link.hold -= step;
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
