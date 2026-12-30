import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BackSide, Color, MathUtils, type PerspectiveCamera, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { BRANDS } from "../../../data/brands";
import type { Car } from "../../../data/fleet";
import { type Eye, heroEye, raiseWord, sizeWord, type Viewport, WALL, type WallWindow, wallWindow } from "./backdropLayout";
import { EDGE, OUTPUT } from "./glsl";
import { createLettering, type Written } from "./lettering";
import type { StageLink } from "./link";
import { readGlow } from "./page";
import type { Frame } from "./Rig";

/** Seconds: the old word fades out, the new one fades in. */
const FADE = { out: 0.16, in: 0.4 };
/** Seconds the word takes to find its new place when the car or the free area changes. */
const SETTLE = 0.2;
const HEIGHT = 7;

/**
 * The studio wall behind the turntable, of which only its light is seen: a glow along the
 * horizon that is brightest straight behind the car and gone a few metres up, its sheen on
 * the floor in front of it, and the brand's name in very large, very dim letters. The roofline
 * gets something to stand out against, which a black car on a black page badly needs. The
 * camera can walk all the way round, so the glow and the word keep behind the car as it is
 * seen: they follow the camera, only their height and size are fixed to the room.
 */
const wallMaterial = () =>
  new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    // Stays itself in the picture of the lamps (Effects.tsx); blacked out, this wall would hide the car.
    allowOverride: false,
    blending: AdditiveBlending,
    uniforms: {
      uBlue: { value: new Color("#0893e4") },
      uOrange: { value: new Color("#ffa600") },
      uGlow: { value: new Color() },
      uInk: { value: new Color() },
      uLight: { value: 1 },
      // The way from the car to the middle of the wall as the camera sees it, on the floor plan.
      uBehind: { value: new Vector2(0, -1) },
      tLetters: { value: null },
      // The picture of the word on the wall: height of its middle, 1 / its width, 1 / its height (metres), strength.
      uWord: { value: new Vector4(1, 1, 1, 0) },
    },
    vertexShader: `varying vec3 vWorld; varying vec4 vClip;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = vClip = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying vec3 vWorld; varying vec4 vClip;
      uniform vec3 uBlue; uniform vec3 uOrange; uniform vec3 uGlow; uniform vec3 uInk;
      uniform float uLight; uniform vec2 uBehind; uniform sampler2D tLetters; uniform vec4 uWord;
      const float WALL = ${WALL.toFixed(2)};
      ${EDGE}
      void main(){
        float y = vWorld.y;
        float reach = length(vWorld.xz);
        vec2 dir = vWorld.xz / reach;
        float facing = dot(dir, uBehind);
        bool wall = y > 0.01;
        // Up the wall the glow thins out; on the floor in front of it lies a short sheen of the same light.
        float rise = wall ? (0.55 * exp(-y / 0.32) + 0.45 * exp(-y / 1.7)) * (1.0 - smoothstep(4.0, ${HEIGHT.toFixed(1)}, y)) : 0.5 * exp(-(WALL - reach) / 0.55);
        float spot = mix(0.22, 1.0, smoothstep(0.4, 0.96, facing));
        // The shade of the page, with a touch of blue on the side of the blue tube, orange on the other, like the reflections on the car.
        vec3 c = (uGlow * 2.0 + uBlue * 0.03 * smoothstep(-0.2, 1.0, -dir.x) + uOrange * 0.016 * smoothstep(-0.2, 1.0, dir.x)) * rise * spot;

        float along = WALL * atan(uBehind.x * dir.y - uBehind.y * dir.x, facing);
        vec2 at = vec2(along * uWord.y, (y - uWord.x) * uWord.z) + 0.5;
        float inside = step(abs(at.x - 0.5), 0.5) * step(abs(at.y - 0.5), 0.5) * float(wall);
        c += uInk * texture2D(tLetters, at).r * inside * uWord.w;

        gl_FragColor = vec4(c * uLight * (1.0 - edge()), 1.0);
        ${OUTPUT}
      }`,
  });

export interface BackdropProps {
  car: Car;
  /** Parts of the canvas hidden behind panels and buttons: the word keeps out of them. */
  frame: Frame;
  link: StageLink;
  /** Changes happen at once for visitors who asked for less motion. */
  still: boolean;
  /** A larger picture of the word, where there is memory to spare. */
  sharp: boolean;
}

/** How bright the letters are at their brightest; 1 would be the full ink colour. */
const INK = 0.085;

