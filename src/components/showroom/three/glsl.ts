/** The page background; everything on the stage has to end in exactly this colour. */
export const PAGE = "#050005";

/** Smooth 2D noise, 0 to 1. */
export const NOISE = `
  float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 v){
    vec2 i = floor(v); vec2 f = fract(v); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }`;

/** Where the surroundings begin to fade towards the top and bottom edge: 0 is the middle of the canvas, 1 the edge. */
export const EDGE_FROM = 0.62;

/**
 * 0 in the picture, 1 at its top and bottom edge. The canvas sits in the page without a
 * frame, so whatever the camera does, the surroundings must be gone before those edges.
 * Needs "varying vec4 vClip" set to gl_Position.
 */
export const EDGE = `float edge(){ return smoothstep(${EDGE_FROM}, 0.97, abs(vClip.y / vClip.w)); }`;

/** What every shader here ends with: the same film curve and colour space as the car. */
export const OUTPUT = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";
