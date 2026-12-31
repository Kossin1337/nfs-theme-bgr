import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import Navigation from "../components/navigation/Navigation";

const setWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")!;

afterEach(() => {
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", setWidth);
  vi.unstubAllGlobals();
});

describe("bar under the menu", () => {
  it("follows the pointer and folds away after it", () => {
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 64 });
    render(<Navigation />, { wrapper: MemoryRouter });
    const menu = screen.getByRole("list");
    expect(menu.style.getPropertyValue("--on")).toBe("0");
    const offer = screen.getByRole("link", { name: "Offer" }).closest("li")!;
    const over = (pointerType: string) => {
      const event = new MouseEvent("pointerover", { bubbles: true });
      fireEvent(offer, Object.assign(event, { pointerType }));
    };
    over("touch");
    expect(menu.style.getPropertyValue("--on")).toBe("0");
    fireEvent(offer, new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body }));
    over("mouse");
    expect(menu.style.getPropertyValue("--on")).toBe("1");
    expect(menu.style.getPropertyValue("--w")).toBe("64");
    fireEvent(offer, new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body }));
    expect(menu.style.getPropertyValue("--on")).toBe("0");
  });

  it("keeps the closed phone menu out of reach", () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: true, media, addEventListener() {}, removeEventListener() {} }));
    const { container } = render(<Navigation />, { wrapper: MemoryRouter });
    const menu = container.querySelector("#site-menu")!;
    expect(menu).toHaveAttribute("inert");
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(menu).not.toHaveAttribute("inert");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(menu).toHaveAttribute("inert");
  });
});
