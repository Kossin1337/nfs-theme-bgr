import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CircleGeometry, Color, LinearMipmapLinearFilter, Matrix4, ShaderMaterial } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EDGE, NOISE, OUTPUT, PAGE } from "./glsl";

const RADIUS = 24;
/** The floor at its brightest, right under the lamps. */
const LIT = "#1d1c26";

/**
 * Polished dark concrete. It is lit only around the turntable and melts into the page
 * colour further out. With a mirror picture it also reflects the car, blurred and
 * broken up by the grain of the floor.
 */
const floorShader = (mirror: boolean) => ({
  name: mirror ? "MirrorFloor" : "Floor",
  uniforms: {
    color: { value: new Color(LIT) },
    uPage: { value: new Color(PAGE) },
    tDiffuse: { value: null },
    textureMatrix: { value: new Matrix4() },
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
    uniform vec3 color; uniform vec3 uPage; uniform sampler2D tDiffuse;
    varying vec2 p; varying vec3 vWorld; varying vec4 vMirror; varying vec4 vClip;
    ${NOISE}
    ${EDGE}
    void main(){
      float r = length(p);
      float grain = noise(p * 2.3) * 0.6 + noise(p * 9.0) * 0.4;
      float pool = 1.0 - smoothstep(0.5, 7.0, r);
      vec3 c = color * (0.25 + 0.75 * pool * pool) * (0.8 + 0.4 * grain);
      #ifdef MIRROR
        // A floor mirrors most when you look along it.
        float glance = 1.0 - normalize(cameraPosition - vWorld).y;
        vec4 at = vMirror;
        at.xy += (vec2(noise(p * 7.0), noise(p * 7.0 + 31.0)) - 0.5) * 0.004 * at.w;
        vec3 seen = texture2DProj(tDiffuse, at, 2.0).rgb * 0.5 + texture2DProj(tDiffuse, at, 3.4).rgb * 0.5;
        c += seen * (0.16 + 0.6 * pow(glance, 3.0)) * (0.55 + 0.45 * grain);
      #endif
      gl_FragColor = vec4(mix(c, uPage, max(smoothstep(3.4, 8.5, r), edge())), 1.0);
      ${OUTPUT}
    }`,
});

/** Floor with the car mirrored in it: the scene is drawn a second time, so desktops only. */
const MirrorFloor = () => {
  const size = useThree((state) => state.size);
  const floor = useMemo(() => {
    const reflector = new Reflector(new CircleGeometry(RADIUS, 64), { shader: floorShader(true), color: LIT, multisample: 0 });
    reflector.rotation.x = -Math.PI / 2;
    // The blur of the reflection comes for free from the smaller copies of the picture.
    const picture = reflector.getRenderTarget().texture;
    picture.generateMipmaps = true;
    picture.minFilter = LinearMipmapLinearFilter;
    return reflector;
  }, []);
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

const PlainFloor = () => {
  const material = useMemo(() => new ShaderMaterial(floorShader(false)), []);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} material={material}>
      <circleGeometry args={[RADIUS, 64]} />
    </mesh>
  );
};

export const Floor = ({ mirror }: { mirror: boolean }) => (mirror ? <MirrorFloor /> : <PlainFloor />);
