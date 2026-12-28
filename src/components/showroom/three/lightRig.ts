import { BackSide, Color, DoubleSide, Mesh, PlaneGeometry, RingGeometry, Scene, ShaderMaterial, SphereGeometry } from "three";

/** Site neon, as light. */
const BLUE = "#0a8cf0";
const ORANGE = "#ff8a00";

const VERTEX = "varying vec2 vUv; varying vec3 vDir; void main(){ vUv = uv * 2.0 - 1.0; vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

interface Softbox {
  at: [number, number, number];
  /** Metres: across and up for a standing panel, across and along the car for a ceiling one. */
  size: [number, number];
  /** Faces this point; the ceiling panels look straight down instead. */
  aim?: [number, number, number];
  color: string;
  /** Radiance in the middle; 1 is paper white, softboxes are several times brighter. */
  power: number;
  /** How much of each half-side fades out, 0 (hard edge) to 1 (fades from the centre). */
  feather: [number, number];
}

/** Height the reflections are captured from: about the waistline of a car. */
export const EYE: [number, number, number] = [0, 0.85, 0];

/**
 * The lamps of a car photo studio, laid out around a car at the origin with its nose towards +Z.
 * Soft edges matter most: a hard-edged lamp shows up as a hard grey patch on every flat door.
 */
const SOFTBOXES: Softbox[] = [
  // The big overhead bank: bonnet, roof and screen gradients.
  { at: [0, 7, 0.4], size: [6.5, 15], color: "#f3f7ff", power: 5, feather: [0.55, 0.4] },
  // Neon tubes in the rear corners: thin coloured rim lights, blue on one flank, orange on the other.
  { at: [-7.5, 2.6, -8], size: [0.5, 4.4], aim: [0, 2.6, 0], color: BLUE, power: 9, feather: [0.9, 0.3] },
  { at: [7.5, 2.6, -8], size: [0.5, 4.4], aim: [0, 2.6, 0], color: ORANGE, power: 8, feather: [0.9, 0.3] },
];

const softboxMaterial = ({ color, power, feather }: Softbox) =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { uColor: { value: new Color(color).multiplyScalar(power) }, uFeather: { value: feather } },
    vertexShader: VERTEX,
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform vec2 uFeather;
      void main(){
        vec2 edge = 1.0 - smoothstep(1.0 - uFeather - 0.001, vec2(1.0), abs(vUv));
        gl_FragColor = vec4(uColor * edge.x * edge.y, 1.0);
      }`,
  });

/**
 * The room itself: a ring of light walls around the turntable and a dark polished floor.
 * Seen from above, a door mirrors what lies at and below the horizon, so the walls glow
 * on downwards as they would in the floor. Their top edge is kept fairly crisp: paint only
 * reads as glossy when it has an edge to mirror.
 */
const roomMaterial = () =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uCool: { value: new Color("#dcebff") }, uWarm: { value: new Color("#ffeedd") } },
    vertexShader: VERTEX,
    fragmentShader: `varying vec3 vDir; uniform vec3 uCool; uniform vec3 uWarm;
      void main(){
        vec3 d = normalize(vDir);
        float height = asin(clamp(d.y, -1.0, 1.0));
        float flat_ = max(length(d.xz), 0.0001);
        float flank = abs(d.x) / flat_;
        float nose = d.z / flat_;
        float wall = (1.0 - smoothstep(0.2, 0.25, height)) * pow(smoothstep(-0.7, 0.1, height), 2.0);
        // Flanks brightest, nose softer, tail softest.
        float power = mix(0.8, 1.1, smoothstep(-0.3, 0.3, nose)) + 0.7 * smoothstep(0.35, 0.95, flank);
        vec3 light = mix(uCool, uWarm, smoothstep(-0.4, 0.4, d.x)) * power * wall;
        vec3 dark = d.y > 0.0 ? mix(vec3(0.05, 0.045, 0.065), vec3(0.016, 0.014, 0.024), smoothstep(0.2, 0.7, d.y)) : vec3(0.04, 0.038, 0.05);
        gl_FragColor = vec4(dark + light, 1.0);
      }`,
  });

/**
 * Builds the studio as a throwaway scene. It is photographed once into the reflection map
 * and never drawn on screen, so nothing here costs anything per frame.
 */
export const buildLightRig = () => {
  const scene = new Scene();
  const plane = new PlaneGeometry(1, 1);
  const room = new Mesh(new SphereGeometry(40, 48, 32), roomMaterial());
  room.position.set(...EYE);
  scene.add(room);

  for (const box of SOFTBOXES) {
    const mesh = new Mesh(plane, softboxMaterial(box));
    mesh.position.set(...box.at);
    mesh.scale.set(box.size[0], box.size[1], 1);
    if (box.aim) mesh.lookAt(...box.aim);
    else mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
  }

  // The turntable's neon ring, so sills and bumpers pick up its blue line.
  const ring = new Mesh(new RingGeometry(3.3, 3.6, 96), softboxMaterial({ at: [0, 0, 0], size: [1, 1], color: BLUE, power: 2.5, feather: [0, 0] }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  scene.add(ring);

  const dispose = () =>
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      (o.material as ShaderMaterial).dispose();
    });
  return { scene, dispose };
};
