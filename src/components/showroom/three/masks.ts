import { CanvasTexture, NoColorSpace } from "three";
import { bodyHalfWidth, bodyTop, cabinProfile, stations, type CarShape } from "./bodyGeometry";

/**
 * Everything that is not a silhouette - glass, lamps, grilles, seams - is drawn
 * in metres on canvases that get projected onto the body. See paintMaterial.ts
 * for how the channels are read.
 */
export type LampStyle = "swept" | "slim" | "round" | "square" | "split";
export type GrilleStyle = "none" | "low" | "wide" | "twin" | "slats" | "oval" | "upright" | "box" | "trident";
export type TailStyle = "bar" | "slim" | "round" | "blocks" | "vertical";

export interface CarFace {
  lamp: LampStyle;
  grille: GrilleStyle;
  tail: TailStyle;
  doors: 2 | 4;
  /** Black wheel-arch and sill cladding. */
  cladding?: boolean;
  chrome?: boolean;
  /** Rear glass that ends early, leaving a thick C-pillar. */
  quarter?: number;
  /** Air intake behind the door. */
  sideIntake?: boolean;
  blackRoof?: boolean;
}

const INK = {
  dark: "rgb(255,0,0)",
  lamp: "rgb(255,255,0)",
  red: "rgb(255,0,255)",
  chrome: "rgb(0,255,0)",
  matte: "rgb(0,0,255)",
};

export interface MaskRect {
  /** World-space origin and size covered by the texture. */
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Mask {
  texture: CanvasTexture;
  rect: MaskRect;
}

type Pt = [number, number];

const createSheet = (rect: MaskRect, pxPerMetre: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(rect.w * pxPerMetre);
  canvas.height = Math.round(rect.h * pxPerMetre);
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, canvas.width, canvas.height);
  // Draw in metres with y pointing up.
  c.setTransform(pxPerMetre, 0, 0, -pxPerMetre, -rect.x * pxPerMetre, canvas.height + rect.y * pxPerMetre);
  c.lineJoin = "round";
  c.lineCap = "round";

  const path = (pts: Pt[], close = true) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (close) c.closePath();
  };
  return {
    c,
    fill(ink: string, pts: Pt[], round = 0) {
      path(pts);
      c.fillStyle = ink;
      c.fill();
      if (round) {
        c.strokeStyle = ink;
        c.lineWidth = round * 2;
        c.stroke();
      }
    },
    line(ink: string, width: number, pts: Pt[], close = false) {
      path(pts, close);
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke();
    },
    circle(ink: string, x: number, y: number, r: number, width = 0) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      if (width) {
        c.strokeStyle = ink;
        c.lineWidth = width;
        c.stroke();
      } else {
        c.fillStyle = ink;
        c.fill();
      }
    },
    /** Run a drawing on both sides of the centreline. */
    mirror(draw: () => void) {
      draw();
      c.save();
      c.scale(-1, 1);
      draw();
      c.restore();
    },
    done(): Mask {
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = NoColorSpace;
      texture.anisotropy = 8;
      return { texture, rect };
    },
  };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Heights where the lamps meet the body corner, shared by nose and flank. */
const lampBand = (s: CarShape, f: CarFace) => {
  const lo = s.clearance + 0.07;
  const at = (r: number) => lerp(lo, s.noseHeight, r);
  const bands: Record<LampStyle, [number, number]> = {
    swept: [0.64, 0.83],
    slim: [0.72, 0.82],
    round: [0.6, 0.9],
    square: [0.6, 0.84],
    split: [0.79, 0.87],
  };
  return bands[f.lamp].map(at) as [number, number];
};
const tailBand = (s: CarShape, f: CarFace) => {
  const lo = s.clearance + 0.12;
  const at = (r: number) => lerp(lo, s.tailHeight, r);
  const bands: Record<TailStyle, [number, number]> = {
    bar: [0.72, 0.8],
    slim: [0.74, 0.81],
    round: [0.62, 0.82],
    blocks: [0.62, 0.8],
    vertical: [0.45, 0.88],
  };
  return bands[f.tail].map(at) as [number, number];
};

