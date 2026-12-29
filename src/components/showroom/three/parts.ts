import { Box3, type Material, Matrix4, Mesh, type Object3D, Vector3 } from "three";
import type { Car } from "../../../data/fleet";
import { MODELS } from "../../../data/models";
import type { CarPart } from "./link";

// Models name their materials by role (see tools/models.mjs), but some keep the artist's own
// names, in several languages. These patterns read both.
const TIRE = /(^|[^a-z])(tires?|tyres?|wheels?|pneu)([^a-z]|$)/i;
const WHEEL = /(^|[^a-z])(rims?|calipers?|brakes?|breaks?|dis[ck]s?|freio)([^a-z]|$)/i;
const LAMP = /(head|tail|front|back|brake|main)_?light|(^|[^a-z])lights?([^a-z]|$)|^lens$|indicator|turn(ing)?_?signal|lanterna|^lamps?$/i;
const BODY = /^(paint|body|car_body|main_body)$/i;

/** "leather-8a7356" is the leather part in a colour of its own. */
const roleOf = (name: string) => name.split("-")[0];

/** Which kind of part a material name stands for, if any. */
export const partOfMaterial = (name: string): CarPart | null => {
  const role = roleOf(name);
  if (LAMP.test(role)) return "lights";
  // "front_glass_rim" is the frame of a window.
  if (TIRE.test(role) || (WHEEL.test(role) && !/glass/i.test(role))) return "wheel";
  return BODY.test(role) ? "paint" : null;
};

export interface Anatomy {
  /** Wheel centres, front left first, in the car's own coordinates. */
  wheels: Vector3[];
  wheelRadius: number;
  /** The model marks its wheels by material, so clicks need no guessing. */
  namedWheels: boolean;
  /** Head or tail lamps that CarModel can switch. */
  lights: boolean;
  parts: Record<CarPart, boolean>;
}

const materialName = (object: Object3D) => (object instanceof Mesh ? ((object.material as Material).name ?? "") : "");

/** Measures a car that is on stage: where its wheels are and what can be changed on it. */
export const anatomyOf = (root: Object3D, car: Car): Anatomy => {
  const [length, width] = car.dimensions.map((mm) => mm / 1000);
  const box = new Box3();
  const part = new Box3();
  const toCar = new Matrix4();
  let lights = false;

  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse((object) => {
    const role = roleOf(materialName(object));
    if (role === "headlight" || role === "taillight" || role === "lamps") lights = true;
    // Tyres alone mark the wheels well: they are the outermost and lowest part of each.
    if (!(object instanceof Mesh) || !TIRE.test(role)) return;
    object.geometry.computeBoundingBox();
    const bounds = object.geometry.boundingBox;
    if (bounds) box.union(part.copy(bounds).applyMatrix4(toCar.multiplyMatrices(inverse, object.matrixWorld)));
  });

  // Four wheels span most of the car; anything shorter is a spare or a mislabelled part.
  const namedWheels = !box.isEmpty() && box.max.z - box.min.z > length * 0.45;
  const radius = namedWheels ? Math.min(0.55, Math.max(0.26, (box.max.y - box.min.y) / 2)) : 0.34;
  const front = namedWheels ? box.max.z - radius : length * 0.3;
  const rear = namedWheels ? box.min.z + radius : -length * 0.3;
  const side = namedWheels ? Math.max(box.max.x, -box.min.x) - 0.12 : width / 2 - 0.12;
  const fixed = MODELS[car.id]?.fixed ?? [];

  return {
    wheels: [new Vector3(side, radius, front), new Vector3(-side, radius, front), new Vector3(side, radius, rear), new Vector3(-side, radius, rear)],
    wheelRadius: radius,
    namedWheels,
    lights,
    parts: { paint: !fixed.includes("paint"), wheel: true, lights },
  };
};

/** The part under a pointer, given the mesh that was hit and where, in the car's own coordinates. */
export const partAt = (object: Object3D, point: Vector3, anatomy: Anatomy): CarPart | null => {
  let part = partOfMaterial(materialName(object));
  // Models that paint wheels and body from one picture: go by where the hit landed.
  if (part !== "lights" && !anatomy.namedWheels && point.y < anatomy.wheelRadius * 2.1) {
    const reach = anatomy.wheelRadius * 1.15;
    if (anatomy.wheels.some((wheel) => Math.abs(point.z - wheel.z) < reach && Math.abs(point.x) > Math.abs(wheel.x) - 0.3)) part = "wheel";
  }
  return part && anatomy.parts[part] ? part : null;
};

/** The wheel closest to a point on the car. */
export const nearestWheel = (point: Vector3, anatomy: Anatomy) =>
  anatomy.wheels.reduce((best, wheel) => (wheel.distanceToSquared(point) < best.distanceToSquared(point) ? wheel : best));
