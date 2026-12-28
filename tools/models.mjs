// Turns downloaded car models into showroom files.
//   node tools/models.mjs <folder with source .glb files> [ids...]
import { readFile, writeFile } from "node:fs/promises";
import { join as path } from "node:path";
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, dequantize, flatten, getBounds, join, meshopt, prune, simplify, textureCompress, transformMesh, unpartition, weld } from "@gltf-transform/functions";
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
  const roleOf = materials.map((m, i) => cfg.roles.find(([key]) => matches(key, m.getName(), i))?.[1]);
  for (const node of root.listNodes()) if (cfg.dropNodes?.test(node.getName())) node.setMesh(null);
  for (const mesh of root.listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const i = materials.indexOf(prim.getMaterial());
      const role = i < 0 ? undefined : roleOf[i];
      if (role === "drop" || (prim.getMode() !== 4)) { mesh.removePrimitive(prim); continue; }
      if (role && role !== "keep") {
        const m = roleMaterial(role);
        if (materials[i].getDoubleSided()) m.setDoubleSided(true); // some parts are modelled inside out
        prim.setMaterial(m);
      }
    }
  for (const e of root.listExtensionsUsed()) e.dispose();
  for (const m of root.listMaterials()) {
    if (!m.getName()) m.setName("part");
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
  const spin = rotation((sideways ? 90 : 0) + (cfg.flip ? 180 : 0));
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
  ({ min, max } = getBounds(scene));
  await doc.transform(dedup(), weld(), join({ keepNamed: false }));
  const count = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  const before = count(), target = cfg.triangles ?? 110000;
  if (before > target) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: cfg.error ?? 0.0008 }));
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [cfg.texture ?? 1024, cfg.texture ?? 1024], quality: 82 }), prune(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
  root.getAsset().extras = { source: cfg.source, note: "Modified: resized, simplified, recoloured, number plates and props removed." };
  const bytes = await io.writeBinary(doc);
  await writeFile(path(OUT, `${id}.glb`), bytes);
  console.log(id.padEnd(26), `${(max[0] - min[0]).toFixed(2)}w ${(max[1] - min[1]).toFixed(2)}h ${(max[2] - min[2]).toFixed(2)}l`, `${Math.round(before / 1000)}k>${Math.round(count() / 1000)}k tris`, `${(bytes.length / 1e6).toFixed(2)} MB`, root.listMaterials().length + " mats");
}
