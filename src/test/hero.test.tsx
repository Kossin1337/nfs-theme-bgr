import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import Main from "../components/main/Main";
import { SLIDES } from "../components/main/slides";

const show = () =>
  render(
    <MemoryRouter>
      <Main />
    </MemoryRouter>
  );
const current = () => screen.getAllByRole("button", { name: /^Slide \d/ }).findIndex((bar) => bar.getAttribute("aria-current") === "true");

describe("first screen", () => {
  it("has a photo in both shapes and its lamps for every quote", () => {
    for (const slide of SLIDES) {
      for (const kind of ["desktop", "phone"] as const) {
        expect(slide[kind].avif).not.toContain("undefined");
        expect(slide[kind].webp).not.toContain("undefined");
        expect(slide[kind].fallback).toBeTruthy();
        expect(slide[kind].lamps.length).toBeGreaterThan(0);
      }
    }
  });

  it("goes round in both directions and to any slide", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(current()).toBe(SLIDES.length - 1);
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(current()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: /^Slide 3/ }));
    expect(current()).toBe(2);
  });

  it("moves on when the bar is full, and stays when paused", () => {
    const { container } = show();
    const running = () => container.querySelector(".hero-bars .running");
    // jsdom knows no animations, so React listens for the event's old name there.
    fireEvent(running()!, new Event("webkitAnimationEnd", { bubbles: true }));
    expect(current()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Pause slides" }));
    expect(running()).toBeNull();
    expect(screen.getByRole("button", { name: "Play slides" })).toBeInTheDocument();
  });

  it("waits while someone tabs through its controls", () => {
    const { container } = show();
    const clock = () => container.querySelector<HTMLElement>(".hero-bars .running")!.style.animationPlayState;
    const next = screen.getByRole("button", { name: "Next slide" });
    expect(clock()).toBe("");
    act(() => next.focus());
    expect(clock()).toBe("paused");
    act(() => next.blur());
    expect(clock()).toBe("");
  });

  it("leads to the showroom and the fleet", () => {
    show();
    expect(screen.getByRole("link", { name: "Choose your ride" })).toHaveAttribute("href", "/#showroom");
    expect(screen.getByRole("link", { name: "See the fleet" })).toHaveAttribute("href", "/#fleet");
  });
});