export const frontMask = (s: CarShape, f: CarFace): Mask => {
  const hw = s.width / 2;
  const sheet = createSheet({ x: -hw, y: 0, w: s.width, h: s.noseHeight + 0.15 }, 560);
  const { fill, line, circle, mirror, c } = sheet;
  const lo = s.clearance + 0.07;
  const y = (r: number) => lerp(lo, s.noseHeight, r);
  const [l0, l1] = lampBand(s, f);
  const lh = l1 - l0;

  // Lower intake and splitter.
  const box = f.grille === "slats" || f.grille === "box" || f.grille === "upright";
  fill(INK.matte, [[-hw, 0], [hw, 0], [hw, y(0.06)], [-hw, y(0.06)]]);
  fill(INK.dark, [[-hw * 0.5, y(0.11)], [hw * 0.5, y(0.11)], [hw * 0.56, y(0.27)], [-hw * 0.56, y(0.27)]], 0.015);
  mirror(() => {
    if (!box) fill(INK.dark, [[hw * 0.66, y(0.12)], [hw * 0.86, y(0.14)], [hw * 0.9, y(0.4)], [hw * 0.72, y(0.32)]], 0.015);
    else fill(INK.dark, [[hw * 0.68, y(0.12)], [hw * 0.86, y(0.12)], [hw * 0.86, y(0.26)], [hw * 0.68, y(0.26)]], 0.012);
  });

  const mesh = (pts: Pt[], step: number, vertical: boolean, ink = INK.matte) => {
    c.save();
    c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    c.clip();
    for (let k = -hw; k < hw; k += step)
      line(ink, step * 0.3, vertical ? [[k, 0], [k, 2]] : [[-hw, k + hw], [hw, k + hw]]);
    c.restore();
  };
  const framed = (pts: Pt[], step: number, vertical: boolean, bars?: string) => {
    fill(INK.dark, pts, 0.012);
    mesh(pts, step, vertical, bars);
    if (f.chrome) line(INK.chrome, 0.014, pts, true);
  };

  switch (f.grille) {
    case "low":
      framed([[-hw * 0.62, y(0.12)], [hw * 0.62, y(0.12)], [hw * 0.5, y(0.42)], [-hw * 0.5, y(0.42)]], 0.03, false);
      break;
    case "wide":
      framed([[-hw * 0.42, y(0.3)], [hw * 0.42, y(0.3)], [hw * 0.55, y(0.56)], [hw * 0.45, y(0.8)], [-hw * 0.45, y(0.8)], [-hw * 0.55, y(0.56)]], 0.034, false);
      break;
    case "twin":
      mirror(() => framed([[0.03, y(0.42)], [hw * 0.33, y(0.42)], [hw * 0.36, y(0.62)], [hw * 0.32, y(0.84)], [0.05, y(0.84)], [0.022, y(0.62)]], 0.034, true));
      break;
    case "slats":
      framed([[-hw * 0.4, y(0.36)], [hw * 0.4, y(0.36)], [hw * 0.46, y(0.62)], [hw * 0.42, y(0.82)], [-hw * 0.42, y(0.82)], [-hw * 0.46, y(0.62)]], 0.06, true, f.chrome ? INK.chrome : INK.matte);
      break;
    case "oval": {
      const pts: Pt[] = Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        return [Math.sign(ca) * Math.abs(ca) ** 0.7 * hw * 0.52, y(0.54) + Math.sign(sa) * Math.abs(sa) ** 0.75 * (y(0.74) - y(0.54))];
      });
      framed(pts, 0.04, true);
      break;
    }
    case "trident":
      framed([[-hw * 0.34, y(0.34)], [hw * 0.34, y(0.34)], [hw * 0.46, y(0.52)], [hw * 0.34, y(0.7)], [-hw * 0.34, y(0.7)], [-hw * 0.46, y(0.52)]], 0.07, true, INK.chrome);
      break;
    case "upright":
      framed([[-hw * 0.38, y(0.36)], [hw * 0.38, y(0.36)], [hw * 0.38, y(0.96)], [-hw * 0.38, y(0.96)]], 0.042, true, INK.chrome);
      break;
    case "box":
      framed([[-hw * 0.6, y(0.48)], [hw * 0.6, y(0.48)], [hw * 0.6, l1], [-hw * 0.6, l1]], 0.05, false);
      break;
    case "none":
      break;
  }

  mirror(() => {
    switch (f.lamp) {
      case "swept":
        fill(INK.dark, [[hw * 0.56, l0], [hw, l0 + lh * 0.35], [hw, l1 + 0.01], [hw * 0.72, l1]], 0.012);
        line(INK.lamp, 0.018, [[hw * 0.6, l0 + lh * 0.12], [hw * 0.98, l0 + lh * 0.45]]);
        circle(INK.lamp, hw * 0.76, l0 + lh * 0.62, 0.022);
        circle(INK.lamp, hw * 0.86, l0 + lh * 0.7, 0.022);
        break;
      case "slim":
        fill(INK.dark, [[hw * 0.5, l0 + lh * 0.2], [hw, l0], [hw, l1], [hw * 0.56, l1]], 0.008);
        line(INK.lamp, 0.02, [[hw * 0.53, l0 + lh * 0.55], [hw, l0 + lh * 0.6]]);
        break;
      case "split":
        fill(INK.dark, [[hw * 0.52, l0], [hw, l0], [hw, l1], [hw * 0.52, l1]], 0.008);
        line(INK.lamp, 0.02, [[hw * 0.55, (l0 + l1) / 2], [hw, (l0 + l1) / 2]]);
        fill(INK.dark, [[hw * 0.66, y(0.5)], [hw * 0.86, y(0.5)], [hw * 0.88, y(0.66)], [hw * 0.64, y(0.66)]], 0.012);
        circle(INK.lamp, hw * 0.71, y(0.58), 0.024);
        circle(INK.lamp, hw * 0.81, y(0.58), 0.024);
        break;
      case "round": {
        const r = lh * 0.5;
        const cx = hw * 0.76;
        circle(INK.dark, cx, (l0 + l1) / 2, r);
        circle(INK.lamp, cx, (l0 + l1) / 2, r * 0.82, 0.016);
        circle(INK.lamp, cx, (l0 + l1) / 2, r * 0.3);
        break;
      }
      case "square":
        fill(INK.dark, [[hw * 0.62, l0], [hw, l0], [hw, l1], [hw * 0.62, l1]], 0.01);
        line(INK.lamp, 0.016, [[hw * 0.64, l0 + 0.012], [hw * 0.64, l1 - 0.012], [hw * 0.98, l1 - 0.012]]);
        circle(INK.lamp, hw * 0.74, (l0 + l1) / 2, 0.03);
        circle(INK.lamp, hw * 0.86, (l0 + l1) / 2, 0.03);
        break;
    }
  });
  return sheet.done();
};

