import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, type Camera, DoubleSide, HalfFloatType, MeshBasicMaterial, type Scene, ShaderMaterial, Vector2, type WebGLRenderer, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { EDGE_FROM } from "./glsl";
import { lampPass } from "./lampPass";

/** Passes whatever is lit in the picture of the lamps, by its strongest colour, so red tail lamps count too. */
const LIT = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform float smoothWidth; varying vec2 vUv;
  void main(){
    vec4 texel = texture2D(tDiffuse, vUv);
    float peak = max(texel.r, max(texel.g, texel.b));
    gl_FragColor = vec4(texel.rgb * smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, peak), 1.0);
  }`;

/**
 * Lays the glow over the picture. Like everything else on the stage it is gone before the top
 * and bottom edge of the canvas, which sits in the page without a frame (glsl.ts).
 */
const overlay = () =>
  new ShaderMaterial({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ gl_FragColor = texture2D(tDiffuse, vUv) * (1.0 - smoothstep(${EDGE_FROM}, 0.97, abs(vUv.y * 2.0 - 1.0))); }`,
    premultipliedAlpha: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });

/**
 * Glow for lamps and neon only. Going by brightness alone would also set every highlight
 * on paint and chrome glowing, so the scene is drawn once more, small, with everything
 * blacked out except the materials that opted out of it (lit lamps, the neon ring and
 * the glass in front of them). Only that picture is blurred into a glow and added.
 */
class LampGlow extends Pass {
  private readonly lamps = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private readonly bloom = new UnrealBloomPass(new Vector2(1, 1), 0.22, 0.35, 0.8);
  private readonly glow = overlay();
  private readonly add = new FullScreenQuad(this.glow);
  private readonly dark = new MeshBasicMaterial({ color: 0x000000, side: DoubleSide, fog: false });

  constructor(
    private readonly scene: Scene,
    private readonly camera: Camera
  ) {
    super();
    this.needsSwap = false;
    this.bloom.materialHighPassFilter.fragmentShader = LIT;
    this.bloom.materialHighPassFilter.uniforms.smoothWidth.value = 0.8;
  }

  setSize(width: number, height: number) {
    // The glow is blurred anyway: half the picture is enough to find the lamps.
    this.lamps.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    this.bloom.setSize(width, height);
  }

  render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget, deltaTime: number, maskActive: boolean) {
    lampPass.drawing = true;
    this.scene.overrideMaterial = this.dark;
    renderer.setRenderTarget(this.lamps);
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;
    lampPass.drawing = false;

    // Blurs the lamp picture into a glow, then lays that glow over the real picture.
    this.bloom.render(renderer, writeBuffer, this.lamps, deltaTime, maskActive);
    this.glow.uniforms.tDiffuse.value = this.bloom.renderTargetsHorizontal[0].texture;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(readBuffer);
    this.add.render(renderer);
    renderer.autoClear = autoClear;
  }

  dispose() {
    this.lamps.dispose();
    this.bloom.dispose();
    this.add.dispose();
    this.glow.dispose();
    this.dark.dispose();
  }
}

const Glow = () => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    // Keeps the smooth edges the plain canvas has, and room above white for the lamps.
    const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new LampGlow(scene, camera));
    composer.addPass(new OutputPass());
    return composer;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, dpr]);
  useEffect(
    () => () => {
      // The composer frees only its own buffers: the passes hold a dozen more.
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
    },
    [composer]
  );

  // Taking a place in the queue after everything else replaces the default draw.
  useFrame((_, delta) => composer.render(delta), 1);
  return null;
};

/** Post-processing for the whole picture; only where there is power to spare. */
export const Effects = ({ enabled }: { enabled: boolean }) => (enabled ? <Glow /> : null);
