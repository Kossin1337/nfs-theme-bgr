// Turns downloaded car models into showroom files.
//   node tools/models.mjs <folder with source .glb files> [ids...]
import { readFile, writeFile } from "node:fs/promises";
import { join as path } from "node:path";
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { compactPrimitive, dedup, dequantize, flatten, getBounds, join, meshopt, prune, textureCompress, transformMesh, unpartition, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { MODELS } from "./models.config.mjs";

const [SRC, ...only] = process.argv.slice(2);
const OUT = process.env.OUT ?? "public/models";
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

/** Base look per role. The site recolours these by name, see GlbCar.tsx. */
const ROLES = {
  paint: ["#9a9a9a", 0.35, 0.3], rim: ["#b8bcc2", 0.95, 0.28], caliper: ["#c01818", 0.1, 0.4], glass: ["#07090b", 0, 0.05, 0.62],
  headlight: ["#ffffff", 0, 0.2], taillight: ["#b00008", 0, 0.15], indicator: ["#d97a10", 0, 0.2], lens: ["#dfe8ee", 0, 0.03, 0.18],
  black: ["#0b0b0c", 0, 0.45], gloss: ["#050506", 0, 0.12], tire: ["#0d0d0e", 0, 0.88], chrome: ["#dfe2e5", 1, 0.12], metal: ["#8c9094", 0.95, 0.4],
  darkmetal: ["#2c2e31", 0.8, 0.45], interior: ["#121213", 0, 0.75], leather: ["#3a2a20", 0, 0.65],
};
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

const matches = (key, name, index) => (key instanceof RegExp ? key.test(name) : key === index || key === name);

/** Splits a primitive that keeps its colours in a flat texture into one per role: [colour, tolerance, role, optional UV box]. */
const splitByTexture = async (doc, material, rules, roleMaterial) => {
  const size = 512;
  const texture = material.getBaseColorTexture();
  const px = await sharp(texture.getImage()).removeAlpha().resize(size, size, { fit: "fill", kernel: "nearest" }).raw().toBuffer();
  const near = rules.map(([color, tol, role, box]) => [[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), tol, role, box]);
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMaterial() !== material) continue;
      const uv = prim.getAttribute("TEXCOORD_0"), index = prim.getIndices().getArray();
      const groups = new Map();
      for (let t = 0; t < index.length; t += 3) {
        let u = 0, v = 0;
        for (let k = 0; k < 3; k++) { const e = uv.getElement(index[t + k], [0, 0]); u += e[0] / 3; v += e[1] / 3; }
        const wrap = (x) => Math.min(size - 1, Math.floor((x - Math.floor(x)) * size));
        const at = (wrap(v) * size + wrap(u)) * 3;
        const hit = near.find(([c, tol, , box]) => (!box || (u % 1 >= box[0] && v % 1 >= box[1] && u % 1 <= box[2] && v % 1 <= box[3])) && Math.hypot(px[at] - c[0], px[at + 1] - c[1], px[at + 2] - c[2]) < tol);
        const role = hit?.[2] ?? "";
        if (!groups.has(role)) groups.set(role, []);
        groups.get(role).push(index[t], index[t + 1], index[t + 2]);
      }
      const buffer = doc.getRoot().listBuffers()[0];
      for (const [role, tris] of groups) {
        if (role === "drop") continue;
        const part = prim.clone().setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(tris)).setBuffer(buffer));
        if (role) part.setMaterial(roleMaterial(role));
        mesh.addPrimitive(part);
      }
      mesh.removePrimitive(prim);
    }
};

/** For every corner of a primitive, a number shared by all corners on the same spot. */
const spotsOf = (prim) => {
  const index = prim.getIndices().getArray(), P = prim.getAttribute("POSITION").getArray();
  const seen = new Map(), spot = new Uint32Array(index.length);
  for (let c = 0; c < index.length; c++) {
    const v = index[c] * 3, key = `${Math.round(P[v] * 2e4)},${Math.round(P[v + 1] * 2e4)},${Math.round(P[v + 2] * 2e4)}`;
    if (!seen.has(key)) seen.set(key, index[c]);
    spot[c] = seen.get(key);
  }
  return spot;
};