export const rearMask = (s: CarShape, f: CarFace): Mask => {
  const hw = s.width / 2;
  const sheet = createSheet({ x: -hw, y: 0, w: s.width, h: s.tailHeight + 0.15 }, 560);
  const { fill, line, circle, mirror } = sheet;
  const lo = s.clearance + 0.12;
  const y = (r: number) => lerp(lo, s.tailHeight, r);
  const [t0, t1] = tailBand(s, f);
  const mid = (t0 + t1) / 2;

  // Diffuser with exhausts.
  fill(INK.matte, [[-hw, 0], [hw, 0], [hw, y(0.06)], [hw * 0.72, y(0.2)], [-hw * 0.72, y(0.2)], [-hw, y(0.06)]]);
  mirror(() => {
    for (const k of [0.12, 0.28]) line(INK.dark, 0.014, [[hw * k, y(0)], [hw * k, y(0.17)]]);
    for (const k of [0.52, 0.64]) {
      circle(INK.chrome, hw * k, y(0.11), 0.046);
      circle(INK.dark, hw * k, y(0.11), 0.036);
    }
  });
  // Plate recess and boot shut line.
  line(INK.dark, 0.006, [[-0.27, y(0.36)], [0.27, y(0.36)], [0.27, y(0.36) + 0.13], [-0.27, y(0.36) + 0.13]], true);
  line(INK.dark, 0.007, [[-hw * 0.8, y(0.99)], [-hw * 0.72, y(0.32)], [hw * 0.72, y(0.32)], [hw * 0.8, y(0.99)]]);

  switch (f.tail) {
    case "bar":
      fill(INK.dark, [[-hw, t0], [hw, t0], [hw, t1], [-hw, t1]]);
      line(INK.red, 0.022, [[-hw, mid], [hw, mid]]);
      break;
    case "slim":
      mirror(() => {
        fill(INK.dark, [[hw * 0.42, t0 + 0.01], [hw, t0], [hw, t1], [hw * 0.36, t1]], 0.008);
        line(INK.red, 0.024, [[hw * 0.44, mid + 0.004], [hw, mid]]);
      });
      break;
    case "round":
      mirror(() => {
        for (const k of [0.56, 0.8]) {
          circle(INK.dark, hw * k, mid, (t1 - t0) / 2);
          circle(INK.red, hw * k, mid, (t1 - t0) * 0.34, 0.022);
        }
      });
      break;
    case "blocks":
      mirror(() => {
        fill(INK.dark, [[hw * 0.5, t0 + 0.02], [hw, t0], [hw, t1], [hw * 0.54, t1]], 0.012);
        line(INK.red, 0.02, [[hw, t0 + 0.02], [hw * 0.57, t0 + 0.035], [hw * 0.59, t1 - 0.015], [hw, t1 - 0.015]]);
      });
      break;
    case "vertical":
      mirror(() => {
        fill(INK.dark, [[hw * 0.84, t0], [hw, t0], [hw, t1], [hw * 0.84, t1]], 0.01);
        line(INK.red, 0.026, [[hw * 0.9, t0 + 0.03], [hw * 0.9, t1 - 0.03]]);
      });
      break;
  }
  return sheet.done();
};

