import { colors, fontFamilies, typography } from './tokens';

describe('tokens', () => {
  it('writes every colour as a six-digit hex value', () => {
    for (const value of Object.values(colors)) {
      expect(value).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('uses only registered font families', () => {
    const families = new Set<string>(Object.values(fontFamilies));
    for (const style of Object.values(typography)) {
      expect(families.has(style.fontFamily)).toBe(true);
    }
  });
});
