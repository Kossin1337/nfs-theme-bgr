import { type Material, MeshPhysicalMaterial, type MeshStandardMaterial } from "three";
import { type CarLook, FINISHES } from "./look";

type Tweak = Partial<Pick<MeshStandardMaterial, "roughness" | "metalness" | "opacity" | "envMapIntensity">> & { color?: string };

/**
 * How each named part should look in the studio. tools/models.mjs only labels the parts;
 * the finish is decided here so that every car, whatever its source, gets the same rubber,
 * glass and chrome. A colour is applied only to parts that are plainly coloured in the file.
 */
const PARTS: Record<string, Tweak> = {
  // Dark tinted glass: mostly mirror, a hint of the cabin behind it.
  glass: { color: "#05080b", opacity: 0.8, roughness: 0.03, metalness: 0, envMapIntensity: 1.2 },
  lens: { color: "#dde6ee", opacity: 0.1, roughness: 0.02, metalness: 0, envMapIntensity: 1.2 },
  // Rubber is dark grey, never black, and barely reflects.
  tire: { color: "#17171a", roughness: 0.86, metalness: 0, envMapIntensity: 0.6 },
  black: { color: "#0e0e10", roughness: 0.62, metalness: 0 },
  gloss: { color: "#040405", roughness: 0.06, metalness: 0 },
  chrome: { color: "#eef1f5", roughness: 0.04, metalness: 1 },
  metal: { roughness: 0.32, metalness: 1 },
  darkmetal: { roughness: 0.42, metalness: 1 },
  rim: { roughness: 0.24, metalness: 1 },
  caliper: { roughness: 0.38, metalness: 0.15 },
  interior: { color: "#121215", roughness: 0.8, metalness: 0 },
  leather: { roughness: 0.6, metalness: 0 },
  // Lamps are reflector bowls until they are switched on.
  headlight: { color: "#eef3f8", roughness: 0.22, metalness: 0.7 },
  taillight: { color: "#5c0408", roughness: 0.12, metalness: 0 },
  indicator: { roughness: 0.15, metalness: 0 },
};

/** "leather-8a7356" is the leather part in a colour of its own. */
const partOf = (material: Material) => material.name.split("-")[0];

/**
 * Glass is only as see-through as it is dark: where it mirrors a lamp, the reflection
 * should hide what is behind it instead of fading with the glass.
 */
const mirrorOverTint = (material: MeshStandardMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float tint = diffuseColor.a;
      diffuseColor.a = mix(tint, 1.0, clamp(dot(totalSpecular, vec3(0.3333)), 0.0, 1.0));
      outgoingLight = (totalDiffuse * tint + totalSpecular) / diffuseColor.a;
      #include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => "mirror-over-tint";
};

/** A lamp is a beam: blinding when you look into it, a dim glow from the side. */
const beam = (material: MeshStandardMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      totalEmissiveRadiance *= mix(0.2, 1.0, pow(abs(dot(normal, normalize(vViewPosition))), 2.5));`
    );
  };
  material.customProgramCacheKey = () => "beam";
};

/** This car's own copy of a material from the file, finished for the studio. */
export const dress = (source: MeshStandardMaterial): MeshStandardMaterial => {
  const part = partOf(source);
  if (part === "paint") {
    const { name, map, normalMap, side } = source;
    return new MeshPhysicalMaterial({ name, map, normalMap, side });
  }
  const material = source.clone();
  const tweak = PARTS[part];
  if (!tweak) return material;
  const { color, ...rest } = tweak;
  Object.assign(material, rest);
  if (color && !material.map && source.name === part) material.color.set(color);
  if (part === "glass" || part === "lens") mirrorOverTint(material);
  if (part === "headlight" || part === "taillight") beam(material);
  return material;
};

/** Applies the visitor's choices. Only numbers and colours change, never the shader. */
export const applyLook = (material: MeshStandardMaterial, look: CarLook) => {
  switch (partOf(material)) {
    case "paint":
      material.color.set(look.paint);
      Object.assign(material, FINISHES[look.finish]);
      break;
    case "rim":
      material.color.set(look.rims);
      break;
    case "caliper":
      material.color.set(look.calipers);
      break;
    case "headlight":
      material.emissive.set("#dfe9ff");
      material.emissiveIntensity = look.lights ? 5 : 0;
      break;
    case "taillight":
      material.emissive.set("#ff160e");
      material.emissiveIntensity = look.lights ? 4 : 0;
      break;
  }
};
