/** A day of the calendar: the month goes from 0 to 11, as in `Date`. */
export type Dia = { ano: number; mes: number; dia: number };

export function diaDe(quando: number): Dia {
  const data = new Date(quando);
  return { ano: data.getFullYear(), mes: data.getMonth(), dia: data.getDate() };
}

/** Less than 0 when `a` comes before `b`, 0 on the same day. */
export function compararDias(a: Dia, b: Dia): number {
  return a.ano - b.ano || a.mes - b.mes || a.dia - b.dia;
}

/**
 * The days of a month as a calendar shows them, in weeks that start on Sunday: `null` for the
 * places before the first day.
 */
export function diasDoMes(ano: number, mes: number): (number | null)[] {
  const vazios = new Date(ano, mes, 1).getDay();
  const quantos = new Date(ano, mes + 1, 0).getDate();
  return [
    ...Array.from({ length: vazios }, () => null),
    ...Array.from({ length: quantos }, (_, index) => index + 1),
  ];
}

/** The month `passos` after the given one, or before it. */
export function andarMeses(ano: number, mes: number, passos: number): { ano: number; mes: number } {
  const total = ano * 12 + mes + passos;
  return { ano: Math.floor(total / 12), mes: total % 12 };
}

/**
 * The moment to keep for a day picked in the calendar. The same day keeps the moment it had; today
 * is now; any other day is its noon, which no change of clocks moves to another day.
 */
export function momentoDoDia(dia: Dia, antes: number, agora: number): number {
  if (compararDias(dia, diaDe(antes)) === 0) return antes;
  if (compararDias(dia, diaDe(agora)) === 0) return agora;
  return new Date(dia.ano, dia.mes, dia.dia, 12).getTime();
}
