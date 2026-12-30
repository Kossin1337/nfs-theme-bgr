import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { ShaderMaterial } from "three";
import type { Car } from "../../../data/fleet";
import { modelUrl } from "../../../data/models";
import { bakeContactShadow, SHADOW_AREA } from "./contactShadow";

const shadowMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uContact: { value: null }, uBody: { value: null } },
    vertexShader: `varying vec2 vUv; varying float vAway;
      void main(){
        vUv = vec2(uv.x, 1.0 - uv.y);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vAway = length(world.xz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `uniform sampler2D uContact; uniform sampler2D uBody; varying vec2 vUv; varying float vAway;
      void main(){
        float contact = texture2D(uContact, vUv).r;
        float body = texture2D(uBody, vUv).g;
        float shade = 1.0 - (1.0 - 0.9 * smoothstep(0.0, 0.85, body)) * (1.0 - 0.97 * contact);
        gl_FragColor = vec4(0.0, 0.0, 0.0, shade * (1.0 - smoothstep(5.0, 11.0, vAway))); // no light out there, no shadow
      }`,
  });

/**
 * The shadow that sits the car on the floor: its real outline, soft under the body
 * and black where the tyres touch. Baked once per car (contactShadow.ts).
 */
export const CarShadow = ({ car }: { car: Car }) => {
  const { scene } = useGLTF(modelUrl(car.id));
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const material = useMemo(shadowMaterial, []);

  useLayoutEffect(() => {
    const baked = bakeContactShadow(gl, scene);
    material.uniforms.uContact.value = baked.contact.texture;
    material.uniforms.uBody.value = baked.body.texture;
    invalidate();
    return baked.dispose;
  }, [gl, scene, material, invalidate]);
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.006} material={material} renderOrder={2}>
      <planeGeometry args={SHADOW_AREA} />
    </mesh>
  );
};
