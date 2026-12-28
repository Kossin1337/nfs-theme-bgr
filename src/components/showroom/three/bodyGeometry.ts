import { BufferGeometry, Float32BufferAttribute } from "three";

/**
 * Parametric car body.
 *
 * Both the lower body and the greenhouse are rounded boxes pushed through a
 * deformer, so every car keeps clean topology and smooth reflections while its
 * proportions come from real dimensions. Axes: +z front, +y up, x lateral.
 * Unit: metres, origin on the ground at the middle of the wheelbase.
 */
export interface CarShape {
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  frontOverhang: number;
  clearance: number;
  wheelRadius: number;
  /** Heights of the lower body's top line. */
  noseHeight: number;
  cowlHeight: number;
  tailHeight: number;
  /** Cabin stations as a fraction of the length, measured from the nose. */
  cabin: { cowl: number; roofFront: number; roofRear: number; tail: number };
  /** Height lost by the roofline between its peak and its rear edge. */
  roofDrop: number;
  /** Roof width relative to the shoulder width. */
  tumblehome: number;
  /** 0 = soap bar, 1 = brick. */
  boxiness: number;
  /** How far the nose and tail pull in, metres. */
  noseBow: number;
  tailBow: number;
  /** Rearward lean of the front/rear fascia, metres. */
  noseRake: number;
  tailRake: number;
  /** Wheel-arch flare, metres. */
  flare: number;
  /** How far windscreen and backlight bow outwards, metres. */
  screenArc: number;
  backArc: number;
  /** Height of the fender crowns above the bonnet and rear deck. */
  haunch: number;
}

export const FACES = ["side", "top", "bottom", "front", "rear"] as const;
export type Face = (typeof FACES)[number];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = (v: number, s: number) => Math.exp(-(v * v) / (2 * s * s));

/** Monotone cubic interpolation through [x, y] knots sorted by x. */
const spline = (knots: [number, number][]) => {
  const n = knots.length;
  const d = knots.slice(1).map(([x, y], i) => (y - knots[i][1]) / (x - knots[i][0]));
  const m = knots.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x: number) => {
    if (x <= knots[0][0]) return knots[0][1];
    if (x >= knots[n - 1][0]) return knots[n - 1][1];
    let i = 0;
    while (x > knots[i + 1][0]) i++;
    const h = knots[i + 1][0] - knots[i][0];
    const t = (x - knots[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * knots[i][1] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * knots[i + 1][1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
};

type Deform = (u: number, v: number, w: number) => [number, number, number];

/** Rounded box on [-1, 1]^3 with per-axis radii, welded, one group per face. */
const deformedBox = (
  segments: [number, number, number],
  radii: [number, number, number],
  deform: Deform
) => {
  const positions: number[] = [];
  const lookup = new Map<number, number>();
  const groups: Record<Face, number[]> = { side: [], top: [], bottom: [], front: [], rear: [] };

  const vertex = (u: number, v: number, w: number) => {
    // Shared edges sample identical coordinates, so rounding to 1e-5 welds them.
    const q = (c: number) => Math.round((c + 1) * 5e4);
    const key = (q(u) * 131072 + q(v)) * 131072 + q(w);
    const found = lookup.get(key);
    if (found !== undefined) return found;
    // Distance into the fillet along each axis, normalised to the radius.
    const p = [u, v, w];
    const inner = p.map((c, i) => clamp(c, -1 + radii[i], 1 - radii[i]));
    const d = p.map((c, i) => (c - inner[i]) / radii[i]);
    const len = Math.hypot(...d);
    const max = Math.max(...d.map(Math.abs));
    const k = len > 0 ? max / len : 0;
    const r = p.map((_, i) => inner[i] + d[i] * k * radii[i]);
    positions.push(...deform(r[0], r[1], r[2]));
    const index = positions.length / 3 - 1;
    lookup.set(key, index);
    return index;
  };

  // Cluster samples towards the edges, where the fillets live.
  const sample = (i: number, n: number) => {
    const t = (i / n) * 2 - 1;
    return 0.55 * t + 0.45 * Math.sin((t * Math.PI) / 2);
  };

  const face = (
    name: Face,
    n: number,
    m: number,
    at: (a: number, b: number) => [number, number, number],
    flip: boolean
  ) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ].map(([a, b]) => vertex(...at(sample(a, n), sample(b, m))));
        groups[name].push(
          ...(flip ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])
        );
      }
  };

  const [nx, ny, nz] = segments;
  face("side", nz, ny, (a, b) => [1, b, a], true);
  face("side", nz, ny, (a, b) => [-1, b, a], false);
  face("top", nz, nx, (a, b) => [b, 1, a], false);
  face("bottom", nz, nx, (a, b) => [b, -1, a], true);
  face("front", nx, ny, (a, b) => [a, b, 1], false);
  face("rear", nx, ny, (a, b) => [a, b, -1], true);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const index: number[] = [];
  FACES.forEach((name, i) => {
    geometry.addGroup(index.length, groups[name].length, i);
    for (const v of groups[name]) index.push(v);
  });
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
};