/**
 * Fresh normals from the shape itself: faces that meet at less than `degrees` shade as one
 * surface. Many downloads carry coarse or broken normals, which show as blotches in glossy paint.
 */
const creaseNormals = (doc, prim, degrees, relax = 0) => {
  const index = prim.getIndices().getArray(), P = prim.getAttribute("POSITION").getArray();
  const corners = index.length, limit = Math.cos((degrees * Math.PI) / 180), spot = spotsOf(prim);
  const groups = new Map();
  for (let c = 0; c < corners; c++) {
    if (!groups.has(spot[c])) groups.set(spot[c], []);
    groups.get(spot[c]).push(c);
  }
  // Each corner's face normal, weighted by the corner's angle so thin triangles don't tilt the result.
  const face = new Float32Array(corners * 3), weight = new Float32Array(corners);
  const at = (c) => [P[index[c] * 3], P[index[c] * 3 + 1], P[index[c] * 3 + 2]];
  for (let t = 0; t < corners; t += 3) {
    const p = [at(t), at(t + 1), at(t + 2)];
    const edge = (a, b) => [p[b][0] - p[a][0], p[b][1] - p[a][1], p[b][2] - p[a][2]];
    const [u, v] = [edge(0, 1), edge(0, 2)];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], area = Math.hypot(...n);
    for (let k = 0; k < 3; k++) {
      const a = edge(k, (k + 1) % 3), b = edge(k, (k + 2) % 3);
      weight[t + k] = area ? Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1)))) : 0;
      for (let axis = 0; axis < 3; axis++) face[(t + k) * 3 + axis] = area ? n[axis] / area : 0;
    }
  }
  const normal = new Float32Array(corners * 3);
  for (const group of groups.values())
    for (const c of group) {
      let x = 0, y = 0, z = 0;
      for (const o of group) {
        if (face[c * 3] * face[o * 3] + face[c * 3 + 1] * face[o * 3 + 1] + face[c * 3 + 2] * face[o * 3 + 2] < limit) continue;
        x += face[o * 3] * weight[o]; y += face[o * 3 + 1] * weight[o]; z += face[o * 3 + 2] * weight[o];
      }
      const length = Math.hypot(x, y, z);
      normal.set(length ? [x / length, y / length, z / length] : [face[c * 3], face[c * 3 + 1], face[c * 3 + 2]], c * 3);
    }
  // Lumpy bodywork (decimated scans): let each normal lean towards its neighbours a few times.
  // The shape stays, the reflections calm down, and creases keep out of it.
  if (relax) {
    const ids = new Map(), id = new Uint32Array(corners);
    for (let c = 0; c < corners; c++) {
      const key = `${spot[c]},${Math.round(normal[c * 3] * 500)},${Math.round(normal[c * 3 + 1] * 500)},${Math.round(normal[c * 3 + 2] * 500)}`;
      id[c] = ids.get(key) ?? (ids.set(key, ids.size), ids.size - 1);
    }
    let now = new Float32Array(ids.size * 3);
    for (let c = 0; c < corners; c++) for (let k = 0; k < 3; k++) now[id[c] * 3 + k] = normal[c * 3 + k];
    for (let round = 0; round < relax; round++) {
      const next = Float32Array.from(now);
      for (let t = 0; t < corners; t += 3)
        for (let k = 0; k < 3; k++) {
          const a = id[t + k] * 3, b = id[t + ((k + 1) % 3)] * 3;
          if (now[a] * now[b] + now[a + 1] * now[b + 1] + now[a + 2] * now[b + 2] < limit) continue;
          for (let axis = 0; axis < 3; axis++) { next[a + axis] += now[b + axis]; next[b + axis] += now[a + axis]; }
        }
      for (let v = 0; v < next.length; v += 3) { const length = Math.hypot(next[v], next[v + 1], next[v + 2]) || 1; next[v] /= length; next[v + 1] /= length; next[v + 2] /= length; }
      now = next;
    }
    for (let c = 0; c < corners; c++) for (let k = 0; k < 3; k++) normal[c * 3 + k] = now[id[c] * 3 + k];
  }
  // One vertex per corner for now; weld() merges the equal ones again.
  const buffer = doc.getRoot().listBuffers()[0];
  for (const name of prim.listSemantics()) {
    if (name === "NORMAL") continue;
    const from = prim.getAttribute(name), size = from.getElementSize(), old = from.getArray(), array = new old.constructor(corners * size);
    for (let c = 0; c < corners; c++) for (let k = 0; k < size; k++) array[c * size + k] = old[index[c] * size + k];
    prim.setAttribute(name, doc.createAccessor().setType(from.getType()).setNormalized(from.getNormalized()).setArray(array).setBuffer(buffer));
  }
  prim.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(normal).setBuffer(buffer));
  prim.getIndices().setArray(Uint32Array.from({ length: corners }, (_, c) => c));
};

