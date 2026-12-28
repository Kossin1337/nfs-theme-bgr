const files = import.meta.glob<string>("../assets/thumbs/*.webp", { eager: true, query: "?url", import: "default" });

/** Studio shot of each car, rendered from the same 3D models. */
export const thumbOf = (id: string) => files[`../assets/thumbs/${id}.webp`];
