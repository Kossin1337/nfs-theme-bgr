import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useEffect, useMemo, useState } from "react";
import { Color, Fog } from "three";
import type { Car } from "../../../data/fleet";
import { Effects } from "./Effects";
import type { PartHandler } from "./Interactive";
import { type Arrival, StageLink, type ViewName } from "./link";
import type { CarLook } from "./look";
import { readPage, readRawPage } from "./page";
import { type Frame, Rig, type SceneHandle } from "./Rig";
import { Stage } from "./Stage";
import { Studio } from "./Studio";
import { Showcase } from "./Transition";

export { forgetCar, preloadCar } from "./cache";
export type { Arrival, CarPart, ViewName } from "./link";
export type { Frame, SceneHandle } from "./Rig";

export interface SceneProps {
  /** The visitor's choice. It takes the stage as soon as its model has loaded. */
  car: Car;
  look: CarLook;
  /** Rendering stops completely while the section is off screen. */
  active: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  /** Mirror floor; skipped on phones and tablets. */
  reflections: boolean;
  /** Parts of the canvas hidden behind panels and buttons. */
  frame: Frame;
  handle: RefObject<SceneHandle | null>;
  /** The stage is empty: the next car is still downloading. */
  onWait: () => void;
  onArrive: (arrival: Arrival) => void;
  onView: (view: ViewName | null) => void;
  /** The mouse rests on a part that does something, or no longer does. */
  onHover: PartHandler;
  /** A part of the car was clicked or tapped. */
  onPart: PartHandler;
  /** The graphics card dropped the scene; it has to be built again. */
  onLost: () => void;
}

/** Most pixels per CSS pixel, step by step: a device that can't keep up gives up sharpness before smoothness. */
const SHARPNESS = [1.75, 1.4, 1.1];
/** Below this many frames a second for a few seconds it steps down. Phones that save power run at 30, which is fine. */
const SMOOTH: [number, number] = [27, Infinity];

/** The graphics card can take its context back (a phone that put the tab to sleep, a driver reset). */
const ContextWatch = ({ onLost }: { onLost: () => void }) => {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [gl, onLost]);
  return null;
};

/**
 * The dark around the stage is the page itself: the canvas ends in the page colour on every side, and
 * cars drive in from and out into it. The Rig keeps the fog just behind the car.
 */
const PageColor = ({ filmed }: { filmed: boolean }) => {
  const scene = useThree((state) => state.scene);
  const { background, fog } = useMemo(() => ({ background: new Color(), fog: new Fog(0, 16, 25) }), []);
  useEffect(() => {
    scene.background = background;
    scene.fog = fog;
    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene, background, fog]);
  useFrame(() => {
    // Post-processing puts the whole picture through the film curve; without it these two skip the curve.
    (filmed ? readPage : readRawPage)(background);
    fog.color.copy(background);
  });
  return null;
};

/** Puts the pieces together. Camera: Rig. Cars coming and going: Transition. Surroundings: Stage, Studio, Effects. */
const Scene = ({ car, look, active, autoRotate, reducedMotion, reflections, frame, handle, onWait, onArrive, onView, onHover, onPart, onLost }: SceneProps) => {
  const link = useMemo(() => new StageLink(), []);
  const [arrival, setArrival] = useState<Arrival>({ car, serial: -1, from: 0, big: true, lights: false });

  const [sharpness, setSharpness] = useState(0);

  const arrive = (next: Arrival) => {
    setArrival(next);
    onArrive(next);
  };

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, SHARPNESS[sharpness]]}
      camera={{ fov: 28, position: [5.4, 1.9, 7.6], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      // By default sizing waits for a pause in scrolling anywhere on the page. The brand
      // ticker never stops scrolling, so the canvas would never get a size.
      resize={{ scroll: false, debounce: 0 }}
    >
      <PageColor filmed={reflections} />
      <PerformanceMonitor bounds={() => SMOOTH} onDecline={() => setSharpness((step) => Math.min(step + 1, SHARPNESS.length - 1))} />
      <ContextWatch onLost={onLost} />
      <Suspense fallback={null}>
        <Studio />
      </Suspense>
      <Showcase
        car={car}
        look={look}
        link={link}
        autoRotate={autoRotate}
        reducedMotion={reducedMotion}
        rig={handle}
        onHover={onHover}
        onPart={onPart}
        onWait={onWait}
        onArrive={arrive}
      />
      <Stage car={arrival.car} reflections={reflections} frame={frame} link={link} reducedMotion={reducedMotion} />
      <Effects enabled={reflections} />
      <Rig arrival={arrival} frame={frame} link={link} reducedMotion={reducedMotion} handle={handle} onView={onView} />
    </Canvas>
  );
};

export default Scene;
