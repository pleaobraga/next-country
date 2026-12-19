import { shorterTurn } from './motion';

const RAD = Math.PI / 180;

describe('shorterTurn', () => {
  it('goes forward across the date line when that is the shorter way', () => {
    expect(shorterTurn(350 * RAD, 10 * RAD)).toBeCloseTo(20 * RAD);
  });

  it('goes back when that is the shorter way', () => {
    expect(shorterTurn(10 * RAD, 350 * RAD)).toBeCloseTo(-20 * RAD);
  });

  it('keeps the turns the globe has already made', () => {
    expect(shorterTurn(730 * RAD, 20 * RAD)).toBeCloseTo(10 * RAD);
    expect(shorterTurn(-350 * RAD, -20 * RAD)).toBeCloseTo(-30 * RAD);
  });

  it('never turns more than half way round', () => {
    for (let target = -720; target <= 720; target += 35) {
      expect(Math.abs(shorterTurn(123 * RAD, target * RAD))).toBeLessThanOrEqual(Math.PI + 1e-9);
    }
  });
});
