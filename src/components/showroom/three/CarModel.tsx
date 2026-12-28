import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import {
  type BufferGeometry,
  BufferGeometry as Geometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { Car } from "../../../data/fleet";
import { buildShape } from "../../../data/shapes";
import { bodyHalfWidth, bodyTop, type CarShape, createGreenhouse, createLowerBody, stations } from "./bodyGeometry";
import { cabinEndMask, cabinSideMask, cabinTopMask, frontMask, rearMask, sideMask, topMask } from "./masks";
import { createPaintUniforms, createPanelMaterial, FINISHES, type Finish } from "./paintMaterial";

export const PARTS_URL = "/models/supercar.glb";
const PARTS_TIRE_RADIUS = 0.38;

export interface CarLook {
  paint: string;
  finish: Finish;
  rims: string;
  calipers: string;
  lights: boolean;
  doorsOpen: boolean;
}

const trim = new MeshStandardMaterial({ color: "#050506", roughness: 0.6 });
const wellMaterial = new MeshStandardMaterial({ color: "#020203", roughness: 1, side: DoubleSide });

/** Rounded wedge used for mirror caps. */
const mirrorGeometry = (() => {
  const g = new CylinderGeometry(0.075, 0.06, 0.2, 24, 6);
  g.rotateZ(Math.PI / 2);
  g.scale(1, 0.85, 0.62);
  return g;
})();

const wingGeometry = (width: number): BufferGeometry => {
  const n = 40;
  const pos: number[] = [];
  const idx: number[] = [];
  const profile = [[0, 0], [0.09, 0.022], [0.2, 0.03], [0.32, 0.062], [0.32, 0.054], [0.2, 0.012], [0.09, -0.002]];
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * width;
    for (const [z, y] of profile) pos.push(x, y, -z);
  }
  const m = profile.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j;
      const b = i * m + ((j + 1) % m);
      idx.push(a, a + m, b, b, a + m, b + m);
    }
  const g = new Geometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const useWheels = (shape: CarShape) => {
  const { nodes } = useGLTF(PARTS_URL);
  return useMemo(() => {
    const rim = new MeshStandardMaterial({ metalness: 1, roughness: 0.28 });
    const caliper = new MeshStandardMaterial({ metalness: 0.2, roughness: 0.35 });
    const make = (name: string) => {
      const wheel = nodes[name].clone(true);
      wheel.position.set(0, 0, 0);
      wheel.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const id = (o.material as Material).name;
        if (id.startsWith("Rim")) o.material = rim;
        if (id === "Brake") o.material = caliper;
        o.castShadow = true;
      });
      const holder = new Group();
      holder.add(wheel);
      return holder;
    };
    const st = stations(shape);
    const k = shape.wheelRadius / PARTS_TIRE_RADIUS;
    const group = new Group();
    for (const [name, sign, z] of [
      ["WheelFrontL", 1, st.axleFront],
      ["WheelFrontR", -1, st.axleFront],
      ["WheelRearL", 1, st.axleRear],
      ["WheelRearR", -1, st.axleRear],
    ] as const) {
      const wheel = make(name);
      wheel.scale.setScalar(k);
      wheel.position.set(sign * (shape.width / 2 - 0.14 * k - 0.012), shape.wheelRadius, z);
      group.add(wheel);
    }
    return { group, rim, caliper };
  }, [nodes, shape]);
};

