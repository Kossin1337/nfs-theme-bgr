import { Environment, Lightformer } from "@react-three/drei";

/** Softbox rig baked once into an environment map - no HDR download needed. */
export const Studio = () => (
  <>
    <ambientLight intensity={0.4} />
    <directionalLight position={[4, 6, 6]} intensity={1.3} />
    <directionalLight position={[-6, 4, -5]} intensity={0.4} color="#7fd4ff" />
    <Environment resolution={256} frames={1} environmentIntensity={1.35}>
      <color attach="background" args={["#0d0a12"]} />
      <Lightformer intensity={3.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[3.2, 11, 1]} />
      <Lightformer intensity={2} position={[-4.5, 5, 0]} rotation-x={Math.PI / 2} scale={[0.7, 11, 1]} />
      <Lightformer intensity={2} position={[4.5, 5, 0]} rotation-x={Math.PI / 2} scale={[0.7, 11, 1]} />
      <Lightformer intensity={2} position={[-9, 1.8, 0]} rotation-y={Math.PI / 2} scale={[14, 1.6, 1]} color="#a8e0ff" />
      <Lightformer intensity={2} position={[9, 1.8, 0]} rotation-y={-Math.PI / 2} scale={[14, 1.6, 1]} color="#ffe2b8" />
      <Lightformer intensity={0.6} position={[0, 2, 10]} rotation-y={Math.PI} scale={[10, 1.8, 1]} />
      <Lightformer intensity={0.35} position={[0, 2, -10]} scale={[10, 1.8, 1]} color="#4fd0f5" />
    </Environment>
  </>
);