const ahead = new Vector3();
// Scratch values for the sums done every frame.
const eye: Eye = { height: 2, toCar: 10, tilt: 0.15 };
const seen: WallWindow = { width: 0, top: 0, roof: 0 };

/** The garage beyond the turntable, reduced to its light and a name on the wall. */
export const Backdrop = ({ car, frame, link, still, sharp }: BackdropProps) => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const material = useMemo(wallMaterial, []);
  const lettering = useMemo(() => (sharp ? createLettering(2048, 512) : createLettering(1024, 256)), [sharp]);
  const word = BRANDS.find(({ id }) => id === car.brand)?.name.toUpperCase() ?? "";
  const state = useRef({ shown: "", written: null as Written | null, strength: 0, placed: false });

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.uniforms.tLetters.value = lettering.texture;
    const now = state.current;
    // A new picture is empty: write the word again, and once more when the display face has arrived.
    now.shown = "";
    let live = true;
    void lettering.ready.then(() => {
      if (!live) return;
      now.shown = "";
      invalidate();
    });
    return () => {
      live = false;
      lettering.dispose();
    };
  }, [material, lettering, invalidate]);

  const view = useMemo<Viewport>(
    () => ({ width: size.width, height: size.height, top: frame.top, right: frame.right, bottom: frame.bottom, left: frame.left, fov: camera.fov }),
    [size.width, size.height, frame.top, frame.right, frame.bottom, frame.left, camera.fov]
  );
  const tall = car.dimensions[2] / 1000;
  // The size of the letters is set for the camera's resting place, so it does not change as the visitor looks around.
  const resting = useMemo(() => {
    const [length, width, height] = car.dimensions;
    const dimensions: [number, number, number] = [length / 1000, width / 1000, height / 1000];
    return wallWindow(height / 1000, view, heroEye(dimensions, view));
  }, [car.dimensions, view]);

  useFrame((_, delta) => {
    const now = state.current;
    const { uBehind, uGlow, uInk, uLight, uWord } = material.uniforms;
    const step = Math.min(delta, 0.05);
    eye.toCar = Math.hypot(camera.position.x, camera.position.z);
    eye.height = camera.position.y;
    eye.tilt = Math.asin(MathUtils.clamp(-camera.getWorldDirection(ahead).y, -1, 1));
    if (eye.toCar > 0.001) uBehind.value.set(-camera.position.x / eye.toCar, -camera.position.z / eye.toCar);
    uLight.value = Math.min(link.light, 1);
    readGlow(uGlow.value);
    // The letters are the same shade, lit: bright enough to read on it.
    uInk.value.copy(uGlow.value).multiplyScalar(14).addScalar(0.24);

    // Another word: the old one fades out, the picture is rewritten unseen, the new one fades in.
    if (now.shown !== word) {
      now.strength = still || !now.shown ? 0 : Math.max(0, now.strength - step / FADE.out);
      if (now.strength === 0) {
        now.written = lettering.write(word);
        now.shown = word;
        now.placed = false;
      }
    } else now.strength = still ? 1 : Math.min(1, now.strength + step / FADE.in);

    wallWindow(tall, view, eye, seen);
    const letters = now.written ? sizeWord(now.written.aspect, resting, seen.width) : 0;
    if (!now.written || !letters) {
      uWord.value.w = 0;
      return;
    }
    // The letters keep their heads above the roof from wherever the camera looks.
    const centre = raiseWord(letters, seen);
    // The picture is as much larger than the letters as the letters are smaller than the picture.
    const picture = letters / now.written.cap;
    const ease = still || !now.placed ? 1 : 1 - Math.exp(-step / SETTLE);
    now.placed = true;
    uWord.value.x += (centre - uWord.value.x) * ease;
    uWord.value.y += (1 / (picture * lettering.shape) - uWord.value.y) * ease;
    uWord.value.z += (1 / picture - uWord.value.z) * ease;
    uWord.value.w = INK * now.strength;
  });

  return (
    <>
      <mesh position-y={HEIGHT / 2} material={material} renderOrder={-2}>
        <cylinderGeometry args={[WALL, WALL, HEIGHT, 96, 1, true]} />
      </mesh>
      {/* Turned face down: the wall's material shows the back of things. */}
      <mesh rotation-x={Math.PI / 2} position-y={0.003} material={material} renderOrder={-2}>
        <ringGeometry args={[WALL - 3.5, WALL, 96, 1]} />
      </mesh>
    </>
  );
};