const buildBody = (car: Car, shape: CarShape) => {
  const st = stations(shape);
  const paint = createPaintUniforms();
  const { face } = car;
  const arch = { x: shape.width * 0.28, y: st.axleY, front: st.axleFront, rear: st.axleRear, radius: st.archRadius };
  const masks = {
    side: sideMask(shape, face),
    top: topMask(shape, face),
    front: frontMask(shape, face),
    rear: rearMask(shape, face),
    cabinSide: cabinSideMask(shape, face),
    cabinFront: cabinEndMask(shape, "front"),
    cabinRear: cabinEndMask(shape, "rear"),
    cabinTop: cabinTopMask(shape, face),
  };
  const lower = [
    createPanelMaterial(paint, masks.side, "zy", arch),
    createPanelMaterial(paint, masks.top, "xz", null),
    createPanelMaterial(paint, masks.side, "zy", arch),
    createPanelMaterial(paint, masks.front, "xy", arch),
    createPanelMaterial(paint, masks.rear, "xy", arch),
  ];
  const upper = [
    createPanelMaterial(paint, masks.cabinSide, "zy", null),
    createPanelMaterial(paint, masks.cabinTop, "xz", null),
    trim,
    createPanelMaterial(paint, masks.cabinFront, "xy", null),
    createPanelMaterial(paint, masks.cabinRear, "xy", null),
  ];
  const plain = createPanelMaterial(paint, null, "xy", null);

  const group = new Group();
  const add = (geometry: BufferGeometry, material: Material | Material[], place?: (m: Mesh) => void) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    place?.(mesh);
    group.add(mesh);
    return mesh;
  };

  add(createLowerBody(shape), lower);
  add(createGreenhouse(shape), upper);

  // Wheel wells hide the inside of the shell behind the arch cut-outs.
  for (const z of [st.axleFront, st.axleRear])
    for (const sign of [1, -1]) {
      const well = new CylinderGeometry(st.archRadius + 0.012, st.archRadius + 0.012, shape.width * 0.3, 40, 1, true, Math.PI * -0.12, Math.PI * 1.24);
      well.rotateZ(Math.PI / 2);
      add(well, wellMaterial, (m) => m.position.set(sign * (shape.width * 0.33 - 0.045), st.axleY, z));
      const cap = new CircleGeometry(st.archRadius + 0.012, 40, 0, Math.PI);
      cap.rotateY(Math.PI / 2);
      add(cap, wellMaterial, (m) => m.position.set(sign * shape.width * 0.2, st.axleY, z));
    }

  // Mirrors.
  const mz = st.cowl - (st.cowl - st.roofFront) * 0.42;
  const my = bodyTop(shape, mz) + 0.07;
  const mx = bodyHalfWidth(shape, mz, my) + 0.045;
  for (const sign of [1, -1]) {
    add(mirrorGeometry.clone(), plain, (m) => {
      m.position.set(sign * mx, my, mz);
      m.rotation.y = sign * 0.18;
      m.scale.x = sign;
      if (shape.boxiness > 0.5) m.scale.y = 1.45;
    });
    const stalk = new CylinderGeometry(0.016, 0.022, 0.16, 10);
    stalk.rotateZ((Math.PI / 2) * 0.8 * sign);
    add(stalk, trim, (m) => m.position.set(sign * (mx - 0.1), my - 0.045, mz + 0.01));
  }

  if (car.extras?.roofRails) {
    const len = (st.roofFront - st.roofRear) * 0.74;
    for (const sign of [1, -1]) {
      const rail = new CylinderGeometry(0.015, 0.015, len, 10);
      rail.rotateX(Math.PI / 2);
      add(rail, trim, (m) => m.position.set(sign * (shape.width / 2) * shape.tumblehome * 0.86, shape.height - 0.012, st.roofRear + (st.roofFront - st.roofRear) * 0.56));
    }
  }
  if (car.extras?.wing) {
    const y = shape.height - (car.style === "rear-engine" ? 0.13 : 0.24);
    add(wingGeometry(shape.width * 0.82), trim, (m) => m.position.set(0, y, st.rear + 0.5));
    for (const sign of [1, -1]) {
      const h = y - shape.tailHeight + 0.12;
      const strut = new CylinderGeometry(0.012, 0.03, h, 4);
      strut.scale(0.5, 1, 3);
      add(strut, trim, (m) => m.position.set(sign * shape.width * 0.24, y - h / 2 + 0.02, st.rear + 0.36));
    }
  }
  if (car.extras?.spareWheel) {
    const cover = new CylinderGeometry(0.36, 0.38, 0.2, 48);
    cover.rotateX(-Math.PI / 2);
    add(cover, plain, (m) => m.position.set(0.06, 0.98, st.rear - 0.08));
    const hub = new CylinderGeometry(0.27, 0.27, 0.012, 48);
    hub.rotateX(Math.PI / 2);
    add(hub, trim, (m) => m.position.set(0.06, 0.98, st.rear - 0.185));
  }

  const dispose = () => {
    group.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    for (const m of [...lower, ...upper, plain]) if (m !== trim) m.dispose();
    for (const m of Object.values(masks)) m.texture.dispose();
  };
  return { group, paint, dispose };
};

/** Generated body with shared, customisable paint. */
export const GeneratedCar = ({ car, look }: { car: Car; look: CarLook }) => {
  const shape = useMemo(() => buildShape(car.style, car.dimensions, car.shape), [car]);
  const body = useMemo(() => buildBody(car, shape), [car, shape]);
  const wheels = useWheels(shape);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => () => body.dispose(), [body]);
  useEffect(
    () => () => {
      wheels.rim.dispose();
      wheels.caliper.dispose();
    },
    [wheels]
  );

  useLayoutEffect(() => {
    const f = FINISHES[look.finish];
    body.paint.color.value = new Color(look.paint);
    body.paint.finish.value.set(f.metalness, f.roughness, f.clearcoat, f.clearcoatRoughness);
    body.paint.lights.value = look.lights ? 1 : 0.06;
    wheels.rim.color.set(look.rims);
    wheels.caliper.color.set(look.calipers);
    invalidate();
  }, [body, wheels, look, invalidate]);

  return (
    <>
      <primitive object={body.group} />
      <primitive object={wheels.group} />
    </>
  );
};

useGLTF.preload(PARTS_URL);
