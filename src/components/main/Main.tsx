import { AnimatePresence, motion, type PanInfo, useReducedMotion, type Variants } from "motion/react";
import { useCallback, useEffect, useState } from "react";

import { useMediaQuery } from "../../hooks/useMediaQuery";
import ImageScroll from "./components/ImageScroll";
import ImagesBar from "./components/ImagesBar";
import { SLIDES } from "./slides";

import "./Main.scss";

const AUTOPLAY_MS = 5000;
const SWIPE_PX = 60;

const slideVariants: Variants = {
  enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%" }),
  center: { x: 0 },
  exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%" }),
};

const Main = () => {
  const [[index, direction], setSlide] = useState([0, 1]);
  const reducedMotion = useReducedMotion();
  const portrait = useMediaQuery("(max-width: 960px), (orientation: portrait)");

  const step = useCallback(
    (by: number) => setSlide(([current]) => [(current + by + SLIDES.length) % SLIDES.length, by]),
    []
  );
  const goTo = (next: number) => setSlide(([current]) => [next, next >= current ? 1 : -1]);

  // Restarts whenever the slide changes, so a manual click always gets a full 5 seconds.
  useEffect(() => {
    if (reducedMotion) return;
    const timer = setTimeout(() => step(1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, reducedMotion, step]);

  const onDragEnd = (_: unknown, { offset }: PanInfo) => {
    if (offset.x < -SWIPE_PX) step(1);
    else if (offset.x > SWIPE_PX) step(-1);
  };

  const slide = SLIDES[index];

  return (
    <section className="main" id="home" aria-roledescription="carousel" aria-label="Highlights">
      <div className="image-wrapper">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={slide.id}
            className="slide"
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 170, damping: 26 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={onDragEnd}
          >
            <div className="title-container">
              {slide.lines.map((line) => (
                <p className="title message" key={line}>
                  {line}
                </p>
              ))}
            </div>
            <img
              srcSet={portrait ? slide.phone : slide.desktop}
              src={slide.fallback}
              sizes="100vw"
              alt={portrait ? slide.alt.phone : slide.alt.desktop}
              fetchPriority={index === 0 ? "high" : "auto"}
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>
      </div>
      <ImageScroll prevImage={() => step(-1)} nextImage={() => step(1)} />
      <ImagesBar count={SLIDES.length} active={index} onSelect={goTo} />
    </section>
  );
};

export default Main;
