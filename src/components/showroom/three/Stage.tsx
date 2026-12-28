import { MeshReflectorMaterial } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, ShaderMaterial, Vector2 } from "three";
import type { Car } from "../../../data/fleet";
import type { CarLook } from "./look";

export interface StageProps {
  car: Car;
  look: CarLook;
  /** Mirror floor and other costly extras; off on phones and tablets. */
  reflections: boolean;
}

/** Neon rings and a soft pool of light around the car. */
const Turntable = () => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p;
          float ring(float r, float at, float w){ return exp(-pow((r - at) / w, 2.0)); }
          void main(){
            float r = length(p); float a = atan(p.y, p.x);
            vec3 blue = vec3(0.03, 0.58, 0.9); vec3 orange = vec3(1.0, 0.5, 0.0);
            float dash = smoothstep(0.35, 0.5, abs(fract(a * 24.0 / 6.28318) - 0.5) + 0.12);
            vec3 c = blue * (ring(r, 3.45, 0.02) * 1.6 + ring(r, 3.45, 0.22) * 0.28);
            c += orange * ring(r, 3.72, 0.03) * dash * 0.7;
            c += blue * 0.05 * smoothstep(4.0, 0.0, r);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={material}>
      <circleGeometry args={[5, 96]} />
    </mesh>
  );
};

/** Fades the floor into the page background so it has no visible edge. */
const FloorFade = () => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p;
          void main(){
            gl_FragColor = vec4(vec3(5.0, 0.0, 5.0) / 255.0, smoothstep(2.6, 7.0, length(p)));
          }`,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.002} material={material} renderOrder={-1}>
      <circleGeometry args={[26, 64]} />
    </mesh>
  );
};

/** Soft shadow shaped to the car's footprint, so it never needs a second render pass. */
export const CarShadow = ({ car }: { car: Car }) => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uHalf: { value: new Vector2(car.dimensions[1] / 2000, car.dimensions[0] / 2000) } },
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p; uniform vec2 uHalf;
          void main(){
            vec2 q = abs(p) - uHalf + 0.45;
            float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.45;
            gl_FragColor = vec4(0.0, 0.0, 0.0, 0.96 * (1.0 - smoothstep(-0.35, 0.4, d)));
          }`,
      }),
    [car]
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.006} material={material} renderOrder={2}>
      <planeGeometry args={[4, 8]} />
    </mesh>
  );
};

/** Everything around the car: floor, turntable and backdrop. */
export const Stage = ({ reflections }: StageProps) => (
  <>
    <FloorFade />
    <Turntable />
    <mesh rotation-x={-Math.PI / 2} position-y={-0.001}>
      <circleGeometry args={[24, 64]} />
      {reflections ? (
        <MeshReflectorMaterial
          color="#060409"
          metalness={0.6}
          roughness={0.85}
          resolution={512}
          blur={[260, 60]}
          mixBlur={1}
          mixStrength={9}
          depthScale={0.6}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          mirror={0}
        />
      ) : (
        <meshStandardMaterial color="#060409" roughness={0.9} metalness={0} envMapIntensity={0.3} />
      )}
    </mesh>
  </>
);
