import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { NeutralToneMapping, PMREMGenerator, Vector3 } from "three";
import { buildLightRig, EYE } from "./lightRig";

/** Pixels along each side of the reflection map. Nothing in the studio is sharper than this can show. */
const MAP_SIZE = 256;

/** A slight blur (radians) of the studio photo: thin neon lines would otherwise show as staircases. */
const SOFTEN = 0.012;

/** How much of the studio's light reaches the car: set so that white paint stays just short of pure white. */
const LEVEL = 0.8;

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
    const map = generator.fromScene(rig.scene, SOFTEN, 0.1, 100, { size: MAP_SIZE, position: new Vector3(...EYE) });
    generator.dispose();
    rig.dispose();

    const before = { environment: scene.environment, intensity: scene.environmentIntensity, toneMapping: gl.toneMapping, exposure: gl.toneMappingExposure };
    scene.environment = map.texture;
    scene.environmentIntensity = LEVEL;
    // Keeps a paint colour the colour of its swatch; the default film curve bleaches reds and yellows.
    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = 1;
    invalidate();
    return () => {
      scene.environment = before.environment;
      scene.environmentIntensity = before.intensity;
      gl.toneMapping = before.toneMapping;
      gl.toneMappingExposure = before.exposure;
      map.dispose();
    };
  }, [gl, scene, invalidate]);

  return null;
};
