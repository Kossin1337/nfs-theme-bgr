import { useEffect, useMemo } from "react";
import { AdditiveBlending, BackSide, Color, ShaderMaterial } from "three";
import { EDGE, OUTPUT } from "./glsl";

const VERTEX = `varying vec3 vWorld; varying vec4 vClip;
  void main(){
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = vClip = projectionMatrix * viewMatrix * world;
  }`;

const material = (body: string) =>
  new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uBlue: { value: new Color("#0893e4") }, uOrange: { value: new Color("#ffa600") }, uViolet: { value: new Color("#3a1c7a") } },
    vertexShader: VERTEX,
    fragmentShader: `varying vec3 vWorld; varying vec4 vClip; uniform vec3 uBlue; uniform vec3 uOrange; uniform vec3 uViolet;
      const float TURN = 6.28318530718;
      float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      ${EDGE}
      void main(){
        float turns = atan(vWorld.x, vWorld.z) / TURN + 0.5;
        float y = vWorld.y;
        vec3 c = vec3(0.0);
        ${body}
        gl_FragColor = vec4(c * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

/**
 * Haze hanging just behind the turntable. It gives the roofline something to stand out
 * against, which a black car on a black page badly needs. Blue on the side of the blue
 * tube, orange on the other, like the reflections on the car.
 */
const HAZE = `
  float haze = smoothstep(0.0, 1.6, y) * (1.0 - smoothstep(1.2, 3.6, y));
  float side = vWorld.x / length(vWorld.xz);
  c = (uViolet * 0.085 + uBlue * 0.014 * smoothstep(-0.2, 1.0, -side) + uOrange * 0.009 * smoothstep(-0.2, 1.0, side)) * haze * haze;`;

/** Far-off neon tubes, short and low: 48 slots round the garage wall, about a third of them lit. */
const BARS = `
  float slot = floor(turns * 48.0);
  float across = abs(fract(turns * 48.0) - 0.5) / 48.0 * TURN * length(vWorld.xz);
  float foot = mix(0.3, 1.0, hash(slot + 3.0));
  float top = foot + mix(0.5, 1.7, hash(slot + 7.0));
  // Distance to the tube, so its glow is round at the ends too.
  float d = length(vec2(across, max(max(foot - y, y - top), 0.0)));
  float thin = max(0.05, fwidth(across));
  vec3 tube = hash(slot + 11.0) > 0.38 ? uBlue : uOrange;
  c = tube * step(0.64, hash(slot)) * (exp(-d * d / (thin * thin)) * 0.03 / thin + exp(-d * d / 0.2) * 0.05);`;

/** The garage beyond the turntable: haze and a few distant neon bars, nothing with an edge. */
export const Backdrop = () => {
  const haze = useMemo(() => material(HAZE), []);
  const bars = useMemo(() => material(BARS), []);
  useEffect(
    () => () => {
      haze.dispose();
      bars.dispose();
    },
    [haze, bars]
  );
  return (
    <>
      <mesh position-y={2} material={bars} renderOrder={-3}>
        <cylinderGeometry args={[23, 23, 4, 96, 1, true]} />
      </mesh>
      <mesh position-y={2} material={haze} renderOrder={-2}>
        <cylinderGeometry args={[9.5, 9.5, 4, 64, 1, true]} />
      </mesh>
    </>
  );
};
