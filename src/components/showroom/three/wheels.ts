import { Box3, BufferAttribute, BufferGeometry, Group, InterleavedBufferAttribute, type Material, Matrix4, Mesh, type Object3D, Quaternion, type TypedArray, Vector3 } from "three";

// The files hold all four tyres in one mesh, all four rims in another, and so on: tools/models.mjs
// merges by material. To let the wheels roll, each of those meshes is cut back into its loose pieces
// here, when the car is first shown, and the pieces that belong to a wheel are hung on its axle.

// The same names parts.ts reads; tyres are what marks a wheel.
const TYRE = /(^|[^a-z])(tires?|tyres?|wheels?|pneu)([^a-z]|$)/i;
const RIM = /(^|[^a-z])rims?([^a-z]|$)/i;
/** Parts that never turn with a wheel, whatever their shape: calipers, and what cannot be part of one. */
const FIXED = /calipers?|glass|^(paint|lens|headlight|taillight|indicator|lamps|interior|leather)$/i;

/** A tyre is a ring that stands on the floor: this tall, about as long as tall, and narrower than both. Metres. */
const TYRE_SIZE = { least: 0.45, most: 1.25, round: 0.04, off: 0.06, slim: 0.75 };
/** How far past the tyre a wheel's parts may reach: outwards from the tread, and along the axle. */
const ROOM = { out: 0.006, along: 0.04 };
/**
 * A round part sits on the axle: its centre this close to it, and well inside the part itself.
 * Few files have rim and tyre exactly on one centre, so each such part turns about its own;
 * parts whose centres lie within `same` of each other share one, which shows as no wobble at all.
 */
const ROUND = { near: 0.02, within: 1 / 3, same: 0.0015 };
/** Lug nuts and the like: loose parts at one distance from the axle, spread all the way round it. */
const RING = { band: 0.015, least: 3, lopsided: 0.4 };
/** A loose part of the rim this small is a valve or a bolt and turns with it; a bigger one may be a caliper. */
const SMALL = 0.035;
/** A wheel that would wobble more than this when turned is left alone, and with it the car. */
const WOBBLE = 0.003;
/** The part of a tyre this far out from its axle, as a share of its radius, is tread. */
const TREAD = 0.95;
/** How far a wheel may lean or point away from straight, as a slope; and the slope that tells a leaning tyre from a straight one. */
const LEAN = 0.14;
const NUDGE = 0.002;

const FAN = 16;
const FAN_COS = Float64Array.from({ length: FAN }, (_, i) => Math.cos((i / FAN) * Math.PI * 2));
const FAN_SIN = Float64Array.from({ length: FAN }, (_, i) => Math.sin((i / FAN) * Math.PI * 2));

/** "leather-8a7356" is the leather part in a colour of its own. */
const roleOf = (mesh: Mesh) => ((mesh.material as Material).name ?? "").split("-")[0];

/**
 * Sorts the vertices of a mesh into pieces: triangles that hang together. Vertices at the same spot
 * count as one, so a part with hard edges (where the file doubles the vertices) stays one piece.
 *
 * `keep` narrows the work to marked vertices: a triangle is taken when its corners carry the same
 * mark, and a piece that touches any other triangle is dropped whole. Returns the piece of each
 * vertex, or -1.
 */
export const piecesOf = (points: Float32Array, index: ArrayLike<number>, keep?: ArrayLike<number>) => {
  const count = points.length / 3;
  const bits = new Int32Array(points.buffer, points.byteOffset, points.length);
  let kept = count;
  if (keep) for (let v = (kept = 0); v < count; v++) if (keep[v]) kept++;
  let size = 16;
  while (size < kept * 2) size <<= 1;
  const seen = new Int32Array(size).fill(-1);
  const parent = new Int32Array(count);
  for (let v = 0; v < count; v++) {
    parent[v] = v;
    if (keep && !keep[v]) continue;
    const a = bits[v * 3];
    const b = bits[v * 3 + 1];
    const c = bits[v * 3 + 2];
    // The numbers are read as their bit patterns, which differ mostly in the high bits: fold those down.
    let hash = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35);
    hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
    let slot = (hash ^ (hash >>> 13)) & (size - 1);
    for (;;) {
      const twin = seen[slot];
      if (twin < 0) {
        seen[slot] = v;
        break;
      }
      if (bits[twin * 3] === a && bits[twin * 3 + 1] === b && bits[twin * 3 + 2] === c) {
        parent[v] = twin;
        break;
      }
      slot = (slot + 1) & (size - 1);
    }
  }
  const top = (v: number) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  const whole = (t: number) => !keep || (keep[index[t]] !== 0 && keep[index[t]] === keep[index[t + 1]] && keep[index[t]] === keep[index[t + 2]]);
  for (let t = 0; t < index.length; t += 3) {
    if (!whole(t)) continue;
    const first = top(index[t]);
    parent[top(index[t + 1])] = first;
    parent[top(index[t + 2])] = first;
  }
  const torn = new Uint8Array(count);
  for (let t = 0; t < index.length; t += 3) if (!whole(t)) torn[top(index[t])] = torn[top(index[t + 1])] = torn[top(index[t + 2])] = 1;

  const piece = new Int32Array(count).fill(-1);
  const named = new Int32Array(count).fill(-1);
  let pieces = 0;
  for (let i = 0; i < index.length; i++) {
    const v = index[i];
    const head = top(v);
    if (piece[v] >= 0 || torn[head]) continue;
    if (named[head] < 0) named[head] = pieces++;
    piece[v] = named[head];
  }
  return { piece, count: pieces };
};