/**
 * How far a simplified surface may stray, in metres, and the share of triangles that must stay.
 * Paint and glass carry the reflections, so they are touched last and least; what sits behind
 * tinted glass goes first.
 */
const DETAIL = [
  [/^(interior|leather)/, 0.012, 0.1],
  [/^(?!paint$|glass$)/, 0.003, 0.3],
  [/./, 0.0006, 0.4],
];
const triangles = (prims) => prims.reduce((n, p) => n + p.getIndices().getCount() / 3, 0);

/**
 * Sources that were stored with coarse position rounding come with thousands of triangles
 * squashed to a line or a point, and with several vertices on one spot whose normals differ by a hair.
 * The squashed triangles go, and vertices on one spot (a cell of `grid` metres) that agree within `angle`
 * degrees (and on their texture coordinates) become one, with the mean normal. Nothing visible changes; the file shrinks and
 * the simplifier is left with a clean surface.
 */
const mend = (doc, prim, angle, grid = 0.00005) => {
  const N = prim.getAttribute("NORMAL"), U = prim.getAttribute("TEXCOORD_0");
  if (!N || prim.getMode() !== 4) return;
  const index = prim.getIndices().getArray(), normal = N.getArray(), uv = U?.getArray(), limit = Math.cos((angle * Math.PI) / 180);
  const P = prim.getAttribute("POSITION").getArray(), cells = new Map(), spot = new Uint32Array(index.length);
  for (let c = 0; c < index.length; c++) {
    const v = index[c] * 3, key = `${Math.round(P[v] / grid)},${Math.round(P[v + 1] / grid)},${Math.round(P[v + 2] / grid)}`;
    spot[c] = cells.get(key) ?? cells.set(key, index[c]).get(key);
  }
  const groups = new Map(), slot = new Map(), kept = [], mean = [], from = [], place = [];
  for (let c = 0; c < index.length; c += 3) {
    if (spot[c] === spot[c + 1] || spot[c + 1] === spot[c + 2] || spot[c] === spot[c + 2]) continue;
    for (let k = c; k < c + 3; k++) {
      const v = index[k];
      if (!slot.has(v)) {
        const group = groups.get(spot[k]) ?? groups.set(spot[k], []).get(spot[k]);
        let found = group.find((g) => {
          const m = mean[g], f = from[g];
          const dot = (m[0] * normal[v * 3] + m[1] * normal[v * 3 + 1] + m[2] * normal[v * 3 + 2]) / (Math.hypot(m[0], m[1], m[2]) || 1);
          return dot >= limit && (!uv || (Math.abs(uv[v * 2] - uv[f * 2]) < 1e-4 && Math.abs(uv[v * 2 + 1] - uv[f * 2 + 1]) < 1e-4));
        });
        if (found === undefined) { found = mean.length; group.push(found); mean.push([0, 0, 0]); from.push(v); place.push(spot[k]); }
        for (let axis = 0; axis < 3; axis++) mean[found][axis] += normal[v * 3 + axis];
        slot.set(v, found);
      }
      kept.push(slot.get(v));
    }
  }
  if (kept.length === index.length && from.length === N.getCount()) return;
  const buffer = doc.getRoot().listBuffers()[0];
  for (const name of prim.listSemantics()) {
    const was = prim.getAttribute(name), size = was.getElementSize(), old = was.getArray(), array = new old.constructor(from.length * size);
    // Positions come from the first vertex on the spot, so that neighbours on one spot stay closed.
    for (let v = 0; v < from.length; v++) for (let k = 0; k < size; k++) array[v * size + k] = old[(name === "POSITION" ? place[v] : from[v]) * size + k];
    if (name === "NORMAL") for (let v = 0; v < from.length; v++) { const m = mean[v], length = Math.hypot(m[0], m[1], m[2]) || 1; for (let k = 0; k < 3; k++) array[v * 3 + k] = m[k] / length; }
    prim.setAttribute(name, doc.createAccessor().setType(was.getType()).setNormalized(was.getNormalized()).setArray(array).setBuffer(buffer));
  }
  prim.getIndices().setArray(new Uint32Array(kept));
};

