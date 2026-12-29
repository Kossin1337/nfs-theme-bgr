import { useGLTF } from "@react-three/drei";
import { modelUrl } from "../../../data/models";

/** Parsed models kept in memory. Each is a few megabytes, and a visitor may click through all thirty. */
const KEEP = 8;

/** Most recently wanted first. */
let recent: string[] = [];

/** Starts downloading a car's model so it is ready when it is chosen. */
export const preloadCar = (id: string) => {
  recent = [id, ...recent.filter((other) => other !== id)];
  useGLTF.preload(modelUrl(id));
};

/**
 * Drops the models that were used longest ago. Cars on stage are never dropped: their
 * component would have to load them again in the middle of a render.
 */
export const trimModels = (onStage: string[]) => {
  recent = [...onStage, ...recent.filter((id) => !onStage.includes(id))];
  for (const id of recent.splice(Math.max(KEEP, onStage.length))) useGLTF.clear(modelUrl(id));
};

/** Forgets a model whose download failed, so the next try starts afresh. */
export const forgetCar = (id: string) => {
  recent = recent.filter((other) => other !== id);
  useGLTF.clear(modelUrl(id));
};