/** The smallest circle around a handful of points (x, y pairs): its centre and radius. */
export const circleAround = (points: ArrayLike<number>) => {
  let x = points[0];
  let y = points[1];
  let r = 0;
  const outside = (i: number) => Math.hypot(points[i] - x, points[i + 1] - y) > r + 1e-7;
  const through = (i: number, j: number) => {
    x = (points[i] + points[j]) / 2;
    y = (points[i + 1] + points[j + 1]) / 2;
    r = Math.hypot(points[i] - x, points[i + 1] - y);
  };
  for (let i = 2; i < points.length; i += 2) {
    if (!outside(i)) continue;
    [x, y, r] = [points[i], points[i + 1], 0];
    for (let j = 0; j < i; j += 2) {
      if (!outside(j)) continue;
      through(i, j);
      for (let k = 0; k < j; k += 2) {
        if (!outside(k)) continue;
        // The circle through three points.
        const [ax, ay, bx, by, cx, cy] = [points[i], points[i + 1], points[j], points[j + 1], points[k], points[k + 1]];
        const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
        if (Math.abs(d) < 1e-12) continue;
        x = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
        y = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
        r = Math.hypot(ax - x, ay - y);
      }
    }
  }
  return { x, y, r };
};

/** The circle that best fits points meant to lie on one (x, y pairs; least squares on x² + y² = a·x + b·y + c). */
export const circleThrough = (points: ArrayLike<number>) => {
  const n = points.length / 2;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < points.length; i += 2) {
    mx += points[i] / n;
    my += points[i + 1] / n;
  }
  const sums = new Float64Array(6);
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i] - mx;
    const y = points[i + 1] - my;
    const r = x * x + y * y;
    sums[0] += x * x;
    sums[1] += y * y;
    sums[2] += x * y;
    sums[3] += x * r;
    sums[4] += y * r;
    sums[5] += r;
  }
  const [xx, yy, xy, xr, yr, rr] = sums;
  const det = xx * yy - xy * xy || 1;
  const cx = (xr * yy - yr * xy) / det / 2;
  const cy = (xx * yr - xy * xr) / det / 2;
  return { x: mx + cx, y: my + cy, r: Math.sqrt(cx * cx + cy * cy + rr / n) };
};

/** Where a wheel turns. */
export interface Hub {
  /** The middle of the tyre, on the axle. */
  centre: Vector3;
  /** Along the axle, towards the car's left: rolling forwards turns about it the right-handed way. */
  axis: Vector3;
  /** From the axle to the tread. */
  radius: number;
  /** The farthest the tyre reaches from the axle, and along it either side of the centre. */
  reach: number;
  half: number;
  /** How far from round the tyre is: what its outline would do if the wheel turned. Metres. */
  wobble: number;
}

const up = new Vector3();
const fore = new Vector3();

/** The two directions across an axle: `up` as upright as it gets, `fore` towards the car's nose. */
const across = (axis: Vector3) => {
  up.set(0, 1, 0).addScaledVector(axis, -axis.y).normalize();
  fore.crossVectors(axis, up);
};

/** The width of a set of vertices along a direction. */
const widthAlong = (points: Float32Array, vertices: ArrayLike<number>, x: number, y: number, z: number) => {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < vertices.length; i++) {
    const v = vertices[i] * 3;
    const at = points[v] * x + points[v + 1] * y + points[v + 2] * z;
    if (at < low) low = at;
    if (at > high) high = at;
  }
  return (high - low) / Math.hypot(x, y, z);
};

