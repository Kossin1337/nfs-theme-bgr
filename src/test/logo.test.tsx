import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { emblemHtml, WORD, WORDMARK_HTML } from "../components/logo/shapes";
import Navigation from "../components/navigation/Navigation";
import { Title } from "../components/reveal/Reveal";
import { dismissSplash } from "../utils/splash";

/** Lets a test decide what is on screen. */
const watchScreen = () => {
  const watched: { target: Element; tell: (entries: { isIntersecting: boolean; target: Element }[]) => void }[] = [];
  class Observer {
    tell: (typeof watched)[number]["tell"];
    constructor(tell: Observer["tell"]) {
      this.tell = tell;
    }
    observe(target: Element) {
      watched.push({ target, tell: this.tell });
    }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  return (element: Element) => act(() => watched.filter(({ target }) => target === element).forEach(({ tell }) => tell([{ isIntersecting: true, target: element }])));
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("logo", () => {
  it("is a drawing with a name of its own", () => {
    render(<Navigation />, { wrapper: MemoryRouter });
    const logo = screen.getByRole("link", { name: "OG Garage, home" });
    expect(logo.querySelectorAll(".wordmark path")).toHaveLength(WORD.length);
    expect(logo.textContent).toBe("");
  });

  it("is the same in the page's own HTML", () => {
    expect(WORDMARK_HTML.match(/<path/g)).toHaveLength("OGGARAGE".length);
    expect(emblemHtml("a")).toContain('fill="url(#a)"');
    expect(emblemHtml("a") + WORDMARK_HTML).not.toMatch(/NaN|undefined/);
  });

  it("flies from the loading screen into the menu bar", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<div id="splash">${emblemHtml("a")}</div><nav class="navigation">${emblemHtml("b")}</nav>`;
    Object.defineProperty(document, "fonts", { value: { ready: Promise.resolve() }, configurable: true });
    const [from, to] = document.querySelectorAll<SVGElement>(".emblem");
    from.getBoundingClientRect = () => new DOMRect(100, 200, 100, 100);
    to.getBoundingClientRect = () => new DOMRect(10, 20, 50, 50);
    from.animate = vi.fn();
    dismissSplash();
    await vi.advanceTimersByTimeAsync(4000);
    expect(from.animate).toHaveBeenCalledWith([{ transform: "none" }, { transform: "translate(-115px, -205px) scale(0.5)" }], expect.anything());
    expect(document.getElementById("splash")).toBeNull();
  });
});

describe("page while scrolling", () => {
  it("marks the menu entry of the section on screen", () => {
    const show = watchScreen();
    render(
      <MemoryRouter>
        <Navigation />
        <section id="fleet" />
        <section id="offer" />
      </MemoryRouter>
    );
    show(document.getElementById("fleet")!);
    expect(screen.getByRole("link", { name: "Fleet" })).toHaveAttribute("aria-current", "location");
    show(document.getElementById("offer")!);
    expect(screen.getByRole("link", { name: "Fleet" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Offer" })).toHaveAttribute("aria-current", "location");
  });

  it("uncovers a heading once it is seen", () => {
    const show = watchScreen();
    render(<Title className="x">The Fleet</Title>);
    const heading = screen.getByRole("heading", { name: "The Fleet" });
    expect(heading).not.toHaveClass("seen");
    show(heading);
    expect(heading).toHaveClass("seen");
  });
});
