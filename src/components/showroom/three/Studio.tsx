import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { NeutralToneMapping, PMREMGenerator, Vector3 } from "three";
import { buildLightRig, EYE } from "./lightRig";

/** Reflection sharpness. Phones get a quarter of the memory; their screens can't show the difference. */
const mapSize = () => (window.matchMedia("(min-width: 1201px) and (pointer: fine)").matches ? 512 : 256);

/** A slight blur (radians) of the studio photo: thin neon lines would otherwise show as staircases. */
const SOFTEN = 0.012;

/**
 * All the light in the showroom. A studio of softboxes and neon tubes (lightRig.ts) is
 * photographed once into a reflection map; the car is lit by that map alone, the way a
 * car in a photo studio is lit by what it reflects. No HDR download, no per-frame cost.
 */
export const Studio = () => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const rig = buildLightRig();
    const generator = new PMREMGenerator(gl);
    const map = generator.fromScene(rig.scene, SOFTEN, 0.1, 100, { size: mapSize(), position: new Vector3(...EYE) });
    generator.dispose();
    rig.dispose();

    const before = { environment: scene.environment, toneMapping: gl.toneMapping, exposure: gl.toneMappingExposure };
    scene.environment = map.texture;
    // Keeps a paint colour the colour of its swatch; the default film curve bleaches reds and yellows.
    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = 1;
    invalidate();
    return () => {
      scene.environment = before.environment;
      gl.toneMapping = before.toneMapping;
      gl.toneMappingExposure = before.exposure;
      map.dispose();
    };
  }, [gl, scene, invalidate]);

  return null;
};