/** Measures a tyre about an axle of a given direction: where the axle runs, and how round the tyre is about it. */
const trued = (points: Float32Array, vertices: ArrayLike<number>, axis: Vector3): Hub => {
  across(axis);
  const count = vertices.length;
  // The tyre seen along its axle, and the box around it.
  const flat = new Float32Array(count * 2);
  const box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    const v = vertices[i] * 3;
    const along = points[v] * axis.x + points[v + 1] * axis.y + points[v + 2] * axis.z;
    const y = (flat[i * 2] = points[v] * up.x + points[v + 1] * up.y + points[v + 2] * up.z);
    const z = (flat[i * 2 + 1] = points[v] * fore.x + points[v + 1] * fore.y + points[v + 2] * fore.z);
    if (along < box[0]) box[0] = along;
    if (along > box[1]) box[1] = along;
    if (y < box[2]) box[2] = y;
    if (y > box[3]) box[3] = y;
    if (z < box[4]) box[4] = z;
    if (z > box[5]) box[5] = z;
  }
  // One stray vertex moves that box. The axle is the centre of the tread as a whole: the circle that fits its vertices best.
  const nearY = (box[2] + box[3]) / 2;
  const nearZ = (box[4] + box[5]) / 2;
  const tread = (TREAD * Math.min(box[3] - box[2], box[5] - box[4])) / 2;
  const outer = new Float32Array(count * 2);
  let outers = 0;
  for (let i = 0; i < count; i++) {
    const y = flat[i * 2] - nearY;
    const z = flat[i * 2 + 1] - nearZ;
    if (y * y + z * z < tread * tread) continue;
    outer[outers++] = flat[i * 2];
    outer[outers++] = flat[i * 2 + 1];
  }
  const { x: cy, y: cz } = circleThrough(outer.subarray(0, outers));

  // Roundness: the tread's height in each direction of a fan. One low and one high spot are let pass,
  // which is what a stray vertex makes; a tyre drawn flat where it stands lowers several.
  const height = new Float64Array(FAN);
  for (let i = 0; i < count; i++) {
    const y = flat[i * 2] - cy;
    const z = flat[i * 2 + 1] - cz;
    const rr = y * y + z * z;
    if (rr < tread * tread) continue;
    const k = Math.min(FAN - 1, Math.floor((Math.atan2(z, y) / (Math.PI * 2) + 0.5) * FAN));
    if (rr > height[k]) height[k] = rr;
  }
  height.sort();
  return {
    centre: new Vector3().addScaledVector(axis, (box[0] + box[1]) / 2).addScaledVector(up, cy).addScaledVector(fore, cz),
    axis: axis.clone(),
    radius: Math.sqrt(height[FAN / 2]),
    reach: Math.sqrt(height[FAN - 1]),
    half: (box[1] - box[0]) / 2,
    wobble: Math.sqrt(height[FAN - 2]) - Math.sqrt(height[1]),
  };
};

/**
 * The axle of a tyre. Most stand straight and turn about the car's side axis. Some are posed with
 * camber or toe: turned about the car's axis they would wobble, so their own axis is found, as the
 * direction along which the tyre is narrowest. Null when the tyre leans further than a wheel does.
 */
export const hubOf = (points: Float32Array, vertices: ArrayLike<number>): Hub | null => {
  const lean = [0, 0];
  const width = () => widthAlong(points, vertices, 1, lean[0], lean[1]);
  // A tyre gets wider at once to either side of its axis, so a nudge each way tells whether it stands straight.
  const straight = width();
  const upright = [0, 1].every((slope) =>
    [-NUDGE, NUDGE].every((nudge) => {
      lean[slope] = nudge;
      const nudged = width();
      lean[slope] = 0;
      return nudged >= straight;
    })
  );
  if (upright) return trued(points, vertices, new Vector3(1, 0, 0));
  // A golden-section search on each slope in turn; twice, as one moves the other a little.
  const ratio = (Math.sqrt(5) - 1) / 2;
  for (let round = 0; round < 2; round++) {
    for (const slope of [0, 1]) {
      const at = (value: number) => ((lean[slope] = value), width());
      let [low, high] = [-LEAN, LEAN];
      let [a, b] = [high - ratio * (high - low), low + ratio * (high - low)];
      let [atA, atB] = [at(a), at(b)];
      for (let step = 0; step < 16; step++) {
        if (atA < atB) {
          [high, b, atB] = [b, a, atA];
          a = high - ratio * (high - low);
          atA = at(a);
        } else {
          [low, a, atA] = [a, b, atB];
          b = low + ratio * (high - low);
          atB = at(b);
        }
      }
      lean[slope] = (low + high) / 2;
    }
  }
  if (Math.max(Math.abs(lean[0]), Math.abs(lean[1])) > LEAN * 0.95) return null;
  return trued(points, vertices, new Vector3(1, lean[0], lean[1]).normalize());
};

