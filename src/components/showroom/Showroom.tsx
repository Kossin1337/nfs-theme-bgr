import { AnimatePresence, MotionConfig, useInView, useReducedMotion } from "motion/react";
import { Component, type KeyboardEvent, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type BrandId, brandName } from "../../data/brands";
import { type Car, SHOWROOM } from "../../data/fleet";
import { thumbOf } from "../../data/thumbs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useStageFrame } from "../../hooks/useStageFrame";
import Loader from "../loader/Loader";
import CarInfo, { CarHeading } from "./components/CarInfo";
import CarStrip from "./components/CarStrip";
import Configurator, { sectionsOf, type TuningSection } from "./components/Configurator";
import { ChevronIcon } from "./components/icons";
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

const hasWebGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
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

/** Falls back to the studio picture when 3D can't run. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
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
  const visible = useInView(section, { amount: 0.05 });
  const panels = useMediaQuery("(min-width: 1201px)");
  const sideways = useMediaQuery("(max-height: 520px) and (orientation: landscape)");
  const reflections = useMediaQuery("(min-width: 1201px) and (pointer: fine)");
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
  const [coached, setCoached] = useState(false);
  const [settled, setSettled] = useState(0);

  // Every car arrives in its own colour; rims, calipers and finish carry over.
  const [shown, setShown] = useState<{ car: Car; direction: -1 | 0 | 1 }>({ car, direction: 0 });
  if (shown.car.id !== car.id) {
    setShown({ car, direction: directionBetween(shown.car, car) });
    setLook((current) => ({ ...current, paint: car.color }));
  }

  const cars = useMemo(() => SHOWROOM.filter(({ brand }) => brand === car.brand), [car.brand]);
  const sections = useMemo(() => sectionsOf(car), [car]);
  const staged = arrival?.car.id === car.id;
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
    const actions: Record<string, (() => void) | undefined> = {
      ArrowRight: () => onSelect(stepFrom(car, 1)),
      ArrowLeft: () => onSelect(stepFrom(car, -1)),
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
          tabIndex={webgl ? 0 : undefined}
          role="group"
          aria-roledescription="3D car viewer"
          aria-label={`${name}. Drag to turn the car, pinch or scroll to zoom, double click to reset. Left and right arrow keys change car.`}
          aria-keyshortcuts="ArrowLeft ArrowRight + - 0"
          onPointerDown={() => setCoached(true)}
        >
          {near && webgl ? (
            <SceneBoundary fallback={picture}>
              <Suspense fallback={<Loader label="Loading 3D showroom" />}>
                <Scene
                  car={car}
                  look={look}
                  active={visible}
                  autoRotate={spin && !reducedMotion}
                  reducedMotion={reducedMotion}
                  reflections={reflections}
                  frame={frame}
                  handle={scene}
                  onArrive={setArrival}
                  onView={setView}
                  onHover={hoverPart}
                  onPart={touchPart}
                />
                {/* The first car is on its way: the stage must not look broken. */}
                {!arrival && (
                  <div className="stage-wait">
                    <Loader label={`Loading ${name}`} />
                  </div>
                )}
              </Suspense>
            </SceneBoundary>
          ) : (
            !webgl && picture
          )}
          {webgl && (
            <>
              <StageHint text={toast ?? (hover && hints[hover])} handle={hint} />
              {/* The previous car stays on stage while the next one downloads. */}
              {arrival && !staged && (
                <div className="stage-loading" role="status">
                  <span>Loading {car.name}</span>
                  <i aria-hidden="true" />
                </div>
              )}
              <div className="car-steps">
                <button type="button" onClick={() => onSelect(stepFrom(car, -1))} onPointerEnter={() => preload(stepFrom(car, -1))} aria-label="Previous car">
                  <ChevronIcon />
                </button>
                <button type="button" onClick={() => onSelect(stepFrom(car, 1))} onPointerEnter={() => preload(stepFrom(car, 1))} aria-label="Next car">
                  <ChevronIcon flip />
                </button>
              </div>
              {arrival && !coached && (
                <p className="stage-coach" aria-hidden="true">
                  Drag to turn · tap lights, wheels or paint
                </p>
              )}
            </>
          )}
        </div>

        <h2 className="showroom-title" data-covers="top">
          Choose your ride
        </h2>
        {/* On small screens and with the panels hidden the name sits on the stage itself. */}
        <CarHeading car={car} direction={shown.direction} className="stage-caption" decorative />

        <CarInfo car={car} direction={shown.direction} hidden={hidePanels} />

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

        {webgl && (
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
          <CarStrip cars={cars} active={car} onSelect={onSelect} onPeek={webgl ? preload : undefined} />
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