export const sideMask = (s: CarShape, f: CarFace): Mask => {
  const st = stations(s);
  const sheet = createSheet({ x: st.rear, y: 0, w: s.length, h: s.cowlHeight + 0.2 }, 380);
  const { fill, line, c } = sheet;
  const seam = 0.0075;
  const belt = (z: number) => bodyTop(s, z);

  // Sill and arch cladding.
  const sill = s.clearance + (f.cladding ? 0.17 : 0.09);
  fill(INK.matte, [[st.rear, 0], [st.front, 0], [st.front, s.clearance + 0.1], [st.axleFront, sill], [st.axleRear, sill], [st.rear, s.clearance + 0.16]]);
  for (const a of [st.axleFront, st.axleRear]) {
    c.beginPath();
    c.arc(a, st.axleY, st.archRadius + (f.cladding ? 0.07 : 0.012), 0, Math.PI * 2);
    c.fillStyle = f.cladding ? INK.matte : INK.dark;
    c.fill();
  }

  // Doors.
  const front = st.cowl - (f.doors === 4 ? 0.12 : 0.02);
  const doorFront = Math.min(front, st.axleFront - st.archRadius - 0.1);
  const rearLimit = st.axleRear + st.archRadius + (f.doors === 4 ? -0.04 : 0.2);
  const lowY = sill + 0.02;
  const door = (z0: number, z1: number, cut: boolean) => {
    const cutZ = cut ? z1 + 0.18 : z1;
    line(INK.dark, seam, [[z0, belt(z0)], [z0 - 0.015, lerp(lowY, belt(z0), 0.4)], [z0 - 0.05, lowY], [cutZ, lowY], [z1, lerp(lowY, belt(z1), cut ? 0.55 : 0.3)], [z1, belt(z1)]]);
    const hy = belt(z1) - 0.13;
    line(f.chrome ? INK.chrome : INK.dark, 0.016, [[z1 + 0.09, hy], [z1 + 0.27, hy + 0.004]]);
  };
  if (f.doors === 4) {
    const mid = lerp(doorFront, rearLimit, 0.53);
    door(doorFront, mid, false);
    door(mid, rearLimit, true);
  } else {
    door(doorFront, Math.max(rearLimit, doorFront - 1.35), false);
  }

  if (f.sideIntake) {
    const z = st.axleRear + st.archRadius + 0.05;
    fill(INK.dark, [[z + 0.03, sill + 0.12], [z + 0.24, belt(z) - 0.16], [z + 0.05, belt(z) - 0.1], [z, sill + 0.3]], 0.015);
  } else if (f.grille !== "slats" && f.grille !== "box" && !f.cladding) {
    // Vent behind the front wheel.
    const z = st.axleFront - st.archRadius - 0.05;
    line(INK.dark, 0.02, [[z, st.axleY + 0.2], [z - 0.02, st.axleY + 0.02]]);
  }

  // Lamps wrapping round the corners.
  const [l0, l1] = lampBand(s, f);
  if (f.lamp !== "round") {
    const reach = f.lamp === "square" ? 0.1 : f.lamp === "swept" ? 0.38 : 0.24;
    const low = f.lamp === "swept" ? lerp(l0, l1, 0.35) : l0;
    fill(INK.dark, [[st.front, low], [st.front, l1 + 0.008], [st.front - reach, l1 + (f.lamp === "swept" ? 0.03 : 0)], [st.front - reach * 0.7, low + 0.01]], 0.006);
  }
  const [t0, t1] = tailBand(s, f);
  if (f.tail !== "round") {
    fill(INK.dark, [[st.rear, t0], [st.rear, t1], [st.rear + 0.3, t1], [st.rear + 0.22, t0 + 0.01]], 0.006);
    if (f.tail !== "vertical") line(INK.red, 0.02, [[st.rear, (t0 + t1) / 2], [st.rear + 0.22, (t0 + t1) / 2]]);
    else line(INK.red, 0.026, [[st.rear + 0.11, t0 + 0.03], [st.rear + 0.11, t1 - 0.03]]);
  }
  return sheet.done();
};

