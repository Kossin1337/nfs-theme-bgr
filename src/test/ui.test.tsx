import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import ContactForm from "../components/contact/components/ContactForm";
import Fleet from "../components/fleet/Fleet";
import Main from "../components/main/Main";
import Navigation from "../components/navigation/Navigation";
import { FLEET } from "../data/fleet";

const showForm = (url = "/contact") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ContactForm />
    </MemoryRouter>
  );

const fillIn = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Your Name"), "Jane Doe");
  await user.type(screen.getByLabelText("Email"), "jane@example.com");
  await user.type(screen.getByLabelText("Message"), "Hello");
  await user.click(screen.getByRole("button", { name: "Send a message" }));
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("contact form", () => {
  it("posts what was typed and confirms", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_CONTACT_ENDPOINT", "https://example.com/form");
    showForm();
    await fillIn();
    expect(await screen.findByRole("status")).toHaveTextContent("Congratulations");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: "Jane Doe", email: "jane@example.com", message: "Hello" });
  });

  it("keeps the form and explains when sending fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    vi.stubEnv("VITE_CONTACT_ENDPOINT", "https://example.com/form");
    showForm();
    await fillIn();
    expect(await screen.findByRole("alert")).toHaveTextContent("didn't go through");
    expect(screen.getByLabelText("Your Name")).toHaveValue("Jane Doe");
  });

  it("never pretends to send without an endpoint", async () => {
    vi.stubEnv("VITE_CONTACT_ENDPOINT", "");
    showForm();
    await fillIn();
    expect(await screen.findByRole("alert")).toHaveTextContent("nothing was sent");
  });

  it("asks for dates only when a car was picked", async () => {
    showForm("/contact?car=bmw-m5");
    expect(screen.getByText("BMW M5")).toBeInTheDocument();
    expect(screen.getByLabelText("Pick-up")).toBeRequired();
    await userEvent.click(screen.getByRole("button", { name: "Remove selected car" }));
    expect(screen.queryByLabelText("Pick-up")).not.toBeInTheDocument();
  });
});

describe("carousel", () => {
  const current = () => screen.getAllByRole("button", { name: /^Slide/ }).findIndex((b) => b.getAttribute("aria-current") === "true");

  it("keeps dots, arrows and autoplay in sync", () => {
    vi.useFakeTimers();
    render(<Main />);
    expect(current()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(current()).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2" }));
    expect(current()).toBe(1);
    expect(screen.getByText("BOYS NEVER GROW UP")).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(5000));
    expect(current()).toBe(2);
  });

  it("waits while someone tabs through its controls", () => {
    vi.useFakeTimers();
    render(<Main />);
    const next = screen.getByRole("button", { name: "Next slide" });
    act(() => next.focus());
    act(() => void vi.advanceTimersByTime(12000));
    expect(current()).toBe(0);
    act(() => next.blur());
    act(() => void vi.advanceTimersByTime(5000));
    expect(current()).toBe(1);
  });
});

describe("navigation", () => {
  it("shows the menu on desktop and closes it after a tap on mobile", async () => {
    const { unmount } = render(<Navigation />, { wrapper: MemoryRouter });
    expect(screen.getByRole("link", { name: "Offer" })).toBeInTheDocument();
    unmount();

    vi.stubGlobal("matchMedia", (media: string) => ({ matches: true, media, addEventListener() {}, removeEventListener() {} }));
    render(<Navigation />, { wrapper: MemoryRouter });
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Home" }));
    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
  });
});

describe("fleet list", () => {
  it("filters by category and opens cars in 3D", async () => {
    const onView = vi.fn();
    render(<Fleet onView={onView} />, { wrapper: MemoryRouter });
    await userEvent.click(screen.getByRole("button", { name: "Off-road" }));
    const offRoad = FLEET.filter(({ category }) => category === "Off-road");
    expect(screen.getAllByRole("listitem")).toHaveLength(offRoad.length);
    await userEvent.click(screen.getByRole("button", { name: "View Defender 110 Expedition in 3D" }));
    expect(screen.queryByRole("button", { name: "View Land Cruiser 250 in 3D" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Photo coming soon").length).toBeGreaterThan(0);
    expect(onView).toHaveBeenCalledWith(offRoad.find(({ id }) => id === "land-rover-defender-110"));
  });

  it("starts with full rows for the screen width and shows the rest on request", async () => {
    const screenWhere = (matches: (media: string) => boolean) =>
      vi.stubGlobal("matchMedia", (media: string) => ({ matches: matches(media), media, addEventListener() {}, removeEventListener() {} }));

    // One column on phones: both max-width queries match, the min-width one doesn't.
    screenWhere((media) => media.includes("max-width"));
    const { unmount } = render(<Fleet onView={vi.fn()} />, { wrapper: MemoryRouter });
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    unmount();

    // Three columns on a laptop: none of the queries match.
    screenWhere(() => false);
    render(<Fleet onView={vi.fn()} />, { wrapper: MemoryRouter });
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
    await userEvent.click(screen.getByRole("button", { name: `Show all ${FLEET.length} cars` }));
    expect(screen.getAllByRole("listitem")).toHaveLength(FLEET.length);
    await userEvent.click(screen.getByRole("button", { name: "Classic" }));
    expect(screen.queryByRole("button", { name: /^Show all/ })).not.toBeInTheDocument();
  });
});
