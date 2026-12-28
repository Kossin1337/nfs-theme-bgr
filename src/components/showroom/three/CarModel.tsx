import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { Mesh, MeshPhysicalMaterial, type MeshStandardMaterial, Texture } from "three";
import type { Car } from "../../../data/fleet";
import { modelUrl } from "../../../data/models";
import { type CarLook, FINISHES } from "./look";

/** Paint gets a clear coat; everything else keeps the material from the file. */
const own = (source: MeshStandardMaterial) => {
  if (source.name !== "paint") return source.clone();
  const { map, normalMap, side } = source;
  return new MeshPhysicalMaterial({ name: source.name, map, normalMap, side });
};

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
      if (!materials.has(source.uuid)) materials.set(source.uuid, own(source));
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
    for (const m of materials) {
      switch (m.name) {
        case "paint":
          m.color.set(look.paint);
          Object.assign(m, FINISHES[look.finish]);
          break;
        case "rim":
          m.color.set(look.rims);
          break;
        case "caliper":
          m.color.set(look.calipers);
          break;
        case "headlight":
          m.emissive.set("#eaf4ff");
          m.emissiveIntensity = look.lights ? 2.2 : 0;
          break;
        case "tire":
          m.envMapIntensity = 0.35;
          break;
        case "taillight":
          m.emissive.set("#e00000");
          m.emissiveIntensity = look.lights ? 0.45 : 0;
          break;
      }
    }
    invalidate();
  }, [materials, look, invalidate]);

  return <primitive object={root} />;
};
