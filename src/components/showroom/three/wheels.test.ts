import { describe, expect, it } from "vitest";

import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fitWheels, planWheels, rollWheels, wheelsOf } from "./wheels";

const TRACK = 0.8;
const BASE = 1.35;
const RADIUS = 0.35;
const CORNERS = [
  [TRACK, BASE],
  [-TRACK, BASE],
  [TRACK, -BASE],
  [-TRACK, -BASE],
];

const mesh = (name: string, geometry: Mesh["geometry"]) => new Mesh(geometry, new MeshStandardMaterial({ name }));
/** The same part at every corner, in one mesh, as tools/models.mjs writes it. */
const four = (part: () => TorusGeometry | CylinderGeometry | BoxGeometry, corners = CORNERS) =>
  mergeGeometries(corners.map(([x, z]) => part().translate(x, RADIUS, z)));

const car = (corners = CORNERS) => {
  const scene = new Group();
  scene.add(
    mesh("tire", four(() => new TorusGeometry(RADIUS - 0.08, 0.08, 16, 48).rotateY(Math.PI / 2) as TorusGeometry, corners)),
    mesh("rim", four(() => new CylinderGeometry(0.2, 0.2, 0.1, 32).rotateZ(Math.PI / 2) as CylinderGeometry, corners)),
    // A block beside the axle.
    mesh("metal", four(() => new BoxGeometry(0.05, 0.08, 0.06).translate(0, 0.12, 0.1) as BoxGeometry, corners)),
    mesh("paint", new BoxGeometry(1.8, 0.6, 4.4).translate(0, 1.1, 0))
  );
  return scene;
};

const triangles = (tree: Group) => {
  let count = 0;
  tree.traverse((o) => o instanceof Mesh && (count += (o.geometry.index?.count ?? 0) / 3));
  return count;
};

describe("rolling wheels", () => {
  it("finds the four wheels and their axles", () => {
    const { hubs } = planWheels(car());
    expect(hubs.map(({ centre }) => [centre.x, centre.z].map((n) => Number(n.toFixed(2))))).toEqual(CORNERS);
    for (const hub of hubs) {
      expect(hub.radius).toBeCloseTo(RADIUS, 2);
      expect(hub.axis.x).toBeCloseTo(1);
    }
  });

  it("turns tyre and rim, and leaves the caliper and the body where they are", () => {
    const scene = car();
    const root = scene.clone(true);
    fitWheels(scene, root);
    const turning = new Set<string>();
    for (const wheel of wheelsOf(root)) for (const part of wheel.children) turning.add(((part as Mesh).material as MeshStandardMaterial).name);
    expect([...turning].sort()).toEqual(["rim", "tire"]);
    expect(triangles(root)).toBe(triangles(scene));
  });

  it("rolls without slipping: driven forwards, the top of a wheel goes forwards", () => {
    const scene = car();
    const root = scene.clone(true);
    fitWheels(scene, root);
    const wheels = wheelsOf(root);
    expect(wheels).toHaveLength(4);
    rollWheels(wheels, RADIUS * 0.5);
    const top = new Vector3(0, RADIUS, 0).applyQuaternion(wheels[0].quaternion);
    expect(top.z).toBeCloseTo(Math.sin(0.5) * RADIUS, 2);
    rollWheels(wheels, 0);
    expect(wheels[0].quaternion.w).toBe(1);
  });

  it("leaves a car alone whose wheels it cannot tell apart", () => {
    const scene = car(CORNERS.slice(0, 3));
    const root = scene.clone(true);
    fitWheels(scene, root);
    expect(wheelsOf(root)).toHaveLength(0);
    expect(triangles(root)).toBe(triangles(scene));
  });
});
