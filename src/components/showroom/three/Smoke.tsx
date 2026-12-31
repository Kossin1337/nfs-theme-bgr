import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, type PerspectiveCamera, ShaderMaterial } from "three";
import { EDGE, OUTPUT } from "./glsl";
import type { StageLink } from "./link";
import { readGlow } from "./page";

const PUFFS = 48;
const LIFE = 1.5;

/**
 * Tyre smoke. Sliding cars leave puffs behind (link.puffs); each one swells, drifts up and
 * thins out where it was left. A fixed ring of points: the oldest puff makes room for the newest.
 */
export const Smoke = ({ link }: { link: StageLink }) => {
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const { geometry, material } = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(PUFFS * 3), 3).setUsage(DynamicDrawUsage));
    // When it was left, how dense it is, and a number of its own.
    geometry.setAttribute("puff", new BufferAttribute(new Float32Array(PUFFS * 3).fill(-1e3), 3).setUsage(DynamicDrawUsage));
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // Stays itself in the picture of the lamps (Effects.tsx), so lamps glow through it, not over it.
      allowOverride: false,
      uniforms: { uTime: { value: 0 }, uPixels: { value: 1 }, uLight: { value: 1 }, uGlow: { value: new Color() } },
      vertexShader: `attribute vec3 puff; uniform float uTime; uniform float uPixels;
        varying float vAge; varying float vPower; varying float vSeed; varying float vHeight; varying float vWide; varying vec4 vClip;
        void main(){
          vAge = clamp((uTime - puff.x) / ${LIFE.toFixed(1)}, 0.0, 1.0);
          vPower = puff.y; vSeed = puff.z;
          float grown = 1.0 - (1.0 - vAge) * (1.0 - vAge);
          vWide = 0.8 + (2.1 + vSeed) * grown;
          vec3 at = position + vec3((vSeed - 0.5) * 0.9 * grown, vWide * 0.24 + 0.35 * vAge, (fract(vSeed * 7.3) - 0.5) * 0.9 * grown);
          vHeight = at.y;
          vec4 seen = modelViewMatrix * vec4(at, 1.0);
          gl_Position = vClip = projectionMatrix * seen;
          gl_PointSize = vAge >= 1.0 ? 0.0 : vWide * projectionMatrix[1][1] * uPixels / gl_Position.w;
        }`,
      fragmentShader: `uniform float uLight; uniform vec3 uGlow;
        varying float vAge; varying float vPower; varying float vSeed; varying float vHeight; varying float vWide; varying vec4 vClip;
        ${EDGE}
        void main(){
          vec2 q = gl_PointCoord - 0.5;
          float r = length(q) * 2.0;
          // Lumps that turn slowly, different in every puff. Never below 1, or the puff would show the square it is drawn on.
          float a = atan(q.y, q.x) + vSeed * 6.28 + vAge * 0.8;
          float lumps = 1.26 + 0.16 * sin(a * 3.0) + 0.1 * sin(a * 5.0 + vSeed * 20.0);
          float body = 1.0 - smoothstep(0.1, 1.0, r * lumps);
          // Thins out towards the floor instead of being cut off by it.
          float floorward = smoothstep(0.0, 0.35, vHeight - q.y * vWide);
          float alpha = body * floorward * vPower * smoothstep(0.0, 0.06, vAge) * pow(1.0 - vAge, 1.6) * (1.0 - edge());
          vec3 c = (vec3(0.38, 0.34, 0.31) + uGlow * 5.0) * (0.5 + 0.5 * uLight) * (0.8 + 0.4 * (0.5 - q.y));
          gl_FragColor = vec4(c, alpha * 0.5);
          ${OUTPUT}
        }`,
    });
    return { geometry, material };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  const state = useRef({ time: 0, next: 0 });
  useFrame(({ camera }, delta) => {
    const now = state.current;
    now.time += Math.min(delta, 0.05);
    const { uTime, uPixels, uLight, uGlow } = material.uniforms;
    uTime.value = now.time;
    // A lens shift (Rig.tsx) moves the picture but not its scale.
    uPixels.value = ((size.height * dpr) / 2) * ((camera as PerspectiveCamera).zoom || 1);
    uLight.value = Math.min(link.light, 1);
    readGlow(uGlow.value);
    if (!link.puffs.length) return;
    const { position, puff } = geometry.attributes as Record<string, BufferAttribute>;
    for (const { x, z, power } of link.puffs) {
      position.setXYZ(now.next, x, 0, z);
      puff.setXYZ(now.next, now.time, power, Math.random());
      now.next = (now.next + 1) % PUFFS;
    }
    link.puffs.length = 0;
    position.needsUpdate = puff.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />;
};
