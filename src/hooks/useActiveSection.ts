import { useEffect, useState } from "react";

/** Which of these sections is in the middle of the screen; the last one that was, between two of them. */
export const useActiveSection = (ids: string[], page: string) => {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join();

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => isIntersecting && setActive(target.id)), {
      rootMargin: "-45% 0px -54% 0px",
    });
    for (const id of key.split(",")) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => {
      observer.disconnect();
      setActive(null);
    };
  }, [key, page]);

  return active;
};
