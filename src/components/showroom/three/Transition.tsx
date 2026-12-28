import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import type { Group } from "three";

/** Slides each new car onto the turntable. */
export const Entrance = ({ children }: { children: ReactNode }) => {
  const ref = useRef<Group>(null);
  const progress = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) * 1.7);
    const rest = (1 - progress.current) ** 3;
    ref.current.position.z = -2.4 * rest;
    ref.current.rotation.y = -0.5 * rest;
  });
  return (
    <group ref={ref} position-z={-2.4} rotation-y={-0.5}>
      {children}
    </group>
  );
};
