import { AdaptiveDpr } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import type { Car } from "../../../data/fleet";
import { CarModel } from "./CarModel";
import { Effects } from "./Effects";
import type { CarLook } from "./look";
import { Rig, type RigProps } from "./Rig";
import { CarShadow, Stage } from "./Stage";
import { Studio } from "./Studio";
import { Entrance } from "./Transition";

export type { SceneHandle } from "./Rig";

interface SceneProps extends RigProps {
  car: Car;
  look: CarLook;
  /** Rendering stops completely while the section is off screen. */
  active: boolean;
  /** Mirror floor; skipped on phones and tablets. */
  reflections: boolean;
}

/** Puts the pieces together. Camera: Rig. Car arrival: Transition. Surroundings: Stage, Studio, Effects. */
const Scene = ({ car, look, active, autoRotate, reflections, panels, handle }: SceneProps) => {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 28, position: [5.4, 1.9, 7.6], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      // By default sizing waits for a pause in scrolling anywhere on the page. The brand
      // ticker never stops scrolling, so the canvas would never get a size.
      resize={{ scroll: false, debounce: 0 }}
    >
      <color attach="background" args={["#050005"]} />
      <AdaptiveDpr />
      <Suspense fallback={null}>
        <Studio />
        <Entrance key={car.id}>
          <CarModel car={car} look={look} />
          <CarShadow car={car} />
        </Entrance>
      </Suspense>
      <Stage car={car} look={look} reflections={reflections} />
      <Effects car={car} look={look} reflections={reflections} />
      <Rig car={car} autoRotate={autoRotate} panels={panels} handle={handle} />
    </Canvas>
  );
};

export default Scene;
