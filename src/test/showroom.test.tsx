import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";

import Configurator, { sectionsOf } from "../components/showroom/components/Configurator";
import { directionBetween, stepFrom } from "../components/showroom/order";
import Showroom from "../components/showroom/Showroom";
import { nearestTurn, Orbit } from "../components/showroom/three/orbit";
import { partOfMaterial } from "../components/showroom/three/parts";
import { SHOWROOM } from "../data/fleet";
import { MODELS } from "../data/models";

const first = SHOWROOM[0];
const last = SHOWROOM[SHOWROOM.length - 1];
const look = { paint: "#ff0000", finish: "metallic", rims: "#a9adb1", calipers: "#d11220", lights: true } as const;

describe("showroom line-up", () => {
  it("steps through every car and wraps round at both ends", () => {
    expect(stepFrom(first, 1)).toBe(SHOWROOM[1]);
    expect(stepFrom(first, -1)).toBe(last);
    expect(stepFrom(last, 1)).toBe(first);
  });

  it("knows which way a change of car goes, also across the ends", () => {
    expect(directionBetween(first, SHOWROOM[2])).toBe(1);
    expect(directionBetween(SHOWROOM[2], first)).toBe(-1);
    expect(directionBetween(last, first)).toBe(1);
    expect(directionBetween(first, last)).toBe(-1);
    expect(directionBetween(first, first)).toBe(0);
  });
});

describe("clickable car parts", () => {
  it("reads the role names and the names artists gave their materials", () => {
    for (const name of ["headlight", "taillight", "lens", "indicator", "MAT_FRONTLIGHT", "TOYOTA_SUPRA_BRAKE_LIGHT", "930_lights"]) expect(partOfMaterial(name)).toBe("lights");
    for (const name of ["rim", "tire", "caliper", "Tyre_Emblem", "MAT_RIM1", "PGNI_Breaks", "Brake_Disc", "wheels", "rim-33363a"]) expect(partOfMaterial(name)).toBe("wheel");
    for (const name of ["paint", "Car_Body", "main_body"]) expect(partOfMaterial(name)).toBe("paint");
    for (const name of ["glass", "chrome", "interior", "front_glass_rim", "wheellight", "Trim"]) expect(partOfMaterial(name)).toBeNull();
  });
});

describe("orbit camera", () => {
  it("turns the short way round", () => {
    expect(nearestTurn(0, Math.PI * 2 - 0.1)).toBeCloseTo(Math.PI * 2);
    const orbit = new Orbit();
    orbit.theta = orbit.goal.theta = Math.PI * 4 + 0.2;
    orbit.flyTo({ theta: 0 });
    expect(orbit.goal.theta).toBeCloseTo(Math.PI * 4);
  });

  it("stays within its limits and above the floor", () => {
    const orbit = new Orbit();
    orbit.limits = { phi: [0.12, 1.5], dist: [4, 12], theta: null };
    orbit.rotate(0, 5);
    orbit.dolly(0.01);
    expect(orbit.goal.phi).toBe(1.5);
    expect(orbit.goal.dist).toBe(4);

    // A low target, as at a wheel: the lens still clears the ground.
    orbit.goal.target.set(0, 0.05, 0);
    orbit.snap();
    const camera = new PerspectiveCamera();
    orbit.place(camera);
    expect(camera.position.y).toBeGreaterThan(0.1);
  });

  it("eases to its goal and can be caught on the way", () => {
    const orbit = new Orbit();
    orbit.flyTo({ theta: 1, dist: 6, target: new Vector3(1, 0, 0) });
    orbit.update(0.1);
    expect(orbit.theta).toBeGreaterThan(0);
    expect(orbit.theta).toBeLessThan(1);
    orbit.grab();
    expect(orbit.goal.theta).toBe(orbit.theta);
    for (let i = 0; i < 200; i++) orbit.update(0.05);
    expect(orbit.dist).toBeCloseTo(orbit.goal.dist);
  });
});

describe("showroom", () => {
  const show = (onSelect = vi.fn()) => {
    render(<Showroom car={first} onSelect={onSelect} />, { wrapper: MemoryRouter });
    return onSelect;
  };

  it("names the car and gives screen readers the finished figures", () => {
    show();
    const viewer = screen.getByRole("region", { name: "3D showroom" });
    expect(within(viewer).getByRole("heading", { level: 3 })).toHaveTextContent(first.name);
    expect(within(viewer).getByText(`${first.power} hp`)).toBeInTheDocument();
    expect(within(viewer).getByText(`${first.sprint.toFixed(1)} s`)).toBeInTheDocument();
    expect(within(viewer).getByRole("link", { name: "Request this car" })).toHaveAttribute("href", `/contact?car=${first.id}`);
  });

  it("changes car with the arrow keys and the step buttons", () => {
    const onSelect = show();
    const viewer = screen.getByRole("region", { name: "3D showroom" });
    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    expect(onSelect).toHaveBeenLastCalledWith(SHOWROOM[1]);
    fireEvent.keyDown(viewer, { key: "ArrowLeft" });
    expect(onSelect).toHaveBeenLastCalledWith(last);
    fireEvent.click(screen.getByRole("button", { name: "Next car" }));
    expect(onSelect).toHaveBeenLastCalledWith(SHOWROOM[1]);
    fireEvent.click(screen.getByRole("button", { name: "Previous car" }));
    expect(onSelect).toHaveBeenLastCalledWith(last);
  });

  it("lists the brand's cars and marks the chosen one", () => {
    const onSelect = show();
    const strip = screen.getByRole("list", { name: /cars$/ });
    const siblings = SHOWROOM.filter(({ brand }) => brand === first.brand);
    expect(within(strip).getAllByRole("button")).toHaveLength(siblings.length);
    expect(within(strip).getByRole("button", { name: first.name })).toHaveAttribute("aria-pressed", "true");
    if (siblings[1]) {
      fireEvent.click(within(strip).getByRole("button", { name: siblings[1].name }));
      expect(onSelect).toHaveBeenLastCalledWith(siblings[1]);
    }
  });
});

describe("configurator", () => {
  it("offers only what the model can show, one option at a time on small screens", () => {
    const limited = SHOWROOM.find(({ id }) => MODELS[id]?.fixed?.includes("rims") && !MODELS[id]?.fixed?.includes("paint"));
    if (!limited) return;
    const onChange = vi.fn();
    const onSection = vi.fn();
    render(<Configurator car={limited} look={look} onChange={onChange} layout="tabs" section="paint" onSection={onSection} />);
    expect(sectionsOf(limited)).not.toContain("rims");
    expect(screen.queryByRole("button", { name: "Rims" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Paint" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Paint: Racing red" }));
    expect(onChange).toHaveBeenCalledWith({ paint: "#c40a12" });
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(onSection).toHaveBeenCalledWith("finish");
  });
});
