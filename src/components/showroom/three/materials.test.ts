import { describe, expect, it } from "vitest";
import { Color, MeshPhysicalMaterial, MeshStandardMaterial, Texture } from "three";
import { type CarLook, FINISHES } from "./look";
import { applyLook, dress } from "./materials";

const look: CarLook = { paint: "#c40a12", finish: "metallic", rims: "#33363a", calipers: "#f0c000", lights: true };
const part = (name: string, color = "#808080") => dress(new MeshStandardMaterial({ name, color }));

describe("car materials", () => {
  it("gives paint a lacquer in every finish, so changing finish never rebuilds the shader", () => {
    const paint = part("paint");
    expect(paint).toBeInstanceOf(MeshPhysicalMaterial);
    for (const finish of Object.keys(FINISHES) as CarLook["finish"][]) {
      applyLook(paint, { ...look, finish });
      expect((paint as MeshPhysicalMaterial).clearcoat).toBeGreaterThan(0);
    }
    expect(paint.color.getHexString()).toBe("c40a12");
  });

  it("recolours rims and calipers and leaves other parts alone", () => {
    const [rim, caliper, chrome] = [part("rim"), part("caliper"), part("chrome")];
    const chromeBefore = chrome.color.getHex();
    for (const material of [rim, caliper, chrome]) applyLook(material, look);
    expect(rim.color.getHexString()).toBe("33363a");
    expect(caliper.color.getHexString()).toBe("f0c000");
    expect(chrome.color.getHex()).toBe(chromeBefore);
  });

  it("blends towards a new look in steps, and lands on it exactly", () => {
    const [paint, rim] = [part("paint"), part("rim")];
    for (const material of [paint, rim]) applyLook(material, { ...look, paint: "#000000", rims: "#000000", finish: "gloss" });
    for (const material of [paint, rim]) applyLook(material, look, 0.5);
    // Half way from black: darker than the colour asked for, no longer black.
    expect(paint.color.r).toBeGreaterThan(0);
    expect(paint.color.r).toBeLessThan(new Color(look.paint).r);
    expect(rim.color.getHexString()).not.toBe("33363a");
    expect(paint.metalness).toBeCloseTo((FINISHES.gloss.metalness + FINISHES.metallic.metalness) / 2);
    // A step of nothing leaves the colours alone.
    const before = paint.color.getHex();
    applyLook(paint, look, 0);
    expect(paint.color.getHex()).toBe(before);
    for (const material of [paint, rim]) applyLook(material, look, 1);
    expect(paint.color.getHexString()).toBe("c40a12");
    expect(rim.color.getHexString()).toBe("33363a");
    expect(paint.metalness).toBe(FINISHES.metallic.metalness);
  });

  it("switches lamps at once even in the middle of a blend", () => {
    const lamp = part("headlight");
    applyLook(lamp, look, 0);
    expect(lamp.emissiveIntensity).toBeGreaterThan(1);
    applyLook(lamp, { ...look, lights: false }, 0.2);
    expect(lamp.emissiveIntensity).toBe(0);
  });

  it("switches the lamps with the lights", () => {
    const lamps = [part("headlight"), part("taillight")];
    for (const lamp of lamps) applyLook(lamp, look);
    expect(lamps.every((lamp) => lamp.emissiveIntensity > 1)).toBe(true);
    for (const lamp of lamps) applyLook(lamp, { ...look, lights: false });
    expect(lamps.every((lamp) => lamp.emissiveIntensity === 0)).toBe(true);
  });

  it("lights a painted lamp unit with its own picture", () => {
    const picture = new Texture();
    const unit = dress(new MeshStandardMaterial({ name: "lamps-2", map: picture }));
    expect(unit.emissiveMap).toBe(picture);
    applyLook(unit, look);
    expect(unit.emissiveIntensity).toBeGreaterThan(0);
    expect(unit.allowOverride).toBe(false);
    applyLook(unit, { ...look, lights: false });
    expect(unit.emissiveIntensity).toBe(0);
  });

  it("lights a lamp unit with the glow the artist painted only when its name asks for it", () => {
    const [picture, glow] = [new Texture(), new Texture()];
    const unit = (name: string) => dress(new MeshStandardMaterial({ name, map: picture, emissiveMap: glow }));
    expect(unit("lamps-glow").emissiveMap).toBe(glow);
    expect(unit("lamps-glow-2").emissiveMap).toBe(glow);
    expect(unit("lamps").emissiveMap).toBe(picture);
    const lit = unit("lamps-glow");
    applyLook(lit, look);
    expect(lit.emissiveIntensity).toBeGreaterThan(0);
    applyLook(lit, { ...look, lights: false });
    expect(lit.emissiveIntensity).toBe(0);
    // A plain one shines in its own colour.
    const plain = dress(new MeshStandardMaterial({ name: "lamps", color: "#ff5a48" }));
    expect(plain.emissive.getHexString()).toBe("ff5a48");
  });

  it("lets only lit lamps glow", () => {
    // A material that refuses the override stays itself in the picture of what glows.
    const lamps = [part("headlight"), part("taillight")];
    const paint = part("paint");
    const chrome = part("chrome");
    for (const material of [...lamps, paint, chrome]) applyLook(material, look);
    expect(lamps.every((lamp) => !lamp.allowOverride)).toBe(true);
    expect(paint.allowOverride && chrome.allowOverride).toBe(true);
    for (const lamp of lamps) applyLook(lamp, { ...look, lights: false });
    expect(lamps.every((lamp) => lamp.allowOverride)).toBe(true);
  });

  it("finishes rubber and glass the same on every car", () => {
    expect(part("tire").roughness).toBeGreaterThan(0.8);
    const glass = dress(new MeshStandardMaterial({ name: "glass", transparent: true, opacity: 0.9 }));
    expect(glass.transparent).toBe(true);
    // Tinted, yet the cabin has to show through.
    expect(glass.opacity).toBeGreaterThan(0.4);
    expect(glass.opacity).toBeLessThan(0.75);
  });

  it("keeps the colour of a part that has its own, and materials it does not know", () => {
    const tan = new Color("#8a7356").getHex();
    expect(part("leather-8a7356", "#8a7356").color.getHex()).toBe(tan);
    const unknown = part("Carbon_Fibre", "#123456");
    expect(unknown.color.getHexString()).toBe("123456");
    expect(unknown.roughness).toBe(1);
  });
});
