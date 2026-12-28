// @ts-nocheck
import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import { FLEET } from "./data/fleet";
import { GeneratedCar } from "./components/showroom/three/CarModel";
import { Studio } from "./components/showroom/three/Studio";
import { GlbCar } from "./components/showroom/three/GlbCar";
const q = new URLSearchParams(location.search);
const ang = +(q.get("a") ?? 40) * Math.PI / 180, el=(+(q.get("e")??9))*Math.PI/180, d=+(q.get("d")??12.2);
window.FLEET=FLEET;
const App=()=>{const [id,set]=useState(null);window.setCar=set;const car=FLEET.find(c=>c.id===id);if(!car)return null;const C=car.style==="mid-engine"?GlbCar:GeneratedCar;
return <Canvas dpr={1} gl={{preserveDrawingBuffer:true,alpha:true,antialias:true}} frameloop="demand" camera={{fov:14,position:[Math.sin(ang)*Math.cos(el)*d*1.08,Math.sin(el)*d*1.08+.6,Math.cos(ang)*Math.cos(el)*d*1.08]}} onCreated={({camera})=>camera.lookAt(0,.78,0)}><Suspense fallback={null}><Studio/><C key={id} car={car} look={{paint:car.color,finish:"metallic",rims:"#a9adb1",calipers:"#d11220",lights:true,doorsOpen:!!q.get("doors")}}/><ContactShadows key={"s"+id} opacity={.9} scale={9} blur={1.6} far={1.5} frames={1}/></Suspense></Canvas>};
createRoot(document.getElementById("r")).render(<App/>);