/** One mesh of the file, as the cutting sees it. */
export interface Cut {
  /** Vertices in the car's own coordinates. */
  points: Float32Array;
  index: ArrayLike<number>;
  kind: "tyre" | "rim" | "other";
  /** Its pieces, once they have been told apart. */
  pieces?: ReturnType<typeof piecesOf>;
}

/**
 * Finds the four tyres that stand on the floor and their axles: front left, front right, rear left,
 * rear right. Spare wheels lie or hang the other way and are passed over. Null when the car does
 * not show four wheels, or when one of them would not turn true.
 */
export const hubsOf = (cuts: Cut[]): { hubs: Hub[] | null; why: string } => {
  const tyres: { cut: Cut; piece: Int32Array; id: number; x: number; z: number }[] = [];
  for (const cut of cuts) {
    if (cut.kind !== "tyre") continue;
    const { piece, count } = (cut.pieces = piecesOf(cut.points, cut.index));
    const box = new Float32Array(count * 6);
    for (let p = 0; p < count; p++) box.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], p * 6);
    for (let v = 0; v < piece.length; v++) {
      const p = piece[v] * 6;
      if (p < 0) continue;
      for (let axis = 0; axis < 3; axis++) {
        const at = cut.points[v * 3 + axis];
        if (at < box[p + axis]) box[p + axis] = at;
        if (at > box[p + 3 + axis]) box[p + 3 + axis] = at;
      }
    }
    for (let id = 0; id < count; id++) {
      const [x0, y0, z0, x1, y1, z1] = box.subarray(id * 6, id * 6 + 6);
      const [wide, tall, long] = [x1 - x0, y1 - y0, z1 - z0];
      const ring = tall > TYRE_SIZE.least && tall < TYRE_SIZE.most && Math.abs(tall - long) < TYRE_SIZE.round * tall && wide < TYRE_SIZE.slim * tall && wide > 0.1;
      if (ring && Math.abs(y0) < TYRE_SIZE.off) tyres.push({ cut, piece, id, x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
    }
  }
  if (!tyres.length) return { hubs: null, why: "no tyres marked" };
  if (tyres.length !== 4) return { hubs: null, why: `${tyres.length} tyres on the floor` };
  const middle = tyres.reduce((sum, tyre) => sum + tyre.z, 0) / 4;
  const corner = (tyre: { x: number; z: number }) => (tyre.x > 0 ? 0 : 1) + (tyre.z > middle ? 0 : 2);
  tyres.sort((a, b) => corner(a) - corner(b));
  if (tyres.some((tyre, i) => corner(tyre) !== i)) return { hubs: null, why: "tyres not at four corners" };

  const hubs: Hub[] = [];
  for (const { cut, piece, id } of tyres) {
    const vertices = new Int32Array(piece.length);
    let count = 0;
    for (let v = 0; v < piece.length; v++) if (piece[v] === id) vertices[count++] = v;
    const hub = hubOf(cut.points, vertices.subarray(0, count));
    if (!hub) return { hubs: null, why: "a tyre lies too far over" };
    hubs.push(hub);
  }
  const worst = Math.max(...hubs.map((hub) => hub.wobble));
  if (worst > WOBBLE) return { hubs: null, why: `tyres out of round by ${(worst * 1000).toFixed(1)} mm` };
  return { hubs, why: "" };
};

/** Pieces of one mesh that turn as one about a point on a wheel's axle. */
interface Unit {
  wheel: number;
  pieces: number[];
  /** Where it turns, across the axle from the tyre's centre; null for a small part that goes with the rim. */
  at: [number, number] | null;
  /** How far it reaches from there; the largest parts are seated first. */
  size: number;
  kind: Cut["kind"];
}

/**
 * Finds the pieces of a mesh that turn with a wheel. A piece turns when all of it lies inside one
 * wheel and it is part of the tyre, or round about the axle (rims, brake discs, hub caps), or one of
 * a ring of loose parts round the axle (lug nuts, spokes), or a small loose part of the rim (a valve).
 * A lone part off the axle is a caliper, whatever its material says, and stays.
 */
