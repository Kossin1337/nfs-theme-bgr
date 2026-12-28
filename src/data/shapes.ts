import type { CarShape } from "../components/showroom/three/bodyGeometry";

export type BodyStyle =
  | "mid-engine"
  | "rear-engine"
  | "gt"
  | "sedan"
  | "fastback"
  | "wagon"
  | "suv"
  | "suv-coupe"
  | "off-roader";

/** Millimetres, as printed in the brochure. */
export type Dimensions = [length: number, width: number, height: number, wheelbase: number];

type Archetype = Omit<CarShape, "length" | "width" | "height" | "wheelbase" | "frontOverhang"> & {
  /** Share of the total overhang that sits ahead of the front axle. */
  overhangSplit: number;
};

const ARCHETYPES: Record<BodyStyle, Archetype> = {
  "mid-engine": {
    overhangSplit: 0.54, clearance: 0.1, wheelRadius: 0.35, noseHeight: 0.58, cowlHeight: 0.8, tailHeight: 0.9,
    cabin: { cowl: 0.27, roofFront: 0.44, roofRear: 0.56, tail: 0.88 }, roofDrop: 0.05, tumblehome: 0.66,
    boxiness: 0.1, noseBow: 0.42, tailBow: 0.16, noseRake: 0.32, tailRake: 0.05, flare: 0.06, screenArc: 0.09, backArc: 0.1, haunch: 0.05,
  },
  "rear-engine": {
    overhangSplit: 0.48, clearance: 0.11, wheelRadius: 0.35, noseHeight: 0.66, cowlHeight: 0.88, tailHeight: 0.8,
    cabin: { cowl: 0.28, roofFront: 0.45, roofRear: 0.62, tail: 0.95 }, roofDrop: 0.07, tumblehome: 0.7,
    boxiness: 0.05, noseBow: 0.36, tailBow: 0.3, noseRake: 0.24, tailRake: 0.14, flare: 0.065, screenArc: 0.1, backArc: 0.2, haunch: 0.085,
  },
  gt: {
    overhangSplit: 0.46, clearance: 0.11, wheelRadius: 0.36, noseHeight: 0.7, cowlHeight: 0.93, tailHeight: 0.9,
    cabin: { cowl: 0.35, roofFront: 0.5, roofRear: 0.65, tail: 0.925 }, roofDrop: 0.06, tumblehome: 0.68,
    boxiness: 0.18, noseBow: 0.34, tailBow: 0.22, noseRake: 0.16, tailRake: 0.1, flare: 0.055, screenArc: 0.09, backArc: 0.13, haunch: 0.06,
  },
  sedan: {
    overhangSplit: 0.43, clearance: 0.13, wheelRadius: 0.36, noseHeight: 0.8, cowlHeight: 1.0, tailHeight: 1.04,
    cabin: { cowl: 0.29, roofFront: 0.44, roofRear: 0.66, tail: 0.87 }, roofDrop: 0.05, tumblehome: 0.72,
    boxiness: 0.35, noseBow: 0.26, tailBow: 0.16, noseRake: 0.1, tailRake: 0.06, flare: 0.03, screenArc: 0.07, backArc: 0.09, haunch: 0.025,
  },
  fastback: {
    overhangSplit: 0.45, clearance: 0.12, wheelRadius: 0.365, noseHeight: 0.72, cowlHeight: 0.94, tailHeight: 0.96,
    cabin: { cowl: 0.29, roofFront: 0.44, roofRear: 0.62, tail: 0.94 }, roofDrop: 0.05, tumblehome: 0.7,
    boxiness: 0.2, noseBow: 0.32, tailBow: 0.22, noseRake: 0.18, tailRake: 0.1, flare: 0.045, screenArc: 0.09, backArc: 0.15, haunch: 0.05,
  },
  wagon: {
    overhangSplit: 0.45, clearance: 0.13, wheelRadius: 0.37, noseHeight: 0.8, cowlHeight: 1.0, tailHeight: 1.02,
    cabin: { cowl: 0.29, roofFront: 0.43, roofRear: 0.88, tail: 0.985 }, roofDrop: 0.08, tumblehome: 0.74,
    boxiness: 0.38, noseBow: 0.26, tailBow: 0.14, noseRake: 0.1, tailRake: 0.04, flare: 0.05, screenArc: 0.07, backArc: 0.05, haunch: 0.03,
  },
  suv: {
    overhangSplit: 0.45, clearance: 0.2, wheelRadius: 0.4, noseHeight: 1.0, cowlHeight: 1.16, tailHeight: 1.16,
    cabin: { cowl: 0.255, roofFront: 0.39, roofRear: 0.915, tail: 0.99 }, roofDrop: 0.06, tumblehome: 0.77,
    boxiness: 0.55, noseBow: 0.2, tailBow: 0.12, noseRake: 0.07, tailRake: 0.03, flare: 0.035, screenArc: 0.05, backArc: 0.04, haunch: 0.02,
  },
  "suv-coupe": {
    overhangSplit: 0.45, clearance: 0.18, wheelRadius: 0.4, noseHeight: 0.92, cowlHeight: 1.1, tailHeight: 1.12,
    cabin: { cowl: 0.27, roofFront: 0.41, roofRear: 0.72, tail: 0.97 }, roofDrop: 0.08, tumblehome: 0.72,
    boxiness: 0.35, noseBow: 0.24, tailBow: 0.16, noseRake: 0.12, tailRake: 0.06, flare: 0.05, screenArc: 0.07, backArc: 0.1, haunch: 0.03,
  },
  "off-roader": {
    overhangSplit: 0.45, clearance: 0.24, wheelRadius: 0.4, noseHeight: 1.12, cowlHeight: 1.2, tailHeight: 1.2,
    cabin: { cowl: 0.27, roofFront: 0.335, roofRear: 0.985, tail: 0.996 }, roofDrop: 0.02, tumblehome: 0.84,
    boxiness: 0.95, noseBow: 0.05, tailBow: 0.04, noseRake: 0.02, tailRake: 0.01, flare: 0.05, screenArc: 0.01, backArc: 0.0, haunch: 0.0,
  },
};

export type ShapeTweaks = Partial<Omit<CarShape, "length" | "width" | "height" | "wheelbase" | "frontOverhang">>;

export const buildShape = (style: BodyStyle, dimensions: Dimensions, tweaks: ShapeTweaks = {}): CarShape => {
  const [length, width, height, wheelbase] = dimensions.map((mm) => mm / 1000);
  const { overhangSplit, ...archetype } = ARCHETYPES[style];
  return {
    ...archetype,
    ...tweaks,
    length,
    width,
    height,
    wheelbase,
    frontOverhang: (length - wheelbase) * overhangSplit,
  };
};
