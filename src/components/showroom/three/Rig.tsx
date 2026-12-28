import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { type ComponentRef, type Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { MathUtils, type PerspectiveCamera } from "three";
import type { Car } from "../../../data/fleet";

export interface SceneHandle {
  zoom: (factor: number) => void;
}

export interface RigProps {
  car: Car;
  autoRotate: boolean;
  /** Side panels cover part of the canvas on wide screens. */
  panels: boolean;
  handle: Ref<SceneHandle>;
}

/** Camera: orbit, zoom and framing of the car. */
export const Rig = ({ car, autoRotate, panels, handle }: RigProps) => {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const [grabbed, setGrabbed] = useState(false);
  const { camera, size, gl } = useThree();
  const [length, , height] = car.dimensions.map((mm) => mm / 1000);

  // Distance at which the whole car fits whatever shape the canvas has.
  const distance = useMemo(() => {
    const tan = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2));
    const usable = panels ? Math.max(0.45, 1 - 640 / size.width) : 0.94;
    const byWidth = (length * 0.53) / (tan * (size.width / size.height) * usable);
    const byHeight = (height * 1.15) / tan;
    return Math.max(byWidth, byHeight) + length * 0.22;
  }, [camera, size.width, size.height, panels, length, height]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    orbit.minDistance = distance * 0.5;
    orbit.maxDistance = distance * 1.25;
    camera.position.sub(orbit.target).setLength(distance).add(orbit.target);
    orbit.update();
  }, [camera, distance]);

  // Let vertical swipes scroll the page; horizontal ones spin the car.
  useEffect(() => {
    gl.domElement.style.touchAction = "pan-y";
  }, [gl]);

  // The wheel scrolls the page until the visitor has actually grabbed the car.
  useEffect(() => {
    const el = gl.domElement;
    const grab = () => setGrabbed(true);
    const release = () => setGrabbed(false);
    el.addEventListener("pointerdown", grab);
    el.addEventListener("pointerleave", release);
    return () => {
      el.removeEventListener("pointerdown", grab);
      el.removeEventListener("pointerleave", release);
    };
  }, [gl]);

  useImperativeHandle(handle, () => ({
    zoom: (factor) => {
      const orbit = controls.current;
      if (!orbit) return;
      const next = MathUtils.clamp(orbit.getDistance() * factor, orbit.minDistance, orbit.maxDistance);
      camera.position.sub(orbit.target).setLength(next).add(orbit.target);
      orbit.update();
    },
  }));

  return (
    <OrbitControls
      ref={controls}
      target={[0, panels ? 0.35 : 0.5, 0]}
      enablePan={false}
      enableZoom={grabbed}
      minPolarAngle={0.75}
      maxPolarAngle={1.5}
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      dampingFactor={0.08}
    />
  );
};
