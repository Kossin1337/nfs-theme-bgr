import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { Box3, Color, MathUtils, Mesh, MeshPhysicalMaterial, type MeshStandardMaterial, Quaternion, Vector3 } from "three";
import type { Car } from "../../../data/fleet";
import { type CarLook, PARTS_URL } from "./CarModel";
import { FINISHES } from "./paintMaterial";

const HINGE = new Vector3(0, 0, 1);
const DOOR_ANGLE = MathUtils.degToRad(52);

/** Material names treated as bodywork, so licensed models work with the paint picker. */
const PAINT = /^(paint 1|car ?paint|body ?paint|body$|exterior)/i;
const RIM = /^(rim|wheel)/i;
const CALIPER = /^(brake$|caliper)/i;
const GLASS = /^(glass|window)/i;

/**
 * A GLB scaled to the real dimensions of the car. Defaults to the concept
 * supercar; set `model` on a fleet entry to use a dedicated one.
 */
export const GlbCar = ({ car, look }: { car: Car; look: CarLook }) => {
  const { scene } = useGLTF(car.model ?? PARTS_URL);
  const invalidate = useThree((state) => state.invalidate);

  const built = useMemo(() => {
    const root = scene.clone(true);
    const materials = new Map<string, MeshStandardMaterial>();
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const source = o.material as MeshStandardMaterial;
      if (!materials.has(source.uuid)) materials.set(source.uuid, source.clone());
      o.material = materials.get(source.uuid);
    });
    const box = new Box3().setFromObject(root);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const [length, width, height] = car.dimensions.map((mm) => mm / 1000);
    const scale: [number, number, number] = [width / size.x, height / size.y, length / size.z];
    const offset: [number, number, number] = [-center.x, -box.min.y, -center.z];
    const doors = (["BodyDoorLColor1", "BodyDoorRColor1"] as const).flatMap((name, i) => {
      const node = root.getObjectByName(name);
      return node ? [{ node, closed: node.quaternion.clone(), sign: i ? 1 : -1 }] : [];
    });
    return { root, materials: [...materials.values()], scale, offset, doors, swing: { value: 0 } };
  }, [scene, car]);

  useEffect(() => () => built.materials.forEach((m) => m.dispose()), [built]);

  useLayoutEffect(() => {
    for (const m of built.materials) {
      if (PAINT.test(m.name)) {
        m.color = new Color(look.paint);
        const { metalness, roughness, clearcoat, clearcoatRoughness } = FINISHES[look.finish];
        Object.assign(m, { metalness, roughness });
        if (m instanceof MeshPhysicalMaterial) Object.assign(m, { clearcoat, clearcoatRoughness });
      } else if (GLASS.test(m.name)) {
        m.color.set("#050608");
        Object.assign(m, { roughness: 0.05, metalness: 0, transparent: true, opacity: 0.8 });
      } else if (RIM.test(m.name)) {
        m.color.set(look.rims);
      } else if (CALIPER.test(m.name)) {
        m.color.set(look.calipers);
      } else if (/light$/i.test(m.name)) {
        m.emissiveIntensity = look.lights ? 2.5 : 0;
      }
    }
    invalidate();
  }, [built, look, invalidate]);

  useFrame((_, delta) => {
    const goal = look.doorsOpen ? 1 : 0;
    if (Math.abs(built.swing.value - goal) < 0.001) return;
    built.swing.value = MathUtils.damp(built.swing.value, goal, 5, Math.min(delta, 0.1));
    for (const { node, closed, sign } of built.doors)
      node.quaternion.copy(closed).multiply(new Quaternion().setFromAxisAngle(HINGE, sign * DOOR_ANGLE * built.swing.value));
  });

  return (
    <group scale={built.scale}>
      <primitive object={built.root} position={built.offset} />
    </group>
  );
};