export const stations = (s: CarShape) => {
  const front = s.wheelbase / 2 + s.frontOverhang;
  const rear = front - s.length;
  const at = (t: number) => front - t * s.length;
  return {
    front,
    rear,
    cowl: at(s.cabin.cowl),
    roofFront: at(s.cabin.roofFront),
    roofRear: at(s.cabin.roofRear),
    tail: at(s.cabin.tail),
    axleFront: s.wheelbase / 2,
    axleRear: -s.wheelbase / 2,
    axleY: s.wheelRadius,
    archRadius: s.wheelRadius * 1.1,
  };
};

/** Height of the lower body along the centreline. */
const topLine = (s: CarShape) => {
  const st = stations(s);
  const mid = lerp(s.cowlHeight, s.tailHeight, 0.45);
  return spline([
    [st.rear, s.tailHeight - 0.02],
    [Math.max(st.rear + 0.1, Math.min(st.tail, st.rear + 0.35)), s.tailHeight],
    [(st.roofRear + st.roofFront) / 2, mid],
    [st.cowl, s.cowlHeight],
    [lerp(st.cowl, st.front, 0.55), lerp(s.cowlHeight, s.noseHeight, 0.38)],
    [st.front, s.noseHeight],
  ]);
};

/** Half-width of the body side at height ratio v (0..1) and station z. */
const sideWidth = (s: CarShape) => {
  const st = stations(s);
  const half = s.width / 2 - s.flare;
  return (z: number, y: number, v: number) => {
    const toFront = smooth(st.axleFront - 0.1, st.front, z);
    const toRear = smooth(st.axleRear + 0.1, st.rear, z);
    let x = half * (1 - (0.1 * (1 - s.boxiness) + 0.02) * toFront ** 2 - (0.09 * (1 - s.boxiness) + 0.01) * toRear ** 2);
    const soft = 1 - s.boxiness * 0.75;
    x -= 0.075 * soft * smooth(0.6, 1, v) ** 2; // shoulder leans in
    x -= 0.07 * smooth(0.28, 0, v) ** 2; // sill tucks under
    const between = 1 - smooth(0.5, 1, Math.abs(z) / (s.wheelbase / 2));
    x -= 0.028 * soft * gauss(v - 0.36, 0.14) * between; // door scallop
    // Shoulder crease and lower feature line catch the light along the flank.
    x += 0.013 * Math.exp(-Math.abs(v - 0.74) / 0.05) + 0.012 * between * Math.exp(-Math.abs(v - 0.2) / 0.05);
    for (const axle of [st.axleFront, st.axleRear]) {
      const dist = Math.hypot(z - axle, (y - st.axleY) * 0.92);
      const bulge = 1 - smooth(st.archRadius * 0.95, st.archRadius * 1.75, dist);
      x += s.flare * bulge * (y > st.axleY * 0.4 ? 1 : 0.8);
    }
    return x;
  };
};

