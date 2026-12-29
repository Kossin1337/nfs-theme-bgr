import { Color, type Material, MathUtils, MeshPhysicalMaterial, type MeshStandardMaterial } from "three";
import { type CarLook, FINISHES } from "./look";

type Tweak = Partial<Pick<MeshStandardMaterial, "roughness" | "metalness" | "opacity" | "envMapIntensity">> & { color?: string };

/**
 * How each named part should look in the studio. tools/models.mjs only labels the parts;
 * the finish is decided here so that every car, whatever its source, gets the same rubber,
 * glass and chrome. A colour is applied only to parts that are plainly coloured in the file.
 */
const PARTS: Record<string, Tweak> = {
  // Dark tinted glass with the cabin showing through.
  glass: { color: "#05080b", opacity: 0.62, roughness: 0.03, metalness: 0, envMapIntensity: 0.1 },
  lens: { color: "#dde6ee", opacity: 0.1, roughness: 0.02, metalness: 0, envMapIntensity: 0.25 },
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

/** The brightest a reflection on glass may get; 1 is white paper. */
const GLASS_CEILING = "0.07";

/** How strongly a painted lamp unit shines with its own picture. */
const LAMPS_GLOW = 2.2;

/** A lamp unit that brings its own picture of what glows; tools/models.mjs names it. */
const GLOW = /^lamps-glow(-|$)/;

/** "leather-8a7356" is the leather part in a colour of its own. */
const partOf = (material: Material) => material.name.split("-")[0];

/**
 * Glass stays glass from every side: dark, see-through, with only a faint image of the
 * studio on it. Left alone, a raked windscreen mirrors the whole overhead lamp bank and
 * turns into a grey slab; here the reflection levels off at a low ceiling, so the bank
 * becomes a soft sheen and only the brightest strip still draws a line.
 */
const faintMirror = (material: MeshStandardMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float tint = diffuseColor.a;
      float mirrored = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b));
      vec3 sheen = totalSpecular * (${GLASS_CEILING} * (1.0 - exp(-mirrored / ${GLASS_CEILING})) / max(mirrored, 0.0001));
      // The sheen lies on top of the tint instead of fading with it.
      diffuseColor.a = tint + (1.0 - tint) * dot(sheen, vec3(0.3333));
      outgoingLight = (totalDiffuse * tint + sheen + totalEmissiveRadiance) / diffuseColor.a;
      #include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => "faint-mirror";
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
  // See-through parts stay themselves in the picture of the lamps (Effects.tsx), or they would hide the lamps behind them.
  if (material.transparent) material.allowOverride = false;
  // A lamp unit painted as one picture shines with that picture: lenses in their colours, housings stay dark.
  // "lamps-glow" shines with the artist's own picture of what glows instead (a tail lamp's light bar, not the badge on the same sheet).
  if (part === "lamps") {
    material.emissiveMap = (GLOW.test(source.name) && material.emissiveMap) || material.map;
    material.emissive.set(material.emissiveMap ? "#ffffff" : material.color);
    material.emissiveIntensity = 0;
    return material;
  }
  const tweak = PARTS[part];
  if (!tweak) return material;
  const { color, ...rest } = tweak;
  Object.assign(material, rest);
  if (color && !material.map && source.name === part) material.color.set(color);
  if (part === "glass" || part === "lens") faintMirror(material);
  if (part === "headlight" || part === "taillight") beam(material);
  return material;
};

const wanted = new Color();
const FINISH_NUMBERS = ["metalness", "roughness", "clearcoat", "clearcoatRoughness"] as const;

/** Moves a colour `share` of the way to another; all the way lands on it exactly. */
const tint = (color: Color, to: string, share: number) => (share >= 1 ? color.set(to) : color.lerp(wanted.set(to), share));

/**
 * Applies the visitor's choices. Only numbers and colours change, never the shader.
 * Lamps that are on are the only solid parts of the car that glow (Effects.tsx).
 *
 * `share` is how far paint, rims and calipers go from what they show now towards the look:
 * 1 puts them there at once, less is one step of a blend (CarModel.tsx). Lamps always switch at once.
 */
export const applyLook = (material: MeshStandardMaterial, look: CarLook, share = 1) => {
  switch (partOf(material)) {
    case "paint": {
      tint(material.color, look.paint, share);
      const paint = material as MeshPhysicalMaterial;
      const finish = FINISHES[look.finish];
      for (const key of FINISH_NUMBERS) paint[key] = share >= 1 ? finish[key] : MathUtils.lerp(paint[key], finish[key], share);
      break;
    }
    case "rim":
      tint(material.color, look.rims, share);
      break;
    case "caliper":
      tint(material.color, look.calipers, share);
      break;
    case "headlight":
      material.emissive.set("#dfe9ff");
      material.emissiveIntensity = look.lights ? 4 : 0;
      material.allowOverride = !look.lights;
      break;
    case "lamps":
      material.emissiveIntensity = look.lights ? LAMPS_GLOW : 0;
      material.allowOverride = !look.lights;
      break;
    case "taillight":
      material.emissive.set("#ff160e");
      material.emissiveIntensity = look.lights ? 2.6 : 0;
      material.allowOverride = !look.lights;
      break;
  }
};
