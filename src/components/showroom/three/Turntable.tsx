import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, Color, ShaderMaterial } from "three";
import { EDGE, OUTPUT } from "./glsl";
import type { StageLink } from "./link";

/** Radius of the neon ring, metres. The studio's reflection map draws the same ring (lightRig.ts). */
export const RING = 3.45;

/** How much the ring breathes, as a share of its brightness, and how long one breath takes in seconds. */
const BREATH = { depth: 0.07, seconds: 5.5 };

const VERTEX = "varying vec2 p; varying vec4 vClip; void main(){ p = position.xy; gl_Position = vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

const turntableMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // Neon: it stays lit in the picture of what glows (Effects.tsx).
    allowOverride: false,
    blending: AdditiveBlending,
    uniforms: {
      uTurn: { value: 0 },
      uLight: { value: 1 },
      uEmber: { value: new Color("#ff5a00") },
      uOrange: { value: new Color("#ff8400") },
      uWhite: { value: new Color("#ffe6c8") },
    },
    vertexShader: VERTEX,
    fragmentShader: `varying vec2 p; varying vec4 vClip; uniform float uTurn; uniform float uLight; uniform vec3 uEmber; uniform vec3 uOrange; uniform vec3 uWhite;
      const float RING = ${RING.toFixed(2)};
      const float TURN = 6.28318530718;
      ${EDGE}
      // A line that never gets thinner than a pixel: it dims instead of breaking into dots far away.
      float line(float d, float w){ float wide = max(w, fwidth(d) * 0.9); return exp(-d * d / (wide * wide)) * w / wide; }
      // 1 between two radii, with edges a pixel soft.
      float band(float d, float from, float to, float soft){ return smoothstep(from - soft, from + soft, d) * (1.0 - smoothstep(to - soft, to + soft, d)); }
      // n evenly spaced radial marks, w metres wide. "perPixel" is how many turns one pixel covers here:
      // marks thinner than a pixel dim, and marks that would crowd closer than a few pixels fade away.
      float marks(float turns, float n, float w, float r, float perPixel){
        float pixels = abs(fract(turns * n + 0.5) - 0.5) / (n * perPixel);
        float wide = w / (TURN * r * perPixel);
        float drawn = max(wide, 0.8);
        return exp(-pixels * pixels / (drawn * drawn)) * (wide / drawn) * smoothstep(2.5, 5.0, 1.0 / (n * perPixel));
      }
      void main(){
        float r = length(p);
        float turns = atan(p.y, p.x) / TURN;
        float d = r - RING;
        float soft = max(fwidth(r), 0.003);
        // The angle a pixel covers, worked out from the position: the angle itself jumps where the circle closes.
        vec2 across = dFdx(p); vec2 down = dFdy(p);
        float perPixel = max((abs(p.x * across.y - p.y * across.x) + abs(p.x * down.y - p.y * down.x)) / (TURN * r * r), 1e-6);

        // The tube: a hairline hot enough to bloom, and the little light it throws on the floor.
        vec3 c = mix(uOrange, vec3(1.0), 0.3) * line(d, 0.0065) * 2.5 * uLight;
        c += uEmber * (exp(-d * d / 0.0035) * 0.3 + exp(-d * d / 0.22) * 0.055) * uLight;
        c += uEmber * 0.018 * (1.0 - smoothstep(0.0, RING, r)) * uLight;

        // The platter inside it carries a scale like a gauge, turning with the car:
        // a mark every 3 degrees, a longer one every 15, the longest every 45.
        float scale = turns - uTurn;
        float fine = marks(scale, 120.0, 0.004, r, perPixel) * band(-d, 0.075, 0.12, soft);
        float mid = marks(scale, 24.0, 0.005, r, perPixel) * band(-d, 0.075, 0.165, soft);
        float major = marks(scale, 8.0, 0.007, r, perPixel) * band(-d, 0.075, 0.24, soft);
        c += uOrange * (fine * 0.3 + mid * 0.5 + major * 0.75) * (0.55 + 0.45 * uLight);
        c += uEmber * line(d + 0.3, 0.003) * 0.16;

        // Outside, standing still: four small white-hot index marks and a faint outer line.
        float index = band(abs(fract(turns * 4.0 + 0.5) - 0.5) * TURN * r / 4.0, -1.0, 0.11, 0.004) * line(d - 0.13, 0.011);
        c += uWhite * index * 1.1;
        c += uEmber * line(d - 0.13, 0.0025) * 0.1 * (1.0 - index);

        gl_FragColor = vec4(c * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

interface TurntableProps {
  link: StageLink;
  /** No breathing for visitors who asked for less motion. */
  still: boolean;
}

/** The neon turntable the car stands on: a hairline of light around a platter marked like a gauge. */
export const Turntable = ({ link, still }: TurntableProps) => {
  const material = useMemo(turntableMaterial, []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }, delta) => {
    const { uTurn, uLight } = material.uniforms;
    // The scale turns with the platter. It adds up the turning instead of copying the car's angle,
    // which starts again from zero under every new car.
    uTurn.value = (uTurn.value + (link.spin * Math.min(delta, 0.05)) / (Math.PI * 2)) % 1;
    const breath = still ? 0 : BREATH.depth * Math.sin((clock.elapsedTime * Math.PI * 2) / BREATH.seconds);
    uLight.value = link.light * (1 + breath);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={material}>
      <circleGeometry args={[5.5, 96]} />
    </mesh>
  );
};
