import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { CarModel } from "../src/components/showroom/three/CarModel";
import { Studio } from "../src/components/showroom/three/Studio";
import { SHOWROOM } from "../src/data/fleet";

const angle = (Number(new URLSearchParams(location.search).get("angle") ?? 40) * Math.PI) / 180;

/** Tells the script which car is on stage once its model has loaded. */
const Ready = ({ id }: { id: string }) => {
  useEffect(() => void Object.assign(window, { onStage: id }), [id]);
  return null;
};

/** Photo booth driven by tools/thumbs.mjs; ?angle= turns the camera. */
const Booth = () => {
  const [id, setId] = useState<string>();
  Object.assign(window, { shoot: setId, carIds: SHOWROOM.map((car) => car.id) });
  const car = SHOWROOM.find((candidate) => candidate.id === id);
  if (!car) return null;
  const distance = 13 * Math.max(1, car.dimensions[2] / 1950);
  return (
    <Canvas
      key={car.id}
      dpr={1}
      frameloop="demand"
      gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
      camera={{ fov: 14, position: [Math.sin(angle) * distance, 2.66, Math.cos(angle) * distance] }}
      onCreated={({ camera }) => camera.lookAt(0, 0.78, 0)}
    >
      <Suspense fallback={null}>
        <Studio />
        <CarModel
          key={car.id}
          car={car}
          look={{
            paint: car.color,
            finish: "metallic",
            rims: "#a9adb1",
            calipers: "#d11220",
            lights: true,
          }}
        />
        <Ready id={car.id} />
      </Suspense>
    </Canvas>
  );
};

createRoot(document.getElementById("root")!).render(<Booth />);