const unitsOf = (cut: Cut, hubs: Hub[]): { piece: Int32Array; pieces: number; units: Unit[] } | null => {
  const { points, index, kind } = cut;
  const count = points.length / 3;
  const top = Math.max(...hubs.map((hub) => hub.centre.y + hub.reach)) + ROOM.out + 0.02;
  const middle = (hubs[0].centre.z + hubs[2].centre.z) / 2;
  const inside = new Uint8Array(count);
  let any = false;
  for (let v = 0; v < count; v++) {
    const y = points[v * 3 + 1];
    if (y > top) continue;
    const x = points[v * 3];
    const z = points[v * 3 + 2];
    const k = (x > 0 ? 0 : 1) + (z > middle ? 0 : 2);
    const { centre, axis, reach, half } = hubs[k];
    const dx = x - centre.x;
    const dy = y - centre.y;
    const dz = z - centre.z;
    const along = dx * axis.x + dy * axis.y + dz * axis.z;
    if (Math.abs(along) > half + ROOM.along || dx * dx + dy * dy + dz * dz - along * along > (reach + ROOM.out) ** 2) continue;
    inside[v] = k + 1;
    any = true;
  }
  if (!any) return null;
  // Tyres were cut up to find the wheels; any other mesh is cut only where it is inside one.
  const { piece, count: pieces } = cut.pieces ?? piecesOf(points, index, inside);
  if (!pieces) return null;

  // The wheel each piece lies in, all of it; -1 for a piece that reaches out of one.
  const wheel = new Int8Array(pieces).fill(-2);
  for (let v = 0; v < count; v++) {
    const p = piece[v];
    if (p >= 0 && wheel[p] !== inside[v] - 1) wheel[p] = wheel[p] === -2 ? inside[v] - 1 : -1;
  }
  const units: Unit[] = [];
  if (kind === "tyre") {
    // Tread blocks and lettering go where the tyre goes.
    hubs.forEach((hub, k) => units.push({ wheel: k, pieces: [...wheel.keys()].filter((p) => wheel[p] === k), at: [0, 0], size: hub.reach, kind }));
    return { piece, pieces, units: units.filter((unit) => unit.pieces.length) };
  }

  // Each piece seen along its axle: its outline, as the farthest point in a fan of directions, and its middle.
  const far = new Float64Array(pieces * FAN).fill(-Infinity);
  const edge = new Float64Array(pieces * FAN * 2);
  const sum = new Float64Array(pieces * 4);
  let frame = -1;
  for (let v = 0; v < count; v++) {
    const p = piece[v];
    if (p < 0 || wheel[p] < 0) continue;
    const { centre, axis } = hubs[wheel[p]];
    if (wheel[p] !== frame) across(axis);
    frame = wheel[p];
    const dx = points[v * 3] - centre.x;
    const dy = points[v * 3 + 1] - centre.y;
    const dz = points[v * 3 + 2] - centre.z;
    const y = dx * up.x + dy * up.y + dz * up.z;
    const z = dx * fore.x + dy * fore.y + dz * fore.z;
    sum[p * 4] += dx * axis.x + dy * axis.y + dz * axis.z;
    sum[p * 4 + 1] += y;
    sum[p * 4 + 2] += z;
    sum[p * 4 + 3]++;
    for (let d = 0, slot = p * FAN; d < FAN; d++, slot++) {
      const reach = y * FAN_COS[d] + z * FAN_SIN[d];
      if (reach <= far[slot]) continue;
      far[slot] = reach;
      edge[slot * 2] = y;
      edge[slot * 2 + 1] = z;
    }
  }
  const loose: number[] = [];
  const small: number[] = [];
  for (let p = 0; p < pieces; p++) {
    if (wheel[p] < 0) continue;
    const circle = circleAround(edge.subarray(p * FAN * 2, (p + 1) * FAN * 2));
    if (Math.hypot(circle.x, circle.y) <= Math.min(ROUND.near, circle.r * ROUND.within)) units.push({ wheel: wheel[p], pieces: [p], at: [circle.x, circle.y], size: circle.r, kind });
    else (kind === "rim" && circle.r <= SMALL ? small : loose).push(p);
  }
  // Rings of loose parts: the same distance out and along, and no side of the axle left empty.
  // The ring turns about the centre of the circle its parts lie on.
  const midY = (p: number) => sum[p * 4 + 1] / sum[p * 4 + 3];
  const midZ = (p: number) => sum[p * 4 + 2] / sum[p * 4 + 3];
  const out = (p: number) => Math.hypot(midY(p), midZ(p));
  const along = (p: number) => sum[p * 4] / sum[p * 4 + 3];
  const ringed = new Set<number>();
  for (const pool of [loose, small]) {
    for (const first of pool) {
      if (ringed.has(first)) continue;
      const ring = pool.filter((p) => !ringed.has(p) && wheel[p] === wheel[first] && Math.abs(out(p) - out(first)) < RING.band && Math.abs(along(p) - along(first)) < RING.band);
      const lopsided = Math.hypot(ring.reduce((y, p) => y + midY(p) / out(p), 0), ring.reduce((z, p) => z + midZ(p) / out(p), 0)) / ring.length;
      if (ring.length < RING.least || lopsided > RING.lopsided) continue;
      const circle = circleThrough(ring.flatMap((p) => [midY(p), midZ(p)]));
      if (Math.hypot(circle.x, circle.y) > ROUND.near) continue;
      units.push({ wheel: wheel[first], pieces: ring, at: [circle.x, circle.y], size: circle.r, kind });
      for (const p of ring) ringed.add(p);
    }
  }
  for (const p of small) if (!ringed.has(p)) units.push({ wheel: wheel[p], pieces: [p], at: null, size: 0, kind });
  return units.length ? { piece, pieces, units } : null;
};

