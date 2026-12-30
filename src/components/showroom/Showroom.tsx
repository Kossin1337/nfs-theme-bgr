import { AnimatePresence, MotionConfig, useInView, useReducedMotion } from "motion/react";
import { Component, type KeyboardEvent, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type BrandId, brandName } from "../../data/brands";
import { type Car, SHOWROOM } from "../../data/fleet";
import { thumbOf } from "../../data/thumbs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useStageFrame } from "../../hooks/useStageFrame";
import { paintPage } from "../../utils/pageColor";
import Loader from "../loader/Loader";
import { useDeparture } from "../loader/useDeparture";
import CarInfo, { CarHeading } from "./components/CarInfo";
import CarStrip from "./components/CarStrip";
import Configurator, { sectionsOf, type TuningSection } from "./components/Configurator";
import Sheet from "./components/Sheet";
import StageHint, { type StageHintHandle } from "./components/StageHint";
import ViewControls from "./components/ViewControls";
import { directionBetween, stepFrom } from "./order";
import type { CarLook } from "./three/look";
import type { Arrival, CarPart, SceneHandle, ViewName } from "./three/Scene";

import "./Showroom.scss";

const BrandBar = lazy(() => import("./components/BrandBar"));

const loadScene = () => import("./three/Scene");
const WARM_UP_MS = 2500;
/** After a car has arrived, its neighbours in the line-up are fetched so the next step is instant. */
const NEIGHBOURS_AFTER_MS = 1500;
const TOAST_MS = 1300;
/** A held arrow key steps through the line-up at this pace instead of fetching every car it passes. */
const KEY_STEP_MS = 260;
/** A graphics card that keeps dropping the scene gets the still picture instead of another try. */
const MAX_RESTARTS = 3;

const hasWebGL = () => {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    // Browsers allow only a few contexts per page: hand this one straight back.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  } catch {
    return false;
  }
};

const Scene = lazy(loadScene);

/** Fetches a car's 3D model ahead of time. Fails quietly: it is only a head start. */
const preload = (car: Car | undefined) => {
  if (car) void loadScene().then(({ preloadCar }) => preloadCar(car.id), () => {});
};

const firstOf = (brand: BrandId) => SHOWROOM.find((candidate) => candidate.brand === brand);

/** Phones on slow or metered connections only download what is asked for. */
const savesData = () => {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? "");
};

interface BoundaryProps {
  /** The car being shown: choosing another one tries 3D again. */
  car: string;
  onFail: (car: string) => void;
  fallback: ReactNode;
  children: ReactNode;
}

