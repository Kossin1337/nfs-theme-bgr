import { AdaptiveDpr, MeshReflectorMaterial, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, type Ref, Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Group, MathUtils, type PerspectiveCamera, ShaderMaterial, Vector2 } from "three";
import type { Car } from "../../../data/fleet";
import { type CarLook, GeneratedCar } from "./CarModel";
import { GlbCar } from "./GlbCar";
import { Studio } from "./Studio";

export interface SceneHandle {
  zoom: (factor: number) => void;
}

interface SceneProps {
  car: Car;
  look: CarLook;
  /** Rendering stops completely while the section is off screen. */
  active: boolean;
  autoRotate: boolean;
  /** Mirror floor; skipped on phones and tablets. */
  reflections: boolean;
  /** Side panels cover part of the canvas on wide screens. */
  panels: boolean;
  handle: Ref<SceneHandle>;
}

const Car3D = ({ car, look }: { car: Car; look: CarLook }) =>
  car.model || car.style === "mid-engine" ? <GlbCar car={car} look={look} /> : <GeneratedCar car={car} look={look} />;

/** Slides each new car onto the turntable. */
const Entrance = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<Group>(null);
  const progress = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) * 1.7);
    const rest = (1 - progress.current) ** 3;
    ref.current.position.z = -2.4 * rest;
    ref.current.rotation.y = -0.5 * rest;
  });
  return (
    <group ref={ref} position-z={-2.4} rotation-y={-0.5}>
      {children}
    </group>
  );
};

/** Neon rings and a soft pool of light around the car. */
const Turntable = () => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p;
          float ring(float r, float at, float w){ return exp(-pow((r - at) / w, 2.0)); }
          void main(){
            float r = length(p); float a = atan(p.y, p.x);
            vec3 blue = vec3(0.03, 0.58, 0.9); vec3 orange = vec3(1.0, 0.5, 0.0);
            float dash = smoothstep(0.35, 0.5, abs(fract(a * 24.0 / 6.28318) - 0.5) + 0.12);
            vec3 c = blue * (ring(r, 3.45, 0.02) * 1.6 + ring(r, 3.45, 0.22) * 0.28);
            c += orange * ring(r, 3.72, 0.03) * dash * 0.7;
            c += blue * 0.05 * smoothstep(4.0, 0.0, r);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={material}>
      <circleGeometry args={[5, 96]} />
    </mesh>
  );
};

/** Fades the floor into the page background so it has no visible edge. */
const FloorFade = () => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p;
          void main(){
            gl_FragColor = vec4(vec3(5.0, 0.0, 5.0) / 255.0, smoothstep(2.6, 7.0, length(p)));
          }`,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.002} material={material} renderOrder={-1}>
      <circleGeometry args={[26, 64]} />
    </mesh>
  );
};

/** Soft shadow shaped to the car's footprint, so it never needs a second render pass. */
const CarShadow = ({ car }: { car: Car }) => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uHalf: { value: new Vector2(car.dimensions[1] / 2000, car.dimensions[0] / 2000) } },
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 p; uniform vec2 uHalf;
          void main(){
            vec2 q = abs(p) - uHalf + 0.45;
            float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.45;
            gl_FragColor = vec4(0.0, 0.0, 0.0, 0.96 * (1.0 - smoothstep(-0.35, 0.4, d)));
          }`,
      }),
    [car]
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.006} material={material} renderOrder={2}>
      <planeGeometry args={[4, 8]} />
    </mesh>
  );
};

const Rig = ({ car, autoRotate, panels, handle }: Pick<SceneProps, "car" | "autoRotate" | "panels" | "handle">) => {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const [grabbed, setGrabbed] = useState(false);
  const { camera, size, gl } = useThree();
  const [length, , height] = car.dimensions.map((mm) => mm / 1000);

  // Distance at which the whole car fits whatever shape the canvas has.
  const distance = useMemo(() => {
    const tan = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2));
    const usable = panels ? Math.max(0.45, 1 - 640 / size.width) : 0.94;
    const byWidth = (length * 0.53) / (tan * (size.width / size.height) * usable);
    const byHeight = (height * 1.15) / tan;
    return Math.max(byWidth, byHeight) + length * 0.22;
  }, [camera, size.width, size.height, panels, length, height]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    orbit.minDistance = distance * 0.5;
    orbit.maxDistance = distance * 1.25;
    camera.position.sub(orbit.target).setLength(distance).add(orbit.target);
    orbit.update();
  }, [camera, distance]);

  // Let vertical swipes scroll the page; horizontal ones spin the car.
  useEffect(() => {
    gl.domElement.style.touchAction = "pan-y";
  }, [gl]);

  // The wheel scrolls the page until the visitor has actually grabbed the car.
  useEffect(() => {
    const el = gl.domElement;
    const grab = () => setGrabbed(true);
    const release = () => setGrabbed(false);
    el.addEventListener("pointerdown", grab);
    el.addEventListener("pointerleave", release);
    return () => {
      el.removeEventListener("pointerdown", grab);
      el.removeEventListener("pointerleave", release);
    };
  }, [gl]);

  useImperativeHandle(handle, () => ({
    zoom: (factor) => {
      const orbit = controls.current;
      if (!orbit) return;
      const next = MathUtils.clamp(orbit.getDistance() * factor, orbit.minDistance, orbit.maxDistance);
      camera.position.sub(orbit.target).setLength(next).add(orbit.target);
      orbit.update();
    },
  }));

  return (
    <OrbitControls
      ref={controls}
      target={[0, panels ? 0.35 : 0.5, 0]}
      enablePan={false}
      enableZoom={grabbed}
      minPolarAngle={0.75}
      maxPolarAngle={1.5}
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      dampingFactor={0.08}
    />
  );
};

const Scene = ({ car, look, active, autoRotate, reflections, panels, handle }: SceneProps) => {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 28, position: [5.4, 1.9, 7.6], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      // By default sizing waits for a pause in scrolling anywhere on the page. The brand
      // ticker never stops scrolling, so the canvas would never get a size.
      resize={{ scroll: false, debounce: 0 }}
    >
      <color attach="background" args={["#050005"]} />
      <AdaptiveDpr />
      <Suspense fallback={null}>
        <Studio />
        <Entrance key={car.id}>
          <Car3D car={car} look={look} />
          <CarShadow car={car} />
        </Entrance>
      </Suspense>
      <FloorFade />
      <Turntable />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.001}>
        <circleGeometry args={[24, 64]} />
        {reflections ? (
          <MeshReflectorMaterial
            color="#060409"
            metalness={0.6}
            roughness={0.85}
            resolution={512}
            blur={[260, 60]}
            mixBlur={1}
            mixStrength={9}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            mirror={0}
          />
        ) : (
          <meshStandardMaterial color="#060409" roughness={0.9} metalness={0} envMapIntensity={0.3} />
        )}
      </mesh>
      <Rig car={car} autoRotate={autoRotate} panels={panels} handle={handle} />
    </Canvas>
  );
};

export default Scene;
