/**
 * How wide each character of the titles' font (Barlow Condensed Bold) is, in thousandths of the
 * font size. Accented letters are as wide as the plain ones. A test checks them against the font.
 */
// prettier-ignore
const WIDTHS: Record<string, number> = {
  ' ': 200, '-': 331, A: 482, B: 470, C: 464, D: 476, E: 438, F: 421, G: 467, H: 480, I: 230,
  J: 452, K: 491, L: 426, M: 548, N: 514, O: 473, P: 465, Q: 461, R: 471, S: 444, T: 468, U: 479,
  V: 488, W: 689, X: 475, Y: 474, Z: 412,
};
/** For a character not in the table: as wide as the widest one. */
const WIDEST = 689;

/** Added after every character of a name, in the units of its size. */
export const NAME_SPACING = 0.5;
/** Android rounds each character's width: a little room is left for that. */
const SAFE = 0.98;

export function widthOf(text: string, size: number): number {
  let width = 0;
  for (const character of text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) {
    width += ((WIDTHS[character] ?? WIDEST) * size) / 1000 + NAME_SPACING;
  }
  return width;
}

/**
 * How many lines a name takes, breaking only at spaces: endless if a word is too wide. Android does
 * not break at a hyphen either: "Guiné-Bissau" is one word.
 */
export function linesOf(name: string, size: number, room: number): number {
  let lines = 1;
  let taken = 0;
  for (const word of name.split(' ')) {
    const width = widthOf(word, size);
    if (width > room) return Infinity;
    if (taken + width > room) {
      lines++;
      taken = 0;
    }
    taken += width + widthOf(' ', size);
  }
  return lines;
}

/**
 * The largest size, up to `largest`, at which a name (in capitals) fits in two lines of `width`
 * without breaking a word. Android's own fitting only counts lines, so it broke long words in two.
 */
export function fitName(name: string, width: number, largest: number, smallest = 18): number {
  let size = largest;
  while (size > smallest && linesOf(name, size, width * SAFE) > 2) size--;
  return size;
}
