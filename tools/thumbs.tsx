import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { createRoot } from "react-dom/client";

import { GeneratedCar } from "../src/components/showroom/three/CarModel";
import { GlbCar } from "../src/components/showroom/three/GlbCar";
import { Studio } from "../src/components/showroom/three/Studio";
import { FLEET } from "../src/data/fleet";

/** Photo booth driven by tools/thumbs.mjs. */
const Booth = () => {
  const [id, setId] = useState<string>();
  Object.assign(window, { shoot: setId, carIds: FLEET.map((car) => car.id) });
  const car = FLEET.find((candidate) => candidate.id === id);
  if (!car) return null;
  const Model = car.model || car.style === "mid-engine" ? GlbCar : GeneratedCar;
  return (
    <Canvas
      dpr={1}
      frameloop="demand"
      gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
      camera={{ fov: 14, position: [8.37, 2.66, 9.97] }}
      onCreated={({ camera }) => camera.lookAt(0, 0.78, 0)}
    >
      <Suspense fallback={null}>
        <Studio />
        <Model
          key={car.id}
          car={car}
          look={{
            paint: car.color,
            finish: "metallic",
            rims: "#a9adb1",
            calipers: "#d11220",
            lights: true,
            doorsOpen: false,
          }}
        />
      </Suspense>
    </Canvas>
  );
};

createRoot(document.getElementById("root")!).render(<Booth />);
