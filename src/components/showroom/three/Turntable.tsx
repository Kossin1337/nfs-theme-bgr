import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, Color, ShaderMaterial } from "three";
import { EDGE, OUTPUT } from "./glsl";

/** Radius of the neon ring, metres. The studio's reflection map draws the same ring (lightRig.ts). */
export const RING = 3.45;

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
      uBlue: { value: new Color("#0893e4") },
      uCyan: { value: new Color("#10c2ee") },
      uOrange: { value: new Color("#ffa600") },
    },
    vertexShader: VERTEX,
    fragmentShader: `varying vec2 p; varying vec4 vClip; uniform float uTurn; uniform vec3 uBlue; uniform vec3 uCyan; uniform vec3 uOrange;
      const float RING = ${RING.toFixed(2)};
      const float TURN = 6.28318530718;
      // A line that never gets thinner than a pixel: it dims instead of breaking into dots far away.
      ${EDGE}
      float line(float d, float w){ float wide = max(w, fwidth(d) * 0.9); return exp(-d * d / (wide * wide)) * w / wide; }
      // Distance along the ring to the nearest of n evenly spaced marks.
      float mark(float turns, float n, float r){ return abs(fract(turns * n + 0.5) - 0.5) / n * TURN * r; }
      void main(){
        float r = length(p);
        float turns = atan(p.y, p.x) / TURN;
        float d = r - RING;

        // The tube itself, hot enough in the middle to bloom, and the light it throws on the floor.
        vec3 c = mix(uCyan, vec3(1.0), 0.25) * line(d, 0.014) * 2.6;
        c += uBlue * (exp(-d * d / 0.012) * 0.55 + exp(-d * d / 0.35) * 0.09);
        c += uBlue * 0.03 * (1.0 - smoothstep(0.0, RING, r));

        // A dial around it: a tick every 5 degrees, a longer one every 30.
        float reach = mix(0.07, 0.16, 1.0 - smoothstep(0.012, 0.02, mark(turns, 12.0, r)));
        float tick = (1.0 - smoothstep(0.007, 0.014, mark(turns, 72.0, r))) * smoothstep(0.1, 0.11, d) * (1.0 - smoothstep(0.1 + reach, 0.11 + reach, d));
        c += uCyan * tick * 0.5 * min(1.0, 0.014 / fwidth(r));

        // Orange dashes creeping round the outside.
        float dash = smoothstep(0.2, 0.26, abs(fract((turns + uTurn) * 24.0) - 0.5));
        c += uOrange * line(d - 0.42, 0.012) * dash * 1.5;
        c += uBlue * line(d + 0.2, 0.006) * 0.25;

        gl_FragColor = vec4(c * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

/** The neon turntable the car stands on. */
export const Turntable = ({ still }: { still: boolean }) => {
  const material = useMemo(turntableMaterial, []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    if (!still) material.uniforms.uTurn.value = (material.uniforms.uTurn.value + Math.min(delta, 0.1) * 0.004) % 1;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={material}>
      <circleGeometry args={[5.5, 96]} />
    </mesh>
  );
};
