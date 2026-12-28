export type Finish = "gloss" | "metallic" | "satin";

export interface CarLook {
  paint: string;
  finish: Finish;
  rims: string;
  calipers: string;
  lights: boolean;
}

interface PaintFinish {
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

/**
 * Car paint is two layers: a colour coat and a lacquer on top. The lacquer carries the
 * sharp reflections, the colour coat decides how the colour itself catches the light.
 * Every finish keeps some lacquer, so switching finish never rebuilds the shader.
 */
export const FINISHES: Record<Finish, PaintFinish> = {
  // Solid colour: a flat, saturated coat under a mirror lacquer.
  gloss: { metalness: 0, roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 },
  // Metal flakes brighten towards the light and darken away from it.
  metallic: { metalness: 0.6, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.03 },
  // Frozen look: broad, milky highlights and almost no mirror.
  satin: { metalness: 0.45, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 },
};
