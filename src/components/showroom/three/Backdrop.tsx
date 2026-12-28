import { useEffect, useMemo } from "react";
import { AdditiveBlending, BackSide, Color, ShaderMaterial } from "three";
import { EDGE, OUTPUT } from "./glsl";

/**
 * Haze hanging just behind the turntable. It gives the roofline something to stand out
 * against, which a black car on a black page badly needs. A touch of blue on the side
 * of the blue tube, orange on the other, like the reflections on the car. Deliberately
 * nothing with an edge: text panels lie over this part of the picture.
 */
const hazeMaterial = () =>
  new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    // Stays itself in the picture of the lamps (Effects.tsx); blacked out, this wall would hide the car.
    allowOverride: false,
    blending: AdditiveBlending,
    uniforms: { uBlue: { value: new Color("#0893e4") }, uOrange: { value: new Color("#ffa600") }, uViolet: { value: new Color("#3a1c7a") } },
    vertexShader: `varying vec3 vWorld; varying vec4 vClip;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = vClip = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying vec3 vWorld; varying vec4 vClip; uniform vec3 uBlue; uniform vec3 uOrange; uniform vec3 uViolet;
      ${EDGE}
      void main(){
        float y = vWorld.y;
        float haze = smoothstep(0.0, 1.6, y) * (1.0 - smoothstep(1.2, 3.6, y));
        float side = vWorld.x / length(vWorld.xz);
        vec3 c = uViolet * 0.085 + uBlue * 0.014 * smoothstep(-0.2, 1.0, -side) + uOrange * 0.009 * smoothstep(-0.2, 1.0, side);
        gl_FragColor = vec4(c * haze * haze * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

/** The garage beyond the turntable, reduced to its air. */
export const Backdrop = () => {
  const material = useMemo(hazeMaterial, []);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position-y={2} material={material} renderOrder={-2}>
      <cylinderGeometry args={[9.5, 9.5, 4, 64, 1, true]} />
    </mesh>
  );
};