export const createLowerBody = (s: CarShape) => {
  const st = stations(s);
  const top = topLine(s);
  const side = sideWidth(s);
  const radius = lerp(0.3, 0.1, s.boxiness);
  return deformedBox([36, 52, 140], [radius * 1.25, radius * 1.5, radius * 0.42], (u, v, w) => {
    const h = (v + 1) / 2;
    const noseCurve = s.noseBow * Math.abs(u) ** 2.4 + s.noseRake * smooth(0.45, 1, h) ** 1.5 + 0.1 * smooth(0.3, 0, h);
    const tailCurve = s.tailBow * Math.abs(u) ** 2.4 + s.tailRake * smooth(0.6, 1, h) ** 1.3 + 0.14 * smooth(0.4, 0, h);
    const z = lerp(st.rear + tailCurve, st.front - noseCurve, (w + 1) / 2);
    const crown = lerp(0.075, 0.03, s.boxiness);
    const fenders = s.haunch * gauss(Math.abs(u) - 0.78, 0.16) *
      (gauss(z - st.axleFront, 0.55) + 1.15 * gauss(z - st.axleRear, 0.5));
    const lift =
      0.07 * smooth(st.axleFront + 0.35, st.front, z) + 0.12 * smooth(st.axleRear - 0.3, st.rear, z);
    const bottom = s.clearance + lift;
    const y = lerp(bottom, top(z) - crown * u * u + fenders, h);
    return [u * side(z, y, h), y, z];
  });
};

/** Greenhouse outline seen from the side. */
export const cabinProfile = (s: CarShape) => {
  const st = stations(s);
  const peak = lerp(st.roofFront, st.roofRear, 0.3);
  const roof = spline([
    [st.roofRear - 0.02, s.height - s.roofDrop],
    [lerp(st.roofRear, peak, 0.5), s.height - s.roofDrop * 0.3],
    [peak, s.height],
    [st.roofFront + 0.02, s.height - lerp(0.05, 0.02, s.boxiness)],
  ]);
  // Peaks early so the glass flows into the roof instead of meeting it at a corner.
  const arc = (h: number, depth: number) => Math.sin(h ** 1.25 * Math.PI) * depth;
  return {
    roof,
    front: (h: number) => lerp(st.cowl, st.roofFront, h) + arc(h, s.screenArc),
    rear: (h: number) => lerp(st.tail, st.roofRear, h) - arc(h, s.backArc),
  };
};

export const createGreenhouse = (s: CarShape) => {
  const top = topLine(s);
  const side = sideWidth(s);
  const radius = lerp(0.34, 0.13, s.boxiness);
  const { roof, front, rear } = cabinProfile(s);
  return deformedBox([32, 26, 84], [radius, radius * 0.9, radius * 0.4], (u, v, w) => {
    const h = (v + 1) / 2;
    const zf = front(h) - 0.2 * (1 - s.boxiness * 0.6) * u * u * (1 - h * 0.4);
    const zr = rear(h) + 0.14 * (1 - s.boxiness * 0.6) * u * u * (1 - h * 0.4);
    const z = lerp(zr, zf, (w + 1) / 2);
    const base = top(z) - 0.09;
    const crown = lerp(0.05, 0.025, s.boxiness) * u * u;
    const y = lerp(base, roof(z) - crown, h);
    const shoulder = side(z, top(z), 0.97) - lerp(0.05, 0.03, s.boxiness);
    const plan = 1 - 0.1 * (1 - s.boxiness) * (smooth(0.3, 1, Math.abs(w)) ** 2);
    const lean = lerp(1, s.tumblehome, h ** 1.15);
    return [u * shoulder * plan * lean, y, z];
  });
};

/** Body half-width at a point on the side, used to seat mirrors and lamps. */
export const bodyHalfWidth = (s: CarShape, z: number, y: number) => {
  const top = topLine(s)(z);
  return sideWidth(s)(z, y, clamp((y - s.clearance) / (top - s.clearance), 0, 1));
};

export const bodyTop = (s: CarShape, z: number) => topLine(s)(z);
