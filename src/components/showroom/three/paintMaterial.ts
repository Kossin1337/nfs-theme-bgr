import { Color, MeshPhysicalMaterial, Vector4 } from "three";
import type { Mask } from "./masks";

export type Finish = "gloss" | "metallic" | "satin";

export const FINISHES: Record<Finish, { metalness: number; roughness: number; clearcoat: number; clearcoatRoughness: number }> = {
  gloss: { metalness: 0.0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03 },
  metallic: { metalness: 0.72, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 },
  satin: { metalness: 0.5, roughness: 0.46, clearcoat: 0.12, clearcoatRoughness: 0.5 },
};

export interface PaintUniforms {
  color: { value: Color };
  finish: { value: Vector4 };
  lights: { value: number };
}

export const createPaintUniforms = (): PaintUniforms => ({
  color: { value: new Color("#888") },
  finish: { value: new Vector4(0, 0.4, 1, 0.03) },
  lights: { value: 1 },
});

type Projection = "zy" | "xy" | "xz";

/**
 * One physical material for a whole panel. The mask decides, per pixel, whether
 * it is paint, gloss black/glass, matte plastic, chrome or a lamp:
 *   R = gloss black, G = chrome, B = matte plastic, R+G = white lamp, R+B = red lamp.
 * Wheel arches are cut by discarding fragments, which keeps the edge pixel-sharp.
 */
export const createPanelMaterial = (
  paint: PaintUniforms,
  mask: Mask | null,
  projection: Projection,
  arch: { x: number; y: number; front: number; rear: number; radius: number } | null
) => {
  const material = new MeshPhysicalMaterial({ clearcoat: 1 });
  const rect = mask?.rect ?? { x: 0, y: 0, w: 1, h: 1 };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uPaint: paint.color,
      uFinish: paint.finish,
      uLights: paint.lights,
      uMask: { value: mask?.texture ?? null },
      uRect: { value: new Vector4(rect.x, rect.y, rect.w, rect.h) },
      uArch: { value: new Vector4(arch?.y ?? 0, arch?.front ?? 0, arch?.rear ?? 0, arch?.radius ?? 0) },
      uArchX: { value: arch?.x ?? 99 },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vLocal;
        uniform vec3 uPaint; uniform vec4 uFinish; uniform float uLights;
        uniform sampler2D uMask; uniform vec4 uRect; uniform vec4 uArch; uniform float uArchX;`
      )
      .replace(
        "#include <color_fragment>",
        `if (abs(vLocal.x) > uArchX &&
            min(distance(vLocal.zy, vec2(uArch.y, uArch.x)), distance(vLocal.zy, vec2(uArch.z, uArch.x))) < uArch.w) discard;
        vec3 ink = ${mask ? `texture2D(uMask, (vLocal.${projection} - uRect.xy) / uRect.zw).rgb` : "vec3(0.0)"};
        float whiteLamp = smoothstep(0.45, 0.95, ink.r * ink.g);
        float redLamp = smoothstep(0.45, 0.95, ink.r * ink.b);
        float gloss = ink.r;
        float chrome = ink.g * (1.0 - ink.r);
        float matte = ink.b * (1.0 - ink.r);
        diffuseColor.rgb = uPaint;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.005, 0.007), gloss);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), matte);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75), chrome);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = mix(mix(mix(uFinish.y, 0.12, gloss), 0.75, matte), 0.16, chrome);"
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor = mix(mix(uFinish.x, 0.0, max(gloss, matte)), 1.0, chrome);"
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance += (whiteLamp * vec3(2.6, 2.9, 3.2) + redLamp * vec3(3.4, 0.05, 0.08)) * uLights;"
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
        material.clearcoat = mix(uFinish.z, 0.0, max(matte, chrome));
        material.clearcoat = mix(material.clearcoat, 1.0, gloss);
        material.clearcoatRoughness = max(mix(uFinish.w, 0.02, gloss), 0.0525);`
      );
  };
  material.customProgramCacheKey = () => `panel-${projection}-${mask ? 1 : 0}`;
  return material;
};
