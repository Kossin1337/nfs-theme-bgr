import {
  Color,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Object3D,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Floor the shadow covers, metres across and along: the longest car plus room for the soft edge. */
export const SHADOW_AREA: [number, number] = [3.8, 7.6];

const FINE: [number, number] = [256, 512];
const COARSE: [number, number] = [64, 128];

/**
 * Paints every part of the car by its height above the floor.
 * Red: touching the ground (tyres). Green: hanging low over it (the body).
 */
const heights = new ShaderMaterial({
  side: DoubleSide,
  vertexShader: "varying float vHeight; void main(){ vec4 world = modelMatrix * vec4(position, 1.0); vHeight = world.y; gl_Position = projectionMatrix * viewMatrix * world; }",
  fragmentShader: "varying float vHeight; void main(){ gl_FragColor = vec4(1.0 - smoothstep(0.02, 0.16, vHeight), 1.0 - smoothstep(0.0, 1.2, vHeight), 0.0, 1.0); }",
});

const blur = new ShaderMaterial({
  uniforms: { map: { value: null }, uStep: { value: new Vector2() } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D map; uniform vec2 uStep; varying vec2 vUv;
    void main(){
      vec4 sum = texture2D(map, vUv) * 0.1964825501511404;
      sum += (texture2D(map, vUv + uStep * 1.411764705882353) + texture2D(map, vUv - uStep * 1.411764705882353)) * 0.2969069646728344;
      sum += (texture2D(map, vUv + uStep * 3.2941176470588234) + texture2D(map, vUv - uStep * 3.2941176470588234)) * 0.09447039785044732;
      sum += (texture2D(map, vUv + uStep * 5.176470588235294) + texture2D(map, vUv - uStep * 5.176470588235294)) * 0.010381362401148057;
      gl_FragColor = sum;
    }`,
});

// Shared by every bake, so switching cars never compiles a shader.
const quad = new FullScreenQuad(blur);
const pit = new Scene();
pit.overrideMaterial = heights;
const eye = new OrthographicCamera(-SHADOW_AREA[0] / 2, SHADOW_AREA[0] / 2, SHADOW_AREA[1] / 2, -SHADOW_AREA[1] / 2, 0.1, 10);
eye.position.set(0, -2, 0);
eye.up.set(0, 0, 1);
eye.lookAt(0, 0, 0);
const clearColor = new Color();

const target = ([width, height]: [number, number], mipmaps = false) =>
  new WebGLRenderTarget(width, height, {
    depthBuffer: mipmaps,
    generateMipmaps: mipmaps,
    minFilter: mipmaps ? LinearMipmapLinearFilter : LinearFilter,
    magFilter: LinearFilter,
  });

export interface ContactShadow {
  /** Tight, dark patches where the tyres meet the floor. */
  contact: WebGLRenderTarget;
  /** The broad, soft shade under the body. */
  body: WebGLRenderTarget;
  dispose: () => void;
}

/**
 * Looks at the car from under the floor, once, and turns what it sees into a shadow:
 * the true outline of this car, darkest where it touches the ground. Costs one small
 * draw of the car per car, nothing per frame.
 */
export const bakeContactShadow = (gl: WebGLRenderer, car: Object3D): ContactShadow => {
  const before = { target: gl.getRenderTarget(), autoClear: gl.autoClear, alpha: gl.getClearAlpha() };
  gl.getClearColor(clearColor);
  gl.autoClear = true;
  gl.setClearColor(0x000000, 1);

  const seen = target(FINE, true);
  pit.add(car);
  gl.setRenderTarget(seen);
  gl.render(pit, eye);
  pit.remove(car);

  const pass = (from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.map.value = from.texture;
    blur.uniforms.uStep.value.set(x / to.width, y / to.height);
    gl.setRenderTarget(to);
    quad.render(gl);
  };
  const contact = target(FINE);
  const body = target(COARSE);
  const fine = target(FINE);
  const coarse = target(COARSE);
  pass(seen, fine, 1, 0);
  pass(fine, contact, 0, 1);
  // The coarse target reads a pre-shrunk copy of the picture, then is blurred twice to spread about 30 cm.
  pass(seen, coarse, 1, 0);
  pass(coarse, body, 0, 1);
  pass(body, coarse, 1.6, 0);
  pass(coarse, body, 0, 1.6);
  for (const scratch of [seen, fine, coarse]) scratch.dispose();
  blur.uniforms.map.value = null;

  gl.setRenderTarget(before.target);
  gl.autoClear = before.autoClear;
  gl.setClearColor(clearColor, before.alpha);
  return {
    contact,
    body,
    dispose: () => {
      contact.dispose();
      body.dispose();
    },
  };
};
