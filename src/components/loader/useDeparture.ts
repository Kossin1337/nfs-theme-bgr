import { useEffect, useState } from "react";

/** How long the car takes to leave ($launch in Loader.scss, and a frame to spare). */
export const LEAVE_MS = 660;

type Phase = "loading" | "leaving" | "gone";

/** Keeps a loader on screen for its exit after loading has finished. */
export const useDeparture = (loading: boolean): Phase => {
  const [phase, setPhase] = useState<Phase>(loading ? "loading" : "gone");
  if (loading && phase !== "loading") setPhase("loading");
  if (!loading && phase === "loading") setPhase("leaving");

  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = setTimeout(() => setPhase("gone"), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  return phase;
};