/**
 * Brings a car down to `target` triangles, taking them where they are missed least.
 * Primitives in `loose` get new normals afterwards, so their old ones need not hold the
 * simplifier back; plain parts that barely shrink otherwise (tessellated CAD patches) join them.
 */
const reduce = (prims, target, loose, first = [], crease = new Map()) => {
  const rest = new Set(prims);
  // `detail` in a recipe: extra stages that run before the usual three, e.g. wheels of CAD-heavy sources.
  // A fourth value is a crease angle: those parts are simplified by shape alone and get fresh normals at that angle
  // (tyre treads: a wide angle keeps the block edges and stops every tiny facet from costing its own vertices).
  for (const [names, error, least, angle] of [...first, ...DETAIL]) {
    const group = [...rest].filter((p) => names.test(p.getMaterial().getName()));
    if (angle) for (const p of group) { loose.add(p); crease.set(p, angle); }
    for (const p of group) rest.delete(p);
    const all = triangles(prims), size = triangles(group);
    if (all <= target || !size) continue;
    const keep = Math.max(least, 1 - (all - target) / size);
    for (const prim of group) {
      const index = new Uint32Array(prim.getIndices().getArray()), position = prim.getAttribute("POSITION").getArray();
      const goal = Math.floor((index.length / 3) * keep) * 3, flags = ["ErrorAbsolute", "Prune"];
      // Normals take part, so creases and panel edges survive.
      let next = loose.has(prim) ? index : MeshoptSimplifier.simplifyWithAttributes(index, position, 3, prim.getAttribute("NORMAL").getArray(), 3, [0.5, 0.5, 0.5], null, goal, error, flags)[0];
      if (next.length > goal * 1.3 && (loose.has(prim) || (!prim.getAttribute("TEXCOORD_0") && names !== DETAIL.at(-1)[0]))) {
        loose.add(prim);
        const welded = spotsOf(prim);
        // The simplifier looks at every vertex in the array, used or not: copies left on the same spot still
        // count as seams and lock a flat-shaded mesh completely. So hand it one vertex per spot, then map back.
        const slot = new Map(), first = [];
        const packed = Uint32Array.from(welded, (v) => slot.get(v) ?? (slot.set(v, first.length), first.push(v) - 1));
        const spots = new Float32Array(first.length * 3);
        first.forEach((v, i) => spots.set(position.subarray(v * 3, v * 3 + 3), i * 3));
        next = MeshoptSimplifier.simplify(packed, spots, 3, goal, error, flags)[0].map((i) => first[i]);
        // Welding can also leave edges shared by three faces, which are never collapsed: keep the mesh as it came if that went further.
        const [plain] = MeshoptSimplifier.simplify(index, position, 3, goal, error, flags);
        if (plain.length < next.length) next = plain;
        // Seats and dashboards built from thousands of loose patches: merge what is close, nobody sees it up close.
        if (next.length > goal * 1.3 && names === DETAIL[0][0]) [next] = MeshoptSimplifier.simplifySloppy(welded, position, 3, null, goal, error);
      }
      if (process.env.DEBUG) console.log("  ", prim.getMaterial().getName().padEnd(20), index.length / 3, ">", next.length / 3, "goal", goal / 3, loose.has(prim) ? "by shape" : "with normals", "verts", prim.getAttribute("POSITION").getCount()); // debugging aid
      prim.getIndices().setArray(next);
      compactPrimitive(prim);
    }
  }
};

/**
 * Many downloads are posed with the front wheels turned. Finds how far each front tyre is turned
 * (straight is where it is narrowest) and turns it back about the hub, together with every loose
 * piece of the other wheel parts that sits inside the wheel. Pieces that reach out of it stay.
 */