/** Falls back to the studio picture when 3D can't run, or when one car's model can't be fetched. */
class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail(this.props.car);
  }
  componentDidUpdate(previous: BoundaryProps) {
    if (this.state.failed && previous.car !== this.props.car) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface ShowroomProps {
  car: Car;
  onSelect: (car: Car) => void;
}

const Showroom = ({ car, onSelect }: ShowroomProps) => {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle>(null);
  const hint = useRef<StageHintHandle>(null);
  // Nothing 3D loads until the first scroll towards it; it renders only while visible.
  const near = useInView(section, { margin: "-1px 0px", once: true });
  // The stage, not the section: on phones the section goes on long after the car has left the screen.
  const visible = useInView(stage, { amount: 0.05 });
  const panels = useMediaQuery("(min-width: 1201px)");
  const sideways = useMediaQuery("(max-height: 520px) and (orientation: landscape)");
  const fine = useMediaQuery("(pointer: fine)");
  const reflections = panels && fine;
  const reducedMotion = !!useReducedMotion();
  const webgl = useMemo(hasWebGL, []);

  const [spin, setSpin] = useState(true);
  const [look, setLook] = useState<CarLook>({
    paint: car.color,
    finish: "metallic",
    rims: "#a9adb1",
    calipers: "#d11220",
    lights: true,
  });
  /** The car that is on stage; the chosen one follows once its model has loaded. */
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const [view, setView] = useState<ViewName | null>("hero");
  const [immersive, setImmersive] = useState(false);
  const [tuning, setTuning] = useState<{ open: boolean; section: TuningSection; nudge: number }>({ open: false, section: "paint", nudge: 0 });
  const [hover, setHover] = useState<CarPart | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [settled, setSettled] = useState(0);
  /** A car whose model could not be fetched: it shows its picture; the others keep their 3D. */
  const [broken, setBroken] = useState<string | null>(null);
  const lastStep = useRef(0);
  /** Counts fresh starts of the 3D scene after the graphics card dropped it. */
  const [restarts, setRestarts] = useState(0);

  // Every car arrives in its own colour; rims, calipers and finish carry over.
  const [shown, setShown] = useState<{ car: Car; direction: -1 | 0 | 1 }>({ car, direction: 0 });
  if (shown.car.id !== car.id) {
    setShown({ car, direction: directionBetween(shown.car, car) });
    setLook((current) => ({ ...current, paint: car.color }));
    setBroken(null);
  }

  const cars = useMemo(() => SHOWROOM.filter(({ brand }) => brand === car.brand), [car.brand]);
  // A still picture cannot be repainted: no options without 3D.
  const live = webgl && broken !== car.id;
  const sections = useMemo(() => (live ? sectionsOf(car) : []), [car, live]);
  const staged = arrival?.car.id === car.id;
  // Both loaders stay a moment longer than the loading: their car drives off as the real one arrives.
  const firstLoad = useDeparture(!arrival);
  // Most cars are there before the old one has gone. For the others a loader takes the empty stage.
  const [empty, setEmpty] = useState(false);
  if (staged && empty) setEmpty(false);
  const nextLoad = useDeparture(!!arrival && !staged && empty);
  const hidePanels = panels && immersive;
  const sheetOpen = !panels && tuning.open && sections.length > 0;
  const frame = useStageFrame(section, stage, `${panels}${hidePanels}${sheetOpen}${sideways}${settled}${!!arrival}`);

  const selectBrand = (brand: BrandId) => {
    const first = firstOf(brand);
    if (first && brand !== car.brand) onSelect(first);
  };

  // Desktops fetch the 3D code once the page has settled, so it is ready on arrival.
  useEffect(() => {
    if (!panels || !webgl) return;
    const timer = setTimeout(() => void loadScene().catch(() => {}), WARM_UP_MS);
    return () => clearTimeout(timer);
  }, [panels, webgl]);

  useEffect(() => {
    if (!arrival || savesData()) return;
    const timer = setTimeout(() => [1, -1].forEach((step) => preload(stepFrom(arrival.car, step))), NEIGHBOURS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [arrival]);

  // The whole page wears the colour of the car.
  useEffect(() => paintPage(look.paint, reducedMotion), [look.paint, reducedMotion]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // The sheet belongs to the stage: it leaves with it.
  useEffect(() => {
    if (!visible) setTuning((current) => (current.open ? { ...current, open: false } : current));
  }, [visible]);

  /** Opens the options at one section. On small screens that is the sheet, with the car kept in view above it. */
  const openTuning = useCallback(
    (wanted: TuningSection) => {
      setImmersive(false);
      setTuning((current) => ({ open: true, section: wanted, nudge: current.nudge + 1 }));
      const area = stage.current;
      if (panels || sideways || !area) return;
      const { top, bottom } = area.getBoundingClientRect();
      // Leave the stage be if it is already clear of the menu bar and the sheet.
      if (top >= 72 && bottom <= window.innerHeight * 0.72) return;
      window.scrollBy({ top: top - 84, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [panels, sideways, reducedMotion]
  );

  const hoverPart = useCallback((part: CarPart | null, x: number, y: number) => {
    if (part) hint.current?.moveTo(x, y);
    setHover(part);
  }, []);

  const touchPart = (part: CarPart | null, x: number, y: number) => {
    if (!part) return;
    hint.current?.moveTo(x, y);
    if (part === "lights") {
      setToast(look.lights ? "Lights off" : "Lights on");
      setLook((current) => ({ ...current, lights: !current.lights }));
    } else if (part === "paint") openTuning("paint");
    else {
      const wheels = sections.find((id) => id === "rims" || id === "calipers");
      if (wheels) openTuning(wheels);
    }
  };

  const keys = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (event.altKey || event.ctrlKey || event.metaKey || target.matches("input, textarea, select")) return;
    const onStage = target === stage.current;
    const step = (by: 1 | -1) => () => {
      if (event.repeat && event.timeStamp - lastStep.current < KEY_STEP_MS) return;
      lastStep.current = event.timeStamp;
      const next = stepFrom(car, by);
      // The strip is rebuilt for a new brand, which would take the focus, and with it these keys, away.
      if (next.brand !== car.brand && target.closest(".car-strip")) stage.current?.focus({ preventScroll: true });
      onSelect(next);
    };
    const actions: Record<string, (() => void) | undefined> = {
      ArrowRight: step(1),
      ArrowLeft: step(-1),
      // These would get in the way of typing or scrolling anywhere else.
      "+": onStage ? () => scene.current?.zoom(0.8) : undefined,
      "=": onStage ? () => scene.current?.zoom(0.8) : undefined,
      "-": onStage ? () => scene.current?.zoom(1.25) : undefined,
      "0": onStage ? () => scene.current?.reset() : undefined,
      Escape: immersive ? () => setImmersive(false) : undefined,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const name = `${brandName(car.brand)} ${car.name}`;
  const failed = (id: string) => {
    setBroken(id);
    setArrival(null);
    // Forget the failed download, so choosing the car again tries afresh.
    void loadScene().then(({ forgetCar }) => forgetCar(id), () => {});
  };
  // What was baked on the graphics card (reflections, shadows) is gone with the context: start the scene afresh.
  const lost = () => {
    setArrival(null);
    if (restarts < MAX_RESTARTS) setRestarts(restarts + 1);
    else setBroken(car.id);
  };
  const picture = <img className="stage-fallback" src={thumbOf(car.id)} alt={name} />;
  const hints: Record<CarPart, string> = {
    paint: "Paint options",
    wheel: "Wheel close-up",
    lights: look.lights ? "Switch lights off" : "Switch lights on",
  };
  const classes = ["showroom", hidePanels && "immersive", sheetOpen && "tuning-open"].filter(Boolean).join(" ");

  return (
    <MotionConfig reducedMotion="user">
      {/* Arrow keys work from anywhere in the section, not only from the stage. */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <section className={classes} id="showroom" ref={section} aria-label="3D showroom" onKeyDown={keys}>
        <div
          className="stage"
          ref={stage}
          // A focus stop of its own, so the keyboard has somewhere to "be" on the car.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={live ? 0 : undefined}
          role="group"
          aria-roledescription="3D car viewer"
          aria-label={`${name}. Drag to turn the car, pinch or scroll to zoom, double click to reset. Left and right arrow keys change car.`}
          aria-keyshortcuts="ArrowLeft ArrowRight + - 0"
        >
          {near && webgl ? (
            <SceneBoundary car={car.id} onFail={failed} fallback={picture}>
              <Suspense
                fallback={
                  <div className="stage-wait">
                    <Loader label="Loading 3D showroom" caption="Loading showroom" />
                  </div>
                }
              >
                <Scene
                  key={restarts}
                  car={car}
                  look={look}
                  active={visible}
                  autoRotate={spin && !reducedMotion}
                  reducedMotion={reducedMotion}
                  reflections={reflections}
                  frame={frame}
                  handle={scene}
                  onWait={() => setEmpty(true)}
                  onArrive={setArrival}
                  onView={setView}
                  onHover={hoverPart}
                  onPart={touchPart}
                  onLost={lost}
                />
                {/* The first car is on its way: the stage must not look broken. */}
                {firstLoad !== "gone" && (
                  <div className="stage-wait">
                    <Loader label={`Loading ${name}`} caption={`Loading ${car.name}`} leaving={firstLoad === "leaving"} />
                  </div>
                )}
              </Suspense>
            </SceneBoundary>
          ) : (
            !webgl && picture
          )}
          {live && (
            <>
              <StageHint text={toast ?? (hover && hints[hover])} handle={hint} />
              {nextLoad !== "gone" && (
                <div className="stage-wait next">
                  <Loader label={`Loading ${name}`} caption={`Loading ${car.name}`} leaving={nextLoad === "leaving"} />
                </div>
              )}
            </>
          )}
        </div>

        <div className="showroom-head" data-covers="top">
          <h2 className="showroom-title">Choose your ride</h2>
          {live && <p className="showroom-tip">Drag to turn · {fine ? "click" : "tap"} lights, wheels or paint</p>}
        </div>
        {/* On small screens and with the panels hidden the name sits on the stage itself. */}
        <CarHeading car={car} direction={shown.direction} className="stage-caption" decorative />

        <CarInfo car={car} direction={shown.direction} hidden={hidePanels} />
        {/* One calm announcement per car instead of every changing figure. Outside the panel, which can be hidden. */}
        <p className="visually-hidden" aria-live="polite">
          {name}, {car.power} horsepower
        </p>

        {panels && sections.length > 0 && (
          <div className="tuning" data-covers={hidePanels ? undefined : "right"} inert={hidePanels}>
            <Configurator
              car={car}
              look={look}
              section={tuning.section}
              nudge={tuning.nudge}
              onChange={(change) => setLook((current) => ({ ...current, ...change }))}
            />
          </div>
        )}
        <AnimatePresence onExitComplete={() => setSettled((count) => count + 1)}>
          {sheetOpen && (
            <Sheet
              id="tuning-sheet"
              title="Customise"
              side={sideways}
              onClose={() => setTuning((current) => ({ ...current, open: false }))}
              onSettled={() => setSettled((count) => count + 1)}
            >
              <Configurator
                car={car}
                look={look}
                layout="tabs"
                section={tuning.section}
                onSection={(next) => setTuning((current) => ({ ...current, section: next }))}
                onChange={(change) => setLook((current) => ({ ...current, ...change }))}
              />
            </Sheet>
          )}
        </AnimatePresence>

        {live && (
          <>
            <ViewControls
              rails={sideways && !panels}
              view={view}
              onView={(next) => scene.current?.view(next)}
              onZoom={(factor) => scene.current?.zoom(factor)}
              onReset={() => scene.current?.reset()}
              spin={reducedMotion ? undefined : spin}
              onSpin={() => setSpin((value) => !value)}
              lights={arrival && !arrival.lights ? undefined : look.lights}
              onLights={() => setLook((current) => ({ ...current, lights: !current.lights }))}
              immersive={panels ? immersive : undefined}
              onImmersive={() => setImmersive((value) => !value)}
              tuning={panels || !sections.length ? undefined : tuning.open}
              onTuning={() => (tuning.open ? setTuning((current) => ({ ...current, open: false })) : openTuning(tuning.section))}
            />
          </>
        )}

        <div className="selector">
          <CarStrip cars={cars} active={car} onSelect={onSelect} onStep={(step) => onSelect(stepFrom(car, step))} onPeek={webgl ? preload : undefined} />
          <p className="disclaimer">3D preview. Version, colour and equipment of the actual car may differ.</p>
          <div className="brand-slot">
            {near && (
              <Suspense fallback={null}>
                <BrandBar active={car.brand} onSelect={selectBrand} onPeek={webgl ? (brand) => preload(firstOf(brand)) : undefined} />
              </Suspense>
            )}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default Showroom;
