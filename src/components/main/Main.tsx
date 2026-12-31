import { AnimatePresence, motion, type PanInfo, useReducedMotion } from "motion/react";
import { type CSSProperties, type FocusEvent, Fragment, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useMediaQuery } from "../../hooks/useMediaQuery";
import HeroControls from "./HeroControls";
import { type Kind, SIZES, type Slide, SLIDES } from "./slides";

import "./Main.scss";

const SWIPE_PX = 50;
/** The next photo is fetched once the first load is out of the way, well before its turn. */
const WARM_UP_MS = 2500;

interface PhotoProps {
  slide: Slide;
  kind: Kind;
  /** The first photo is the largest thing on screen when the site opens. */
  urgent?: boolean;
  /** Fetch only, so the next slide doesn't arrive blank. */
  warmUp?: boolean;
  onLoad?: () => void;
}

const Photo = ({ slide, kind, urgent, warmUp, onLoad }: PhotoProps) => {
  const { avif, webp, fallback } = slide[kind];
  return (
    <picture hidden={warmUp}>
      <source type="image/avif" srcSet={avif} sizes={SIZES[kind]} />
      <img
        srcSet={webp}
        src={fallback}
        sizes={SIZES[kind]}
        alt={warmUp ? "" : slide.alt}
        fetchPriority={urgent ? "high" : "auto"}
        draggable={false}
        onLoad={onLoad}
      />
    </picture>
  );
};

/**
 * The first screen: a dark garage in which one car after the other is lit. Each comes on the way a car
 * does when someone turns the key: the lamps flicker, then the light is there (Main.scss, "ignition").
 */
const Main = () => {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(-1);
  const [warm, setWarm] = useState(-1);
  const [playing, setPlaying] = useState(true);
  const [offscreen, setOffscreen] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const section = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  // Tall screens get the photo above the words, wide ones (landscape phones too) beside them.
  const kind: Kind = useMediaQuery("(orientation: portrait)") ? "phone" : "desktop";

  const step = (by: number) => setIndex((current) => (current + by + SLIDES.length) % SLIDES.length);

  // Nobody sees the slides once the page is scrolled past them; stop moving and fetching then.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    if (section.current) observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (loaded !== index || offscreen) return;
    const timer = setTimeout(() => setWarm(index), WARM_UP_MS);
    return () => clearTimeout(timer);
  }, [loaded, index, offscreen]);

  const onPanEnd = (_: unknown, { offset }: PanInfo) => {
    if (Math.abs(offset.x) > SWIPE_PX && Math.abs(offset.x) > Math.abs(offset.y)) step(offset.x < 0 ? 1 : -1);
  };

  const slide = SLIDES[index];
  const view = slide[kind];
  const leave = { opacity: 0, transition: { duration: 0.35 } };

  return (
    <motion.section
      ref={section}
      className="main"
      id="home"
      aria-label="Welcome"
      onPanEnd={onPanEnd}
      // Waits while someone is tabbing through the controls, so the slide doesn't change under them.
      onFocus={({ target }: FocusEvent) => setKeyboardInside(target.matches(":focus-visible"))}
      onBlur={() => setKeyboardInside(false)}
    >
      <div className="hero-carousel" role="group" aria-roledescription="carousel" aria-label="Highlights">
        <div className="hero-stage">
          <AnimatePresence>
            <motion.div key={slide.id} className="photo" style={{ "--ratio": view.ratio, "--glow-rest": slide.glow } as CSSProperties} exit={leave}>
              <Photo slide={slide} kind={kind} urgent={index === 0} onLoad={() => setLoaded(index)} />
              {view.lamps.map((lamp) => (
                <i className="lamp" style={lamp} key={String(Object.values(lamp))} />
              ))}
            </motion.div>
          </AnimatePresence>
          {warm === index && <Photo slide={SLIDES[(index + 1) % SLIDES.length]} kind={kind} warmUp />}
        </div>

        <div className="hero-quotes">
          <AnimatePresence>
            <motion.p key={slide.id} className="quote" exit={leave}>
              <span className="setup">{slide.setup} </span>
              {slide.punch.map((line) => (
                <span className="punch" key={line}>
                  {line.split("'").map((part, i) => (
                    <Fragment key={part}>
                      {i > 0 && <span className="apostrophe">&apos;</span>}
                      {part}
                    </Fragment>
                  ))}{" "}
                </span>
              ))}
            </motion.p>
          </AnimatePresence>
        </div>

        <HeroControls
          labels={SLIDES.map(({ punch }) => punch.join(" "))}
          active={index}
          playing={playing}
          onPlaying={reducedMotion ? undefined : setPlaying}
          held={offscreen || keyboardInside}
          onSelect={setIndex}
          onStep={step}
        />
      </div>

      <div className="hero-copy">
        <p>Rent supercars, sports cars and off-roaders. See them in 3D, pick your colours and send a request.</p>
        <div className="hero-actions">
          <Link className="primary" to="/#showroom">
            Choose your ride
          </Link>
          <Link className="secondary" to="/#fleet">
            See the fleet
          </Link>
        </div>
      </div>
    </motion.section>
  );
};

export default Main;