const straighten = (prims, [tyres, parts]) => {
  const named = (names) => prims.filter((prim) => names?.test(prim.getMaterial().getName()));
  for (const side of [-1, 1]) {
    const front = (P, v) => P[v] * side > 0 && P[v + 2] > 0;
    const points = [];
    for (const prim of named(tyres)) { const P = prim.getAttribute("POSITION").getArray(); for (let v = 0; v < P.length; v += 3) if (front(P, v)) points.push(P[v], P[v + 1], P[v + 2]); }
    const range = (axis, turn = 0) => {
      let low = Infinity, high = -Infinity;
      for (let v = 0; v < points.length; v += 3) { const at = axis === 1 ? points[v + 1] : Math.cos(turn) * points[v] + Math.sin(turn) * points[v + 2]; low = Math.min(low, at); high = Math.max(high, at); }
      return [low, high];
    };
    const [x, y, z] = [range(0), range(1), range(0, Math.PI / 2)];
    let turn = 0;
    for (let degrees = -40; degrees <= 40; degrees += 0.25) { const [low, high] = range(0, (degrees * Math.PI) / 180), [a, b] = range(0, turn); if (high - low < b - a) turn = (degrees * Math.PI) / 180; }
    if (!turn) continue;
    const centre = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2], [low, high] = range(0, turn);
    const reach = Math.hypot((y[1] - y[0]) / 2, (high - low) / 2) + 0.01, cos = Math.cos(turn), sin = Math.sin(turn);
    for (const prim of [...named(tyres), ...named(parts)]) {
      const P = prim.getAttribute("POSITION").getArray(), N = prim.getAttribute("NORMAL").getArray(), index = prim.getIndices().getArray();
      // Vertices joined by triangles form a piece; a piece turns only if all of it is inside the wheel.
      const piece = Uint32Array.from({ length: P.length / 3 }, (_, v) => v);
      const of = (v) => { while (piece[v] !== v) v = piece[v] = piece[piece[v]]; return v; };
      for (let t = 0; t < index.length; t += 3) { piece[of(index[t + 1])] = of(index[t]); piece[of(index[t + 2])] = of(index[t]); }
      const outside = new Set();
      for (let v = 0; v < P.length; v += 3) if (!front(P, v) || P[v + 1] > y[1] + 0.01 || Math.hypot(P[v] - centre[0], P[v + 2] - centre[1]) > reach) outside.add(of(v / 3));
      for (let v = 0; v < P.length; v += 3) {
        if (outside.has(of(v / 3))) continue;
        const dx = P[v] - centre[0], dz = P[v + 2] - centre[1];
        P[v] = centre[0] + cos * dx + sin * dz; P[v + 2] = centre[1] - sin * dx + cos * dz;
        [N[v], N[v + 2]] = [cos * N[v] + sin * N[v + 2], -sin * N[v] + cos * N[v + 2]];
      }
    }
  }
};

const rotation = (deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const mul = (a, b) => { const r = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };

const determinant = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);