/** What a mesh of the file gives to the wheels. */
interface Share {
  /** The mesh's place among the meshes of the scene. */
  mesh: number;
  /** Its parts that turn, and the seat each turns on. */
  parts: { seat: number; geometry: BufferGeometry }[];
  /** What stays on the car; null when it was all wheel. */
  rest: BufferGeometry | null;
}

/** A point on an axle that parts of a wheel turn about. */
interface Seat {
  hub: Hub;
  centre: Vector3;
}

/** How to give a car wheels that turn; without seats it is left as it came. */
export interface WheelPlan {
  hubs: Hub[];
  seats: Seat[];
  shares: Share[];
  /** Why the wheels stay still, for whoever wonders. */
  why: string;
}

const numbers = (attribute: BufferAttribute | InterleavedBufferAttribute) =>
  attribute instanceof InterleavedBufferAttribute
    ? { array: attribute.data.array, stride: attribute.data.stride, offset: attribute.offset }
    : { array: attribute.array, stride: attribute.itemSize, offset: 0 };

/** Packed files store whole numbers that stand for fractions of the largest: what one step is worth. */
const UNIT: Record<string, number | undefined> = { Int8Array: 1 / 127, Uint8Array: 1 / 255, Int16Array: 1 / 32767, Uint16Array: 1 / 65535 };

