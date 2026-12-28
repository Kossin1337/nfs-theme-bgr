export type Finish = "gloss" | "metallic" | "satin";

export interface CarLook {
  paint: string;
  finish: Finish;
  rims: string;
  calipers: string;
  lights: boolean;
}

export const FINISHES: Record<Finish, { metalness: number; roughness: number; clearcoat: number; clearcoatRoughness: number }> = {
  gloss: { metalness: 0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 },
  metallic: { metalness: 0.6, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08 },
  satin: { metalness: 0.45, roughness: 0.48, clearcoat: 0.1, clearcoatRoughness: 0.5 },
};
