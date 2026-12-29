import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Mesh, type MeshStandardMaterial, Texture } from "three";
import type { Car } from "../../../data/fleet";
import { modelUrl } from "../../../data/models";
import type { CarLook } from "./look";
import { applyLook, dress } from "./materials";
import { fitWheels } from "./wheels";

/** Seconds a new paint, rim or caliper colour takes to spread over the car. */
const BLEND_SECONDS = 0.35;

const sameColours = (a: CarLook, b: CarLook) => a.paint === b.paint && a.finish === b.finish && a.rims === b.rims && a.calipers === b.calipers;

interface CarModelProps {
  car: Car;
  look: CarLook;
  /** New colours appear at once instead of blending in, for visitors who asked for less motion. */
  still?: boolean;
}

/**
 * A real car model, prepared by tools/models.mjs: metres, front towards +Z,
 * wheels on the ground, and materials named after what they are.
 */
export const CarModel = ({ car, look, still = false }: CarModelProps) => {
  const { scene } = useGLTF(modelUrl(car.id));
  const invalidate = useThree((state) => state.invalidate);

  const { root, materials } = useMemo(() => {
    const root = scene.clone(true);
    const materials = new Map<string, MeshStandardMaterial>();
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const source = o.material as MeshStandardMaterial;
      if (!materials.has(source.uuid)) materials.set(source.uuid, dress(source));
      o.material = materials.get(source.uuid);
    });
    fitWheels(scene, root);
    return { root, materials: [...materials.values()] };
  }, [scene]);

  // Frees the graphics memory of cars that left the stage; the download stays cached.
  useEffect(
    () => () => {
      root.traverse((o) => o instanceof Mesh && o.geometry.dispose());
      for (const material of materials) {
        for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
        material.dispose();
      }
    },
    [root, materials]
  );

  // What the materials were last told to show, and the seconds left of a blend towards it.
  const shown = useRef<{ materials: MeshStandardMaterial[] | null; look: CarLook; left: number }>({ materials: null, look, left: 0 });

  useLayoutEffect(() => {
    const now = shown.current;
    // A car fresh on stage wears its colours from the start; after that a new colour blends in.
    const blend = !still && now.materials === materials && !sameColours(now.look, look);
    if (blend) now.left = BLEND_SECONDS;
    else if (now.materials !== materials || still) now.left = 0;
    // Lamps switch at once either way; a share of 0 leaves the colours for the blend.
    for (const material of materials) applyLook(material, look, now.left > 0 ? 0 : 1);
    now.materials = materials;
    now.look = look;
    invalidate();
  }, [materials, look, still, invalidate]);

  useFrame((_, delta) => {
    const now = shown.current;
    if (now.left <= 0) return;
    // An even step each frame: the share of what is left that this frame's time is of the time left.
    const share = Math.min(1, delta / now.left);
    now.left -= delta;
    for (const material of materials) applyLook(material, now.look, share);
  });

  return <primitive object={root} />;
};