export const topMask = (s: CarShape, f: CarFace): Mask => {
  const st = stations(s);
  const hw = s.width / 2;
  const sheet = createSheet({ x: -hw, y: st.rear, w: s.width, h: s.length }, 260);
  const { fill, line, mirror } = sheet;
  // Cowl panel, bonnet and boot shut lines.
  fill(INK.dark, [[-hw * 0.78, st.cowl - 0.3], [hw * 0.78, st.cowl - 0.3], [hw * 0.78, st.cowl - 0.12], [hw * 0.55, st.cowl + 0.035], [-hw * 0.55, st.cowl + 0.035], [-hw * 0.78, st.cowl - 0.12]]);
  mirror(() => {
    line(INK.dark, 0.009, [[hw * 0.84, st.cowl - 0.1], [hw * 0.78, lerp(st.cowl, st.front, 0.6)], [hw * 0.6, st.front - s.noseBow * 0.3 - s.noseRake - 0.08], [0, st.front - s.noseRake - 0.05]]);
    if (f.doors === 2 || f.grille === "twin" || f.grille === "wide")
      line(INK.dark, 0.026, [[hw * 0.3, st.cowl + 0.34], [hw * 0.36, st.cowl + 0.56]]);
  });
  return sheet.done();
};

/** Glasshouse seen from the side. */
export const cabinSideMask = (s: CarShape, f: CarFace): Mask => {
  const st = stations(s);
  const { roof, front, rear } = cabinProfile(s);
  const x = st.tail - 0.25;
  const sheet = createSheet({ x, y: s.cowlHeight - 0.25, w: st.cowl - x + 0.25, h: s.height - s.cowlHeight + 0.35 }, 460);
  const { fill, line } = sheet;
  const rail = lerp(0.075, 0.06, s.boxiness);
  const pillar = lerp(0.13, 0.08, s.boxiness);
  const quarter = f.quarter ?? 0.16;
  const lo = (z: number) => bodyTop(s, z) + 0.012;
  const upper: Pt[] = [];
  const hTop = (z: number) => roof(z) - rail;
  // Follow windscreen, roof rail and C-pillar.
  for (let h = 0.1; h < 0.86; h += 0.05) upper.push([front(h) - pillar, lerp(bodyTop(s, front(h)) - 0.09, roof(front(h)), h)]);
  const zA = front(0.9) - pillar - 0.05;
  const zC = rear(0.8) + quarter;
  for (let i = 0; i <= 24; i++) {
    const z = lerp(zA, zC, i / 24);
    upper.push([z, hTop(z)]);
  }
  for (let h = 0.72; h > 0.14; h -= 0.05) upper.push([rear(h) + quarter * lerp(1.35, 1, h), Math.min(hTop(rear(h) + quarter), lerp(bodyTop(s, rear(h)) - 0.09, roof(rear(h)), h))]);
  const last = upper[upper.length - 1][0];
  const lower: Pt[] = Array.from({ length: 13 }, (_, i) => {
    const z = lerp(last, upper[0][0], i / 12);
    return [z, lo(z)];
  });
  const outline = [...upper, ...lower];
  fill(INK.dark, outline, 0.008);
  if (f.chrome) line(INK.chrome, 0.011, outline, true);
  // Pillars between the windows.
  const doorFront = Math.min(st.cowl - 0.12, st.axleFront - st.archRadius - 0.1);
  const mid = lerp(doorFront, st.axleRear + st.archRadius - 0.04, 0.53);
  const posts = f.doors === 4 ? [mid, last + 0.32] : [st.axleRear + st.archRadius + 0.24];
  for (const z of posts) if (z > last + 0.12) line(INK.matte, f.doors === 4 && z === mid ? 0.075 : 0.03, [[z, lo(z)], [z - 0.05, hTop(z - 0.05)]]);
  return sheet.done();
};

