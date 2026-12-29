import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/** The display face of the site (styles/_tokens.scss), with the faces the page falls back on. */
const FACE = '"need_for_speed", "Orbitron", sans-serif';
/** Space between letters, as a share of their size: big type wants air. */
const TRACKING = 0.05;
/** Share of the picture the word may fill: across, and the height of a capital. */
const FILL = { across: 0.94, up: 0.62 };

export interface Written {
  /** Height of a capital letter as a share of the picture's height. */
  cap: number;
  /** Width of the word in capital heights. */
  aspect: number;
}

export interface Lettering {
  texture: CanvasTexture;
  /** Width of the picture divided by its height. */
  shape: number;
  /** Replaces the word in the picture. */
  write: (word: string) => Written;
  /** Resolves once the display face can be drawn; a word written earlier is in a fallback face. */
  ready: Promise<unknown>;
  dispose: () => void;
}

/**
 * A word in very large letters, white on black, for the wall behind the car: outlined,
 * and filled so that the letters thin out towards their feet.
 */
export const createLettering = (width: number, height: number): Lettering => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;

  const write = (word: string): Written => {
    const pen = canvas.getContext("2d");
    if (!pen) return { cap: 0, aspect: 1 };
    const probe = 100;
    const spaced = (size: number) => {
      pen.font = `${size}px ${FACE}`;
      // Not every browser spaces letters on a canvas; the word is then a little narrower.
      if ("letterSpacing" in pen) pen.letterSpacing = `${size * TRACKING}px`;
    };
    spaced(probe);
    const measured = pen.measureText(word);
    const capAt = pen.measureText("H").actualBoundingBoxAscent || probe * 0.7;
    const size = probe * Math.min((width * FILL.across) / Math.max(measured.width, 1), (height * FILL.up) / capAt);
    const cap = (capAt * size) / probe;
    const across = (measured.width * size) / probe;
    const baseline = height / 2 + cap / 2;

    pen.fillStyle = "#000";
    pen.fillRect(0, 0, width, height);
    spaced(size);
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    const fade = pen.createLinearGradient(0, baseline - cap, 0, baseline);
    fade.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    fade.addColorStop(1, "rgba(255, 255, 255, 0)");
    pen.fillStyle = fade;
    pen.fillText(word, width / 2, baseline);
    pen.lineWidth = Math.max(1.5, cap * 0.02);
    pen.lineJoin = "round";
    pen.strokeStyle = "#fff";
    pen.strokeText(word, width / 2, baseline);
    texture.needsUpdate = true;
    return { cap: cap / height, aspect: across / cap };
  };

  return {
    texture,
    shape: width / height,
    write,
    ready: document.fonts ? document.fonts.load(`64px ${FACE}`) : Promise.resolve(),
    dispose: () => texture.dispose(),
  };
};
