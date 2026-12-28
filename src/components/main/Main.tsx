import { AnimatePresence, motion, type PanInfo, useReducedMotion, type Variants } from "motion/react";
import { type FocusEvent, useCallback, useEffect, useRef, useState } from "react";

import { useMediaQuery } from "../../hooks/useMediaQuery";
import ImageScroll from "./components/ImageScroll";
import ImagesBar from "./components/ImagesBar";
import { type Slide, SLIDES } from "./slides";

import "./Main.scss";

const AUTOPLAY_MS = 5000;
const SWIPE_PX = 60;

const slideVariants: Variants = {
  enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%" }),
  center: { x: 0 },
  exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%" }),
};

interface PictureProps {
  slide: Slide;
  portrait: boolean;
  /** The first slide is the largest thing on screen when the site opens. */
  urgent?: boolean;
  /** Fetch only, so the next slide doesn't arrive blank. */
  warmUp?: boolean;
  onLoad?: () => void;
}

const Picture = ({ slide, portrait, urgent, warmUp, onLoad }: PictureProps) => {
  const kind = portrait ? "phone" : "desktop";
  return (
    <picture hidden={warmUp}>
      <source type="image/avif" srcSet={slide[kind].avif} sizes="100vw" />
      <img
        srcSet={slide[kind].webp}
        src={slide.fallback}
        sizes="100vw"
        alt={warmUp ? "" : slide.alt[kind]}
        fetchPriority={urgent ? "high" : "auto"}
        draggable={false}
        onLoad={onLoad}
      />
    </picture>
  );
};

const Main = () => {
  const [[index, direction], setSlide] = useState([0, 1]);
  const [loaded, setLoaded] = useState(-1);
  const [warm, setWarm] = useState(-1);
  const [offscreen, setOffscreen] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const section = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  // Tall screens get the upright photos, wide ones (landscape phones too) the wide photos.
  const portrait = useMediaQuery("(orientation: portrait)");

  const step = useCallback(
    (by: number) => setSlide(([current]) => [(current + by + SLIDES.length) % SLIDES.length, by]),
    []
  );
  const goTo = (next: number) => setSlide(([current]) => [next, next >= current ? 1 : -1]);

  // Nobody sees the slides once the page is scrolled past them; stop moving and fetching then.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    if (section.current) observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  // Restarts whenever the slide changes, so a manual click always gets a full 5 seconds.
  // Waits while someone is tabbing through the controls, so the slide doesn't change under them.
  useEffect(() => {
    if (reducedMotion || offscreen || keyboardInside) return;
    const timer = setTimeout(() => step(1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, reducedMotion, offscreen, keyboardInside, step]);

  // Fetches the next photo halfway through a slide: late enough to stay out of the
  // way of the first load, early enough to be there when the slide changes.
  useEffect(() => {
    if (loaded !== index || offscreen) return;
    const timer = setTimeout(() => setWarm(index), AUTOPLAY_MS / 2);
    return () => clearTimeout(timer);
  }, [loaded, index, offscreen]);

  const onDragEnd = (_: unknown, { offset }: PanInfo) => {
    if (offset.x < -SWIPE_PX) step(1);
    else if (offset.x > SWIPE_PX) step(-1);
  };

  const onFocus = ({ target }: FocusEvent) => setKeyboardInside(target.matches(":focus-visible"));

  const slide = SLIDES[index];
  const next = SLIDES[(index + 1) % SLIDES.length];

  return (
    <section
      ref={section}
      className={`main${offscreen ? " offscreen" : ""}`}
      id="home"
      aria-roledescription="carousel"
      aria-label="Highlights"
      onFocus={onFocus}
      onBlur={() => setKeyboardInside(false)}
    >
      <div className="image-wrapper">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={slide.id}
            className="slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${SLIDES.length}`}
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
            <Picture slide={slide} portrait={portrait} urgent={index === 0} onLoad={() => setLoaded(index)} />
          </motion.div>
        </AnimatePresence>
        {warm === index && <Picture slide={next} portrait={portrait} warmUp />}
      </div>
      <ImageScroll prevImage={() => step(-1)} nextImage={() => step(1)} />
      <ImagesBar count={SLIDES.length} active={index} onSelect={goTo} />
    </section>
  );
};

export default Main;
