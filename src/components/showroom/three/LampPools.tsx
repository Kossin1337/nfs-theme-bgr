import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, Color, type Material, Mesh, type Object3D, ShaderMaterial, Vector2 } from "three";
import type { Car } from "../../../data/fleet";
import { modelUrl } from "../../../data/models";
import { EDGE, OUTPUT } from "./glsl";

/** Metres of floor the plane covers beyond the car: to each side, and at each end. */
const BEYOND = { side: 2.4, end: 5.5 };
/** Seconds for the light on the floor to follow the lamps; short enough to flicker with them. */
const FOLLOW = 0.09;

const poolMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      // Half the width and half the length of the car, metres.
      uCar: { value: new Vector2(1, 2.3) },
      // How much the head and the tail lamps give, 0 to 1.
      uPower: { value: new Vector2(0, 0) },
      uWhite: { value: new Color("#cfe0ff") },
      uRed: { value: new Color("#ff1a10") },
    },
    // The plane lies on the floor: across the car is x, towards its nose is y.
    vertexShader: "varying vec2 p; varying vec4 vClip; void main(){ p = vec2(position.x, -position.y); gl_Position = vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 p; varying vec4 vClip; uniform vec2 uCar; uniform vec2 uPower; uniform vec3 uWhite; uniform vec3 uRed;
      ${EDGE}
      // One headlamp's light on the floor: nothing at the bumper, brightest a stride ahead, widening and thinning out.
      float beam(vec2 from){
        float ahead = from.y;
        float wide = 0.4 + 0.32 * max(ahead, 0.0);
        return smoothstep(0.0, 0.8, ahead) * exp(-ahead / 2.8) * exp(-from.x * from.x / (wide * wide)) * pow(0.4 / wide, 0.6);
      }
      void main(){
        vec2 lamp = vec2(uCar.x * 0.68, uCar.y - 0.15);
        float front = beam(p - lamp) + beam(p - vec2(-lamp.x, lamp.y));
        // Tail lamps only tint the floor right behind the car.
        float behind = -p.y - uCar.y;
        float beside = max(abs(p.x) - uCar.x * 0.7, 0.0);
        float rear = smoothstep(-0.05, 0.3, behind) * exp(-behind / 0.75) * exp(-beside * beside / 0.2);
        // Light has no straight end: gone before the plane is.
        vec2 left = uCar + vec2(${BEYOND.side.toFixed(1)}, ${BEYOND.end.toFixed(1)}) - abs(p);
        float fade = smoothstep(0.0, 1.6, left.x) * smoothstep(0.0, 3.2, left.y);
        gl_FragColor = vec4((uWhite * front * uPower.x * 0.16 + uRed * rear * uPower.y * 0.05) * fade * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

/** "leather-8a7356" is the leather part in a colour of its own. */
const roleOf = (object: Object3D) => (object instanceof Mesh ? (object.material as Material).name.split("-")[0] : "");

interface LampPoolsProps {
  car: Car;
  lit: boolean;
  /** Light comes and goes at once for visitors who asked for less motion. */
  still: boolean;
}

/**
 * The light a car's lamps throw on the floor: a cool pool ahead of the headlamps, a faint
 * red wash behind the tail lamps. A child of the car, so it turns and drives with it.
 */
export const LampPools = ({ car, lit, still }: LampPoolsProps) => {
  const { scene } = useGLTF(modelUrl(car.id));
  const mesh = useRef<Mesh>(null);
  const material = useMemo(poolMaterial, []);
  useEffect(() => () => material.dispose(), [material]);

  // Which lamps the model can light (materials.ts): a painted lamp unit covers both ends.
  const lamps = useMemo(() => {
    const found = { head: false, tail: false };
    scene.traverse((object) => {
      const role = roleOf(object);
      if (role === "headlight" || role === "lamps") found.head = true;
      if (role === "taillight" || role === "lamps") found.tail = true;
    });
    return found;
  }, [scene]);

  const [length, width] = car.dimensions;
  const area = useMemo<[number, number]>(() => [width / 1000 + 2 * BEYOND.side, length / 1000 + 2 * BEYOND.end], [width, length]);
  useEffect(() => void material.uniforms.uCar.value.set(width / 2000, length / 2000), [material, width, length]);

  useFrame((_, delta) => {
    const power = material.uniforms.uPower.value as Vector2;
    const ease = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) / FOLLOW);
    power.x += ((lit && lamps.head ? 1 : 0) - power.x) * ease;
    power.y += ((lit && lamps.tail ? 1 : 0) - power.y) * ease;
    const plane = mesh.current;
    if (!plane) return;
    plane.visible = power.x + power.y > 0.002;
  });

  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} position-y={0.005} material={material} renderOrder={1} visible={false}>
      <planeGeometry args={area} />
    </mesh>
  );
};