/** Windscreen or backlight, seen head-on. */
export const cabinEndMask = (s: CarShape, end: "front" | "rear"): Mask => {
  const st = stations(s);
  const { roof, front, rear } = cabinProfile(s);
  const edge = end === "front" ? front : rear;
  const hw = s.width / 2;
  const sheet = createSheet({ x: -hw, y: Math.min(s.cowlHeight, s.tailHeight) - 0.2, w: s.width, h: s.height - Math.min(s.cowlHeight, s.tailHeight) + 0.3 }, 520);
  const shoulder = bodyHalfWidth(s, end === "front" ? st.cowl : st.tail, bodyTop(s, st.cowl)) - 0.05;
  const right: Pt[] = [];
  for (let h = 0.06; h <= 0.93; h += 0.03) {
    const z = edge(h);
    const base = bodyTop(s, z) - 0.09;
    const w = shoulder * lerp(1, s.tumblehome, h ** 1.15);
    right.push([w - lerp(0.1, 0.075, s.boxiness), lerp(base, roof(z) - 0.03, h)]);
  }
  const pts: Pt[] = [...right, ...right.map(([x, y]): Pt => [-x, y]).reverse()];
  sheet.fill(INK.dark, pts, 0.012);
  return sheet.done();
};

export const cabinTopMask = (s: CarShape, f: CarFace): Mask => {
  const st = stations(s);
  const hw = s.width / 2;
  const sheet = createSheet({ x: -hw, y: st.tail - 0.2, w: s.width, h: st.cowl - st.tail + 0.4 }, 200);
  const z0 = st.roofFront - 0.12;
  const z1 = st.roofRear + 0.12;
  const w = hw * s.tumblehome * 0.68;
  if (f.blackRoof) sheet.fill(INK.dark, [[-hw, st.tail - 0.2], [hw, st.tail - 0.2], [hw, st.cowl + 0.2], [-hw, st.cowl + 0.2]]);
  else if (z0 - z1 > 0.5) sheet.fill(INK.dark, [[-w, z1], [w, z1], [w, z0], [-w, z0]], 0.03); // panoramic roof
  return sheet.done();
};
