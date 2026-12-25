import { readFileSync } from 'node:fs';

import { PAISES, paisPorId } from '@/data/paises';

import { NAME_SPACING, fitName, linesOf, widthOf } from './fitName';

/** The room of a name on the S23: on a country's card, and on the result of a draw. */
const CARD = { width: 200, largest: 46 };
const RESULT = { width: 320, largest: 64 };

/** Reads how wide the font says each character is, in thousandths of its size. */
function widthsInFont(file: string): (character: string) => number {
  const font = readFileSync(file);
  const u16 = (at: number) => font.readUInt16BE(at);
  const u32 = (at: number) => font.readUInt32BE(at);
  const table = new Map<string, number>();
  for (let i = 0; i < u16(4); i++) {
    const at = 12 + i * 16;
    table.set(font.toString('latin1', at, at + 4), u32(at + 8));
  }
  const cmap = table.get('cmap')!;
  let sub = 0;
  for (let i = 0; i < u16(cmap + 2); i++) {
    const at = cmap + u32(cmap + 4 + i * 8 + 4);
    if (u16(at) === 4) sub = at;
  }
  const bytes = u16(sub + 6);
  const glyphOf = (code: number) => {
    for (let k = 0; k < bytes; k += 2) {
      if (code > u16(sub + 14 + k)) continue;
      const start = u16(sub + 16 + bytes + k);
      if (code < start) return 0;
      const rangeAt = sub + 16 + 3 * bytes + k;
      const delta = u16(sub + 16 + 2 * bytes + k);
      if (u16(rangeAt) === 0) return (code + delta) & 0xffff;
      return (u16(rangeAt + u16(rangeAt) + (code - start) * 2) + delta) & 0xffff;
    }
    return 0;
  };
  const measured = u16(table.get('hhea')! + 34);
  const unitsPerEm = u16(table.get('head')! + 18);
  return (character) =>
    (u16(table.get('hmtx')! + Math.min(glyphOf(character.codePointAt(0)!), measured - 1) * 4) *
      1000) /
    unitsPerEm;
}

const capitals = (name: string) => name.toLocaleUpperCase('pt-BR');

describe('widthOf', () => {
  it('matches the font for every character of every name', () => {
    const inFont = widthsInFont(
      require.resolve('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
    );
    const characters = new Set(PAISES.flatMap((pais) => [...capitals(pais.nome)]));
    for (const character of characters) {
      const width = widthOf(character, 1000) - NAME_SPACING;
      expect([character, Math.round(width)]).toEqual([character, Math.round(inFont(character))]);
    }
  });
});

describe('fitName', () => {
  it.each([CARD, RESULT])('never breaks a word of any name in $width', ({ width, largest }) => {
    for (const pais of PAISES) {
      const name = capitals(pais.nome);
      const size = fitName(name, width, largest);
      expect([pais.nome, linesOf(name, size, width)]).not.toEqual([pais.nome, Infinity]);
      expect(linesOf(name, size, width)).toBeLessThanOrEqual(2);
      expect(size).toBeGreaterThanOrEqual(20);
    }
  });

  it('keeps short names as large as before and shrinks only what does not fit', () => {
    expect(fitName('BRASIL', CARD.width, CARD.largest)).toBe(46);
    expect(fitName('BRASIL', RESULT.width, RESULT.largest)).toBe(64);
    const afghanistan = fitName('AFEGANISTÃO', CARD.width, CARD.largest);
    expect(afghanistan).toBeLessThan(46);
    expect(afghanistan).toBeGreaterThan(34);
  });

  it('does not count on a line break at a hyphen, since Android makes none', () => {
    const name = capitals(paisPorId('GNB')!.nome);
    expect(linesOf(name, 46, CARD.width)).toBe(Infinity);
    expect(linesOf(name, fitName(name, CARD.width, CARD.largest), CARD.width)).toBe(1);
  });
});
