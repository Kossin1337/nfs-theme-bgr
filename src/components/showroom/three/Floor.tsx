import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CircleGeometry, Color, LinearMipmapLinearFilter, Matrix4, ShaderMaterial, Vector2 } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { Car } from "../../../data/fleet";
import { EDGE, NOISE, OUTPUT } from "./glsl";
import { lampPass } from "./lampPass";
import type { StageLink } from "./link";
import { readPage } from "./page";

const RADIUS = 24;
/** The brightest the image of the car in the floor may get; 1 is white paper. */
const SHEEN = "0.035";
/** The floor at its brightest, right under the lamps. */
const LIT = "#211d1c";
/** The pool of light the lamps over the turntable lay on it. */
const POOL = "#574a44";

/**
 * Polished dark concrete. A pool of light lies under the car and falls off into darkness;
 * further out the floor melts into the page colour. With a mirror picture it also carries
 * a faint image of the car, close to where the car stands: a polished floor, not a mirror.
 */
const floorShader = (mirror: boolean) => ({
  name: mirror ? "MirrorFloor" : "Floor",
  uniforms: {
    color: { value: new Color(LIT) },
    uPool: { value: new Color(POOL) },
    uPage: { value: new Color() },
    tDiffuse: { value: null },
    textureMatrix: { value: new Matrix4() },
    // Half the width and half the length of the car on stage, metres.
    uCar: { value: new Vector2(1, 2.3) },
    // How brightly the stage is lit (link.ts).
    uLight: { value: 1 },
  },
  vertexShader: `uniform mat4 textureMatrix; varying vec2 p; varying vec3 vWorld; varying vec4 vMirror; varying vec4 vClip;
    void main(){
      p = position.xy;
      vMirror = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = vClip = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `${mirror ? "#define MIRROR" : ""}
    uniform vec3 color; uniform vec3 uPage; uniform sampler2D tDiffuse; uniform vec2 uCar; uniform vec3 uPool; uniform float uLight;
    varying vec2 p; varying vec3 vWorld; varying vec4 vMirror; varying vec4 vClip;
    ${NOISE}
    ${EDGE}
    void main(){
      float r = length(p);
      float grain = noise(p * 2.3) * 0.6 + noise(p * 9.0) * 0.4;
      // The spill of the whole studio, and inside it the pool of the lamps over the turntable.
      float spill = 1.0 - smoothstep(0.5, 7.0, r);
      float pool = exp(-r * r / 7.0) * uLight;
      // All of it on top of the page colour, so the floor never ends in a dark rim.
      vec3 c = uPage * (0.75 + 0.25 * (1.0 - spill)) + (color * (0.2 + 0.55 * spill * spill) * spill + uPool * pool) * (0.9 + 0.2 * grain);
      #ifdef MIRROR
        // Nine looks at a shrunken copy of the mirror picture: a soft, even blur that widens away from the car.
        float spread = (0.003 + 0.006 * smoothstep(1.0, 3.6, r)) * vMirror.w;
        vec3 seen = texture2DProj(tDiffuse, vMirror, 1.5).rgb * 0.2;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.7853982 + 0.4;
          vec4 at = vMirror;
          at.xy += vec2(cos(a), sin(a)) * spread * (i % 2 == 0 ? 1.0 : 0.55);
          seen += texture2DProj(tDiffuse, at, 2.0).rgb * 0.1;
        }
        // The image is strongest at the car's feet and gone a good metre away from it,
        // and however white the car, it never lifts the floor above a dim sheen.
        float away = length(max(abs(p) - uCar, 0.0));
        float glance = 1.0 - normalize(cameraPosition - vWorld).y;
        seen *= (0.07 + 0.22 * pow(glance, 3.0)) * exp(-away * away / 0.5);
        float bright = max(seen.r, max(seen.g, seen.b));
        c += seen * (${SHEEN} * (1.0 - exp(-bright / ${SHEEN})) / max(bright, 0.0001));
      #endif
      gl_FragColor = vec4(mix(c, uPage, max(smoothstep(3.4, 8.5, r), edge())), 1.0);
      ${OUTPUT}
    }`,
});

interface FloorProps {
  /** Half the width and half the length of the car on stage, metres. */
  footprint: Vector2;
  link: StageLink;
}

/** The pool of light follows the stage lighting, the far floor the page. */
const useStageLight = (material: ShaderMaterial, link: StageLink) =>
  useFrame(() => {
    material.uniforms.uLight.value = Math.min(link.light, 1);
    readPage(material.uniforms.uPage.value);
  });

/** Floor with the car mirrored in it: the scene is drawn a second time, so desktops only. */
const MirrorFloor = ({ footprint, link }: FloorProps) => {
  const size = useThree((state) => state.size);
  const floor = useMemo(() => {
    const reflector = new Reflector(new CircleGeometry(RADIUS, 64), { shader: floorShader(true), color: LIT, multisample: 0 });
    reflector.rotation.x = -Math.PI / 2;
    // The blur of the reflection comes for free from the smaller copies of the picture.
    const picture = reflector.getRenderTarget().texture;
    picture.generateMipmaps = true;
    picture.minFilter = LinearMipmapLinearFilter;
    // No need to take the mirror picture again for the picture of the lamps.
    const takePicture = reflector.onBeforeRender;
    reflector.onBeforeRender = (...scene) => {
      if (!lampPass.drawing) takePicture.apply(reflector, scene);
    };
    return reflector;
  }, []);
  useEffect(() => void (floor.material as ShaderMaterial).uniforms.uCar.value.copy(footprint), [floor, footprint]);
  useStageLight(floor.material as ShaderMaterial, link);
  useEffect(
    () => () => {
      floor.geometry.dispose();
      floor.dispose();
    },
    [floor]
  );
  // Half the picture is plenty for a blurred reflection.
  useEffect(() => floor.getRenderTarget().setSize(Math.ceil(size.width / 2), Math.ceil(size.height / 2)), [floor, size]);
  return <primitive object={floor} />;
};

const PlainFloor = ({ link }: Pick<FloorProps, "link">) => {
  const material = useMemo(() => new ShaderMaterial(floorShader(false)), []);
  useEffect(() => () => material.dispose(), [material]);
  useStageLight(material, link);
  return (
    <mesh rotation-x={-Math.PI / 2} material={material}>
      <circleGeometry args={[RADIUS, 64]} />
    </mesh>
  );
};

export const Floor = ({ mirror, car, link }: { mirror: boolean; car: Car; link: StageLink }) => {
  const [length, width] = car.dimensions;
  const footprint = useMemo(() => new Vector2(width / 2000, length / 2000), [width, length]);
  return mirror ? <MirrorFloor footprint={footprint} link={link} /> : <PlainFloor link={link} />;
};
