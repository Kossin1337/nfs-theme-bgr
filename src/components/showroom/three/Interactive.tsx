import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, type RefObject, useEffect, useMemo, useRef } from "react";
import { type Group, Raycaster, Vector2, Vector3 } from "three";
import type { CarPart, StageLink } from "./link";
import type { Anatomy } from "./parts";
import { partAt } from "./parts";
import type { SceneHandle } from "./Rig";

/** Where on the stage a part was touched, in CSS pixels from its top left corner. */
export type PartHandler = (part: CarPart | null, x: number, y: number) => void;

interface InteractiveProps {
  /** Only the car that is on stage reacts; arriving and leaving cars don't. */
  enabled: boolean;
  anatomy: Anatomy | null;
  link: StageLink;
  rig: RefObject<SceneHandle | null>;
  onHover: PartHandler;
  onPart: PartHandler;
  children: ReactNode;
}

/** A drag that ends on the car is not a click. */
const CLICK_SLOP = 6;
/** A click waits this long, in case it is the first half of a double click (which resets the view). */
const CLICK_WAIT_MS = 300;
/** Looking up the part under a resting mouse costs a pass over the whole model: not on every move. */
const HOVER_EVERY_MS = 90;

/** Makes the car itself clickable: lamps switch the lights, wheels bring the camera, the body opens the paint. */
export const Interactive = ({ enabled, anatomy, link, rig, onHover, onPart, children }: InteractiveProps) => {
  const group = useRef<Group>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const raycaster = useMemo(() => new Raycaster(), []);
  const mouse = useRef({ x: 0, y: 0, moved: false, checked: 0, over: null as CarPart | null });
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const el = gl.domElement;
    const state = mouse.current;
    const clear = () => {
      state.moved = false;
      if (state.over) onHover(null, 0, 0);
      state.over = null;
      el.style.cursor = "";
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      // While dragging the hint would only be in the way.
      if (event.buttons) return clear();
      state.x = event.offsetX;
      state.y = event.offsetY;
      state.moved = true;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", clear);
    el.addEventListener("pointerleave", clear);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", clear);
      el.removeEventListener("pointerleave", clear);
      clear();
    };
  }, [enabled, gl, onHover]);

  useEffect(() => () => clearTimeout(pending.current), []);

  // The camera and the buttons find the car on stage through the link.
  useEffect(() => {
    const car = group.current;
    if (!enabled || !car) return;
    link.car = car;
    return () => {
      if (link.car === car) link.car = null;
    };
  }, [enabled, link]);

  useFrame(() => {
    const state = mouse.current;
    const now = performance.now();
    if (!enabled || !anatomy || !group.current || !state.moved || now - state.checked < HOVER_EVERY_MS) return;
    state.moved = false;
    state.checked = now;
    const el = gl.domElement;
    raycaster.setFromCamera(new Vector2((state.x / el.clientWidth) * 2 - 1, 1 - (state.y / el.clientHeight) * 2), camera);
    const [hit] = raycaster.intersectObject(group.current, true);
    const part = hit ? partAt(hit.object, group.current.worldToLocal(hit.point), anatomy) : null;
    state.over = part;
    el.style.cursor = part ? "pointer" : "";
    onHover(part, state.x, state.y);
  });

  const click = (event: ThreeEvent<MouseEvent>) => {
    if (!enabled || !anatomy || !group.current) return;
    // Only the nearest surface counts, not what lies behind it.
    event.stopPropagation();
    clearTimeout(pending.current);
    if (event.delta > CLICK_SLOP) return;
    const point = group.current.worldToLocal(new Vector3().copy(event.point));
    const part = partAt(event.object, point, anatomy);
    if (!part) return;
    const { offsetX, offsetY } = event.nativeEvent;
    const act = () => {
      if (performance.now() - link.resetAt < CLICK_WAIT_MS * 1.5) return;
      if (part === "wheel") rig.current?.focusWheel(point);
      onPart(part, offsetX, offsetY);
    };
    // Lamps answer at once: switching them twice by a double click does no harm.
    if (part === "lights") act();
    else pending.current = setTimeout(act, CLICK_WAIT_MS);
  };

  return (
    <group ref={group} onClick={click}>
      {children}
    </group>
  );
};
