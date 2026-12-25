import { andarMeses, compararDias, diaDe, diasDoMes, momentoDoDia } from './calendario';

describe('the calendar', () => {
  it('lays a month out in weeks that start on Sunday', () => {
    // November 2026 starts on a Sunday, and December on a Tuesday.
    expect(diasDoMes(2026, 10).slice(0, 2)).toEqual([1, 2]);
    expect(diasDoMes(2026, 10)).toHaveLength(30);
    expect(diasDoMes(2026, 11).slice(0, 4)).toEqual([null, null, 1, 2]);
    expect(diasDoMes(2026, 11)).toHaveLength(33);
    // A leap year.
    expect(diasDoMes(2028, 1).at(-1)).toBe(29);
  });

  it('walks over the end of a year, both ways', () => {
    expect(andarMeses(2026, 11, 1)).toEqual({ ano: 2027, mes: 0 });
    expect(andarMeses(2026, 0, -1)).toEqual({ ano: 2025, mes: 11 });
    expect(andarMeses(2026, 5, 0)).toEqual({ ano: 2026, mes: 5 });
  });

  it('compares days', () => {
    const dia = { ano: 2026, mes: 10, dia: 3 };
    expect(compararDias(dia, { ano: 2026, mes: 10, dia: 4 })).toBeLessThan(0);
    expect(compararDias(dia, { ano: 2026, mes: 9, dia: 30 })).toBeGreaterThan(0);
    expect(compararDias(dia, { ano: 2025, mes: 11, dia: 30 })).toBeGreaterThan(0);
    expect(compararDias(dia, diaDe(new Date(2026, 10, 3, 23, 59).getTime()))).toBe(0);
  });

  it('keeps the moment of the same day, now for today, and noon for any other', () => {
    const antes = new Date(2026, 10, 3, 21, 15).getTime();
    const agora = new Date(2026, 11, 25, 9, 30).getTime();
    const momento = (ano: number, mes: number, dia: number) =>
      momentoDoDia({ ano, mes, dia }, antes, agora);

    expect(momento(2026, 10, 3)).toBe(antes);
    expect(momento(2026, 11, 25)).toBe(agora);
    expect(momento(2026, 10, 7)).toBe(new Date(2026, 10, 7, 12).getTime());
  });
});
