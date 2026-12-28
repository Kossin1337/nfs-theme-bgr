/** Scrolls to a section; jumps straight there for visitors who asked for less motion. */
export const scrollToSection = (id: string) => {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
};