/** The vertices of a mesh in the coordinates of the car; null for a packing this does not read. */
const pointsOf = (mesh: Mesh, toCar: Matrix4) => {
  const position = mesh.geometry.getAttribute("position");
  const { array, stride, offset } = numbers(position);
  const unit = position.normalized ? UNIT[array.constructor.name] : 1;
  if (!unit) return null;
  const floor = position.normalized ? -1 : -Infinity;
  const e = toCar.elements;
  const points = new Float32Array(position.count * 3);
  for (let v = 0, at = offset; v < position.count; v++, at += stride) {
    const x = Math.max(array[at] * unit, floor);
    const y = Math.max(array[at + 1] * unit, floor);
    const z = Math.max(array[at + 2] * unit, floor);
    points[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    points[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    points[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  return points;
};

/** The corners of the triangles that go to one seat (or, with -1, stay behind), three vertices each. */
const cornersOf = (index: ArrayLike<number>, seats: Int16Array, seat: number) => {
  let count = 0;
  for (let t = 0; t < seats.length; t++) if (seats[t] === seat) count++;
  const corners = new Uint32Array(count * 3);
  for (let t = 0, at = 0; t < seats.length; t++) {
    if (seats[t] !== seat) continue;
    corners[at++] = index[t * 3];
    corners[at++] = index[t * 3 + 1];
    corners[at++] = index[t * 3 + 2];
  }
  return corners;
};

/** A geometry of its own from some triangles of another: the same numbers, normals included, only fewer. */
const excerpt = (from: BufferGeometry, corners: Uint32Array) => {
  const slot = new Int32Array(from.getAttribute("position").count).fill(-1);
  const taken = new Uint32Array(Math.min(slot.length, corners.length));
  let count = 0;
  for (let i = 0; i < corners.length; i++) {
    const v = corners[i];
    if (slot[v] < 0) taken[(slot[v] = count++)] = v;
    corners[i] = slot[v];
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(count > 65535 ? corners : Uint16Array.from(corners), 1));
  for (const [name, attribute] of Object.entries(from.attributes)) {
    const { array, stride, offset } = numbers(attribute);
    const size = attribute.itemSize;
    const copy = new (array.constructor as new (length: number) => TypedArray)(count * size);
    for (let i = 0, to = 0; i < count; i++) for (let part = 0, at = offset + taken[i] * stride; part < size; part++) copy[to++] = array[at + part];
    geometry.setAttribute(name, new BufferAttribute(copy, size, attribute.normalized));
  }
  return geometry;
};

/**
 * What is left of a geometry once the wheels are out of it: the same vertices with fewer triangles.
 * Nothing is copied, so on the graphics card the two share one set of vertices; they are freed together.
 */
const remainder = (from: BufferGeometry, corners: Uint32Array) => {
  if (!corners.length) return null;
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(corners, 1));
  for (const [name, attribute] of Object.entries(from.attributes)) geometry.setAttribute(name, attribute);
  geometry.boundingBox = from.boundingBox?.clone() ?? null;
  geometry.boundingSphere = from.boundingSphere?.clone() ?? null;
  return geometry;
};

const meshesOf = (tree: Object3D) => {
  const meshes: Mesh[] = [];
  tree.traverse((object) => object instanceof Mesh && meshes.push(object));
  return meshes;
};

/** Works out, from the scene of a file, which parts of it are wheels and where they turn. */
export const planWheels = (scene: Object3D): WheelPlan => {
  scene.updateWorldMatrix(true, true);
  const toScene = scene.matrixWorld.clone().invert();
  const meshes = meshesOf(scene);
  const toCar = new Matrix4();
  const cutOf = (mesh: Mesh, kind: Cut["kind"]): Cut | null => {
    const index = mesh.geometry.getIndex();
    // Plain triangle lists only, which is all tools/models.mjs writes.
    if (!index || Object.keys(mesh.geometry.morphAttributes).length) return null;
    const points = pointsOf(mesh, toCar.multiplyMatrices(toScene, mesh.matrixWorld));
    return points && { points, index: index.array, kind };
  };
  const kinds = meshes.map((mesh) => {
    const role = roleOf(mesh);
    return FIXED.test(role) ? null : TYRE.test(role) ? "tyre" : RIM.test(role) ? "rim" : "other";
  });
  const tyres = new Map<number, Cut>();
  meshes.forEach((mesh, at) => {
    const cut = kinds[at] === "tyre" && cutOf(mesh, "tyre");
    if (cut) tyres.set(at, cut);
  });
  const { hubs, why } = hubsOf([...tyres.values()]);
  if (!hubs) return { hubs: [], seats: [], shares: [], why };

  // Most of a car is nowhere near a wheel: whole meshes are passed over by the box around them.
  const near = hubs.map((hub) => new Box3().setFromCenterAndSize(hub.centre, new Vector3(hub.half, hub.reach, hub.reach).addScalar(0.1).multiplyScalar(2)));
  const box = new Box3();
  const found: { mesh: number; cut: Cut; piece: Int32Array; pieces: number; units: Unit[] }[] = [];
  meshes.forEach((mesh, at) => {
    const kind = kinds[at];
    if (!kind) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    box.copy(mesh.geometry.boundingBox as Box3).applyMatrix4(toCar.multiplyMatrices(toScene, mesh.matrixWorld));
    if (!near.some((wheel) => wheel.intersectsBox(box))) return;
    const cut = tyres.get(at) ?? cutOf(mesh, kind);
    const turning = cut && unitsOf(cut, hubs);
    if (turning) found.push({ mesh: at, cut, ...turning });
  });

  // Seats: the tyre's own first, then one for each centre the round parts turn out to have, largest part first.
  const seats: (Seat & { wheel: number; y: number; z: number })[] = hubs.map((hub, wheel) => ({ hub, centre: hub.centre, wheel, y: 0, z: 0 }));
  const seatOf = new Map<Unit, number>();
  // Valves and bolts go with the largest part of the rim; failing a rim with the largest part that is no tyre, failing that with the tyre.
  const rank = { tyre: 0, other: 1, rim: 2 };
  const lead = hubs.map((_, wheel) => ({ seat: wheel, kind: "tyre" as Cut["kind"] }));
  for (const unit of found.flatMap((share) => share.units).sort((a, b) => b.size - a.size)) {
    if (!unit.at) continue;
    const [y, z] = unit.at;
    let seat = seats.findIndex((other) => other.wheel === unit.wheel && Math.hypot(other.y - y, other.z - z) <= ROUND.same);
    if (seat < 0) {
      const hub = hubs[unit.wheel];
      across(hub.axis);
      seat = seats.push({ hub, centre: hub.centre.clone().addScaledVector(up, y).addScaledVector(fore, z), wheel: unit.wheel, y, z }) - 1;
    }
    seatOf.set(unit, seat);
    if (rank[unit.kind] > rank[lead[unit.wheel].kind]) lead[unit.wheel] = { seat, kind: unit.kind };
  }

  const shares = found.map(({ mesh, cut, piece, pieces, units }) => {
    const seatOfPiece = new Int16Array(pieces).fill(-1);
    for (const unit of units) for (const p of unit.pieces) seatOfPiece[p] = seatOf.get(unit) ?? lead[unit.wheel].seat;
    const seatOfTriangle = new Int16Array(cut.index.length / 3).fill(-1);
    for (let t = 0; t < seatOfTriangle.length; t++) {
      const p = piece[cut.index[t * 3]];
      if (p >= 0) seatOfTriangle[t] = seatOfPiece[p];
    }
    const from = meshes[mesh].geometry;
    const parts = [...new Set(seatOfTriangle)].filter((seat) => seat >= 0).map((seat) => ({ seat, geometry: excerpt(from, cornersOf(cut.index, seatOfTriangle, seat)) }));
    return { mesh, parts, rest: remainder(from, cornersOf(cut.index, seatOfTriangle, -1)) };
  });
  return { hubs, seats: seats.map(({ hub, centre }) => ({ hub, centre })), shares, why };
};

const steering = new Quaternion();

/** Parts of a wheel of a car on stage that turn about one point of its axle. A wheel has one or a few of these. */
export class Wheel extends Group {
  readonly hub: Hub;
  /** Radians rolled forwards from the way the wheel stands in the file. */
  turned = 0;

  constructor({ hub, centre }: Seat) {
    super();
    this.hub = hub;
    this.position.copy(centre);
  }

  /** Turns the wheel to an angle, forwards is positive, and steers it: positive is to the left. */
  roll(angle: number, steer = 0) {
    this.turned = angle;
    this.quaternion.setFromAxisAngle(this.hub.axis, angle);
    if (steer) this.quaternion.premultiply(steering.setFromAxisAngle(this.up, steer));
  }
}

// One plan per file, however often the car comes on stage. It goes when the file is dropped from memory.
const plans = new WeakMap<Object3D, WheelPlan>();

/**
 * Hangs the wheel parts of a car on their axles. `scene` is the scene of the file and `root` a copy
 * of it that wears its own materials; the wheel parts keep those materials, so colours, lamps and
 * clicks go on working. The new geometries are shared by every copy of the car, like the file's own.
 */
export const fitWheels = (scene: Object3D, root: Object3D) => {
  let plan = plans.get(scene);
  if (!plan) plans.set(scene, (plan = planWheels(scene)));
  if (!plan.shares.length) return;
  const wheels = plan.seats.map((seat) => new Wheel(seat));
  const meshes = meshesOf(root);
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const place = new Matrix4();
  const back = new Matrix4();
  for (const share of plan.shares) {
    const mesh = meshes[share.mesh];
    for (const { seat, geometry } of share.parts) {
      const part = new Mesh(geometry, mesh.material);
      part.name = mesh.name;
      // Where the mesh was, seen from the seat.
      place.multiplyMatrices(toRoot, mesh.matrixWorld).premultiply(back.makeTranslation(-wheels[seat].position.x, -wheels[seat].position.y, -wheels[seat].position.z));
      place.decompose(part.position, part.quaternion, part.scale);
      wheels[seat].add(part);
    }
    if (share.rest) mesh.geometry = share.rest;
    else mesh.removeFromParent();
  }
  root.add(...wheels.filter((wheel) => wheel.children.length));
};

/** The turning parts of a car on stage; none for a car that was left as it came. */
export const wheelsOf = (car: Object3D) => {
  const wheels: Wheel[] = [];
  car.traverse((object) => object instanceof Wheel && wheels.push(object));
  return wheels;
};

/** Rolls the wheels of a car on stage to where they stand after `metres` driven forwards from its place on the turntable. The front ones also steer. */
export const rollWheels = (wheels: Wheel[], metres: number, steer = 0) => {
  for (const wheel of wheels) wheel.roll(metres / wheel.hub.radius, wheel.hub.centre.z > 0 ? steer : 0);
};
