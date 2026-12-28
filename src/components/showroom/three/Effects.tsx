import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { HalfFloatType, Vector2, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { StageProps } from "./Stage";

/**
 * What counts as a light source. The stock filter goes by brightness as the eye sees it,
 * which lets a white bonnet glow and leaves a red tail lamp dark. This one goes by the
 * strongest colour channel and only passes what is brighter than any lit paint can be.
 */
const LAMPS_ONLY = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform float smoothWidth; varying vec2 vUv;
  void main(){
    vec4 texel = texture2D(tDiffuse, vUv);
    float peak = max(texel.r, max(texel.g, texel.b));
    gl_FragColor = vec4(texel.rgb * smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, peak), 1.0);
  }`;

/** Glow around head lamps, tail lamps and the neon ring. */
const Bloom = () => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    // Keeps the smooth edges the plain canvas has, and room above white for the lamps.
    const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
    const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.32, 0.55, 1.7);
    bloom.materialHighPassFilter.fragmentShader = LAMPS_ONLY;
    bloom.materialHighPassFilter.uniforms.smoothWidth.value = 1.2;
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return composer;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, dpr]);
  useEffect(() => () => composer.dispose(), [composer]);

  // Taking a place in the queue after everything else replaces the default draw.
  useFrame((_, delta) => composer.render(delta), 1);
  return null;
};

/** Post-processing for the whole picture; only where there is power to spare. */
export const Effects = ({ reflections }: StageProps) => (reflections ? <Bloom /> : null);
