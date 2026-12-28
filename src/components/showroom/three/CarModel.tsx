import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { Mesh, type MeshStandardMaterial, Texture } from "three";
import type { Car } from "../../../data/fleet";
import { modelUrl } from "../../../data/models";
import type { CarLook } from "./look";
import { applyLook, dress } from "./materials";

/**
 * A real car model, prepared by tools/models.mjs: metres, front towards +Z,
 * wheels on the ground, and materials named after what they are.
 */
export const CarModel = ({ car, look }: { car: Car; look: CarLook }) => {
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

  useLayoutEffect(() => {
    for (const material of materials) applyLook(material, look);
    invalidate();
  }, [materials, look, invalidate]);

  return <primitive object={root} />;
};
