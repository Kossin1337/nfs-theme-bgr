import { useInView, useReducedMotion } from "motion/react";
import { Component, lazy, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";

import { type BrandId, brandName } from "../../data/brands";
import { type Car, FLEET } from "../../data/fleet";
import { thumbOf } from "../../data/thumbs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { displayText } from "../../utils/displayText";
import { priceLabel } from "../../utils/price";
import Loader from "../loader/Loader";
import Configurator from "./components/Configurator";
import type { CarLook } from "./three/CarModel";
import type { SceneHandle } from "./three/Scene";

import "./Showroom.scss";

const BrandBar = lazy(() => import("./components/BrandBar"));

const loadScene = () => import("./three/Scene");
const WARM_UP_MS = 2500;

const hasWebGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

const Scene = lazy(loadScene);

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
  const strip = useRef<HTMLUListElement>(null);
  const scene = useRef<SceneHandle>(null);
  // Nothing 3D loads until the first scroll towards it; it renders only while visible.
  const near = useInView(section, { margin: "-1px 0px", once: true });
  const visible = useInView(section, { amount: 0.05 });
  const panels = useMediaQuery("(min-width: 1201px)");
  const reflections = useMediaQuery("(min-width: 1201px) and (pointer: fine)");
  const reducedMotion = useReducedMotion();
  const webgl = useMemo(hasWebGL, []);

  const [spin, setSpin] = useState(true);
  const [tuning, setTuning] = useState(false);
  const [look, setLook] = useState<CarLook>({
    paint: car.color,
    finish: "metallic",
    rims: "#a9adb1",
    calipers: "#d11220",
    lights: true,
    doorsOpen: false,
  });

  // Every car arrives in its own colour; rims, calipers and finish carry over.
  const [shownId, setShownId] = useState(car.id);
  if (shownId !== car.id) {
    setShownId(car.id);
    setLook((current) => ({ ...current, paint: car.color, doorsOpen: false }));
  }

  const cars = useMemo(() => FLEET.filter(({ brand }) => brand === car.brand), [car.brand]);
  const hasDoors = !car.model && car.style === "mid-engine";
  const selectBrand = (brand: BrandId) => {
    const first = FLEET.find((candidate) => candidate.brand === brand);
    if (first && brand !== car.brand) onSelect(first);
  };

  // Desktops fetch the 3D code once the page has settled, so it is ready on arrival.
  useEffect(() => {
    if (!panels || !webgl) return;
    const timer = setTimeout(() => void loadScene().catch(() => {}), WARM_UP_MS);
    return () => clearTimeout(timer);
  }, [panels, webgl]);

  // Keep the chosen car visible in the strip without moving the page.
  useEffect(() => {
    const list = strip.current;
    const item = list?.querySelector<HTMLElement>(".active");
    if (list && item) list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
  }, [car.id]);

  const picture = <img className="stage-fallback" src={thumbOf(car.id)} alt={`${brandName(car.brand)} ${car.name}`} />;

  return (
    <section className="showroom" id="showroom" ref={section} aria-label="3D showroom">
      <div className="stage">
        {near && webgl ? (
          <SceneBoundary fallback={picture}>
            <Suspense fallback={<Loader label="Loading 3D showroom" />}>
              <Scene
                car={car}
                look={look}
                active={visible}
                autoRotate={spin && !reducedMotion}
                reflections={reflections}
                panels={panels}
                handle={scene}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          !webgl && picture
        )}
      </div>

      <h2 className="showroom-title">Choose your ride</h2>

      <div className="car-info" aria-live="polite">
        <span className="car-brand">{brandName(car.brand)}</span>
        <h3>{displayText(car.name)}</h3>
        <dl>
          <div>
            <dt>Power</dt>
            <dd>{car.power} hp</dd>
          </div>
          <div>
            <dt>0-100 km/h</dt>
            <dd>{car.sprint.toFixed(1)} s</dd>
          </div>
          <div>
            <dt>Top speed</dt>
            <dd>{car.topSpeed} km/h</dd>
          </div>
          <div>
            <dt>Seats / drive</dt>
            <dd>
              {car.seats} / {car.drive}
            </dd>
          </div>
        </dl>
        <p className="price">{priceLabel(car)}</p>
        <Link className="cta" to={`/contact?car=${car.id}`}>
          Request this car
        </Link>
      </div>

      <div className={tuning ? "tuning open" : "tuning"}>
        <button type="button" className="tuning-toggle" aria-expanded={tuning} onClick={() => setTuning((value) => !value)}>
          {tuning ? "Close" : "Customise"}
        </button>
        <Configurator car={car} look={look} onChange={(change) => setLook((current) => ({ ...current, ...change }))} />
      </div>

      {webgl && (
        <div className="view-controls" role="group" aria-label="View">
          <button type="button" onClick={() => scene.current?.zoom(0.82)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => scene.current?.zoom(1.22)} aria-label="Zoom out">
            &minus;
          </button>
          {!reducedMotion && (
            <button type="button" className={spin ? "active" : undefined} aria-pressed={spin} onClick={() => setSpin((value) => !value)}>
              Spin
            </button>
          )}
          <button
            type="button"
            className={look.lights ? "active" : undefined}
            aria-pressed={look.lights}
            onClick={() => setLook((current) => ({ ...current, lights: !current.lights }))}
          >
            Lights
          </button>
          {hasDoors && (
            <button
              type="button"
              className={look.doorsOpen ? "active" : undefined}
              aria-pressed={look.doorsOpen}
              onClick={() => setLook((current) => ({ ...current, doorsOpen: !current.doorsOpen }))}
            >
              Doors
            </button>
          )}
        </div>
      )}

      <div className="selector">
        <ul className="car-strip" ref={strip} aria-label={`${brandName(car.brand)} cars`}>
          {cars.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                className={option.id === car.id ? "car-chip active" : "car-chip"}
                aria-pressed={option.id === car.id}
                onClick={() => onSelect(option)}
              >
                <img src={thumbOf(option.id)} alt="" width="320" height="160" loading="lazy" />
                <span>{option.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="disclaimer">Stylised 3D preview. The actual car may look different.</p>
        <div className="brand-slot">
          {near && (
            <Suspense fallback={null}>
              <BrandBar active={car.brand} onSelect={selectBrand} />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  );
};

export default Showroom;
