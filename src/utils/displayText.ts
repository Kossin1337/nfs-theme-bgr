/** The display font has no accented letters; drop the marks instead of mixing in a fallback font. */
export const displayText = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");