for (const [id, cfg] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  const doc = await io.readBinary(new Uint8Array(await readFile(path(SRC, cfg.file))));
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  const root = doc.getRoot();
  for (const a of root.listAnimations()) a.dispose();
  for (const s of root.listSkins()) s.dispose();
  for (const c of root.listCameras()) c.dispose();
  await doc.transform(dequantize());
  const materials = root.listMaterials();
  const kept = new Map();
  const lamps = new Map();
  const roleMaterial = (role) => {
    // "paint", or "paint:#rrggbb" for a fixed colour of its own.
    if (!kept.has(role)) {
      const [name, color] = role.split(":");
      const [base, metal, rough, alpha = 1] = ROLES[name];
      const m = doc.createMaterial(color ? `${name}-${color.slice(1)}` : name).setBaseColorFactor([...hex(color ?? base), alpha]).setMetallicFactor(metal).setRoughnessFactor(rough);
      if (alpha < 1) m.setAlphaMode("BLEND");
      kept.set(role, m);
    }
    return kept.get(role);
  };
  for (const [i, m] of materials.entries()) if (cfg.split?.[i]) await splitByTexture(doc, m, cfg.split[i], roleMaterial);
  for (const node of root.listNodes()) if (cfg.dropNodes?.test(node.getName())) node.setMesh(null);
  for (const mesh of root.listMeshes()) {
    // A rule may name the part of the car it holds for: [material, role, node names], tested on the path "group/…/part".
    const where = [];
    for (let node = mesh.listParents().find((parent) => parent.propertyType === "Node"); node; node = node.getParentNode()) where.unshift(node.getName());
    for (const prim of mesh.listPrimitives()) {
      const i = materials.indexOf(prim.getMaterial());
      const role = i < 0 ? undefined : cfg.roles.find(([key, , node]) => matches(key, materials[i].getName(), i) && (!node || node.test(where.join("/"))))?.[1];
      if (role === "drop" || (prim.getMode() !== 4)) { mesh.removePrimitive(prim); continue; }
      // "lamps": a lamp unit the artist painted as one picture. It keeps its look; the site lights it with that picture,
      // or, as "lamps:glow", with the artist's own picture of what glows.
      if (role === "lamps" || role === "lamps:glow") { lamps.set(materials[i], role.replace(":", "-")); continue; }
      if (role && role !== "keep") {
        const m = roleMaterial(role);
        if (materials[i].getDoubleSided()) m.setDoubleSided(true); // some parts are modelled inside out
        prim.setMaterial(m);
      }
    }
  }
  // "lamps", "lamps-2", …; "lamps-glow", "lamps-glow-2", …
  for (const kind of new Set(lamps.values())) [...lamps].filter(([, name]) => name === kind).forEach(([m], n) => m.setName(n ? `${kind}-${n + 1}` : kind));
  for (const e of root.listExtensionsUsed()) e.dispose();
  for (const m of root.listMaterials()) {
    if (!m.getName()) m.setName("part");
    // `look` in a recipe: { name: ["#rrggbb", metalness, roughness] } for a part that keeps its own name
    // but came with a wrong or placeholder finish (teal mirrors, lamps that glow on their own).
    const look = cfg.look?.[m.getName()];
    if (look) m.setBaseColorFactor([...hex(look[0]), m.getBaseColorFactor()[3]]).setMetallicFactor(look[1]).setRoughnessFactor(look[2]).setEmissiveFactor([0, 0, 0]);
    if (m.getAlphaMode() === "BLEND" && !["glass", "lens"].includes(m.getName())) m.setAlphaMode(m.getBaseColorTexture() ? "MASK" : "OPAQUE").setAlphaCutoff(0.5);
    m.setOcclusionTexture(null);
  }
  for (const mesh of root.listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const m = prim.getMaterial();
      const textured = m && [m.getBaseColorTexture(), m.getNormalTexture(), m.getMetallicRoughnessTexture(), m.getEmissiveTexture()].some(Boolean);
      for (const name of prim.listSemantics()) if (!/^(POSITION|NORMAL)$/.test(name) && !(textured && name === "TEXCOORD_0")) prim.setAttribute(name, null);
    }
  await doc.transform(prune(), flatten());
  // Bake: front towards +Z, real length in metres, centred, wheels on y = 0.
  const scene = root.listScenes()[0];
  const raw = getBounds(scene);
  const sideways = raw.max[0] - raw.min[0] > raw.max[2] - raw.min[2];
  const spin = rotation((sideways ? 90 : 0) + (cfg.flip ? 180 : 0) + (cfg.yaw ?? 0)); // yaw: degrees a model sits askew in its file
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const own = mesh.clone();
    for (const p of own.listPrimitives()) { own.removePrimitive(p); const q = p.clone(); for (const s of p.listSemantics()) q.setAttribute(s, p.getAttribute(s).clone()); if (p.getIndices()) q.setIndices(p.getIndices().clone()); own.addPrimitive(q); }
    const world = mul(spin, node.getWorldMatrix());
    transformMesh(own, world);
    if (determinant(world) < 0) for (const p of own.listPrimitives()) p.getIndices().setArray(p.getIndices().getArray().slice().reverse()); // mirrored parts

    node.setMesh(own).setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  await doc.transform(prune());
  let { min, max } = getBounds(scene);
  const k = cfg.length / 1000 / (max[2] - min[2]);
  const place = [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, (-k * (min[0] + max[0])) / 2, -k * min[1], (-k * (min[2] + max[2])) / 2, 1];
  for (const mesh of root.listMeshes()) transformMesh(mesh, place);
  // Cut out leftovers inside the given boxes (metres, after placing), never the bodywork.
  for (const [low, high] of cfg.dropBoxes ?? [])
    for (const prim of root.listMeshes().flatMap((mesh) => mesh.listPrimitives())) {
      if (prim.getMaterial()?.getName() === "paint") continue;
      const position = prim.getAttribute("POSITION"), index = prim.getIndices().getArray(), rest = [];
      const inside = (i) => position.getElement(i, []).every((v, axis) => v >= low[axis] && v <= high[axis]);
      for (let t = 0; t < index.length; t += 3) if (![0, 1, 2].every((n) => inside(index[t + n]))) rest.push(index[t], index[t + 1], index[t + 2]);
      if (rest.length < index.length) prim.getIndices().setArray(new Uint32Array(rest));
    }
  // Some cars use one material for every coloured lamp. A red one ahead of the middle is a turn signal.
  for (const mesh of root.listMeshes())
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMaterial()?.getName() !== "taillight") continue;
      const position = prim.getAttribute("POSITION"), index = prim.getIndices().getArray(), rear = [], front = [];
      for (let t = 0; t < index.length; t += 3) (position.getElement(index[t], [])[2] > 0 ? front : rear).push(index[t], index[t + 1], index[t + 2]);
      if (!front.length) continue;
      const signal = prim.clone().setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(front)).setBuffer(root.listBuffers()[0]));
      mesh.addPrimitive(signal.setMaterial(roleMaterial("indicator")));
      prim.setIndices(prim.getIndices().clone().setArray(new Uint32Array(rear)));
    }
  ({ min, max } = getBounds(scene));
  await doc.transform(dedup(), weld(), join({ keepNamed: false }));
  const prims = () => root.listMeshes().flatMap((m) => m.listPrimitives());
  const before = triangles(prims());
  if (cfg.mend) for (const prim of prims()) mend(doc, prim, ...[cfg.mend].flat()); // mend: degrees or [degrees, cell in metres]
  if (cfg.straighten) straighten(prims(), cfg.straighten);
  const loose = new Set(cfg.smooth ? prims().filter((prim) => (cfg.smoothAlso ?? /^paint$/).test(prim.getMaterial().getName())) : []);
  const crease = new Map();
  reduce(prims(), cfg.triangles ?? 150000, loose, cfg.detail, crease);
  for (const prim of loose) creaseNormals(doc, prim, crease.get(prim) ?? cfg.smooth ?? 40, prim.getMaterial().getName() === "paint" ? cfg.relax : 0);
  await doc.transform(weld());
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [cfg.texture ?? 1024, cfg.texture ?? 1024], quality: 84 }), prune(), unpartition());
  // Paint and glass mirror the studio lights, and with one byte per normal those reflections wobble.
  // They get 12 bits; one byte is plenty for everything else and keeps the download small.
  for (const prim of prims()) {
    if (/^(paint|glass)$/.test(prim.getMaterial().getName())) continue;
    const normal = prim.getAttribute("NORMAL");
    prim.setAttribute("NORMAL", normal.clone().setArray(Int8Array.from(normal.getArray(), (v) => Math.round(v * 127))).setNormalized(true));
  }
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: "medium", quantizeNormal: 12 }));
  root.getAsset().extras = { source: cfg.source, note: "Modified: resized, simplified, recoloured, number plates and props removed." };
  const bytes = await io.writeBinary(doc);
  await writeFile(path(OUT, `${id}.glb`), bytes);
  console.log(id.padEnd(26), `${(max[0] - min[0]).toFixed(2)}w ${(max[1] - min[1]).toFixed(2)}h ${(max[2] - min[2]).toFixed(2)}l`, `${Math.round(before / 1000)}k>${Math.round(triangles(prims()) / 1000)}k tris`, `${(bytes.length / 1e6).toFixed(2)} MB`, root.listMaterials().length + " mats");
}
