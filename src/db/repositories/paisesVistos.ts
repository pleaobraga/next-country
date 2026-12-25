import { eq } from 'drizzle-orm';

import { paisesVistos } from '../schema';
import type { Db } from '../types';

/** Every marked country and when it was seen (ms since 1970), by country id. */
export function listarVistos(db: Db): Map<string, number> {
  const linhas = db.select().from(paisesVistos).all();
  return new Map(linhas.map((linha) => [linha.codigo, linha.vistoEm]));
}

/** Marks a country as seen. Marking one that is already marked keeps its first date. */
export function marcarVisto(db: Db, codigo: string, vistoEm: number): void {
  db.insert(paisesVistos).values({ codigo, vistoEm }).onConflictDoNothing().run();
}

/** Changes when a marked country was seen. One that is not marked stays so. */
export function mudarDataVisto(db: Db, codigo: string, vistoEm: number): void {
  db.update(paisesVistos).set({ vistoEm }).where(eq(paisesVistos.codigo, codigo)).run();
}

export function desmarcarVisto(db: Db, codigo: string): void {
  db.delete(paisesVistos).where(eq(paisesVistos.codigo, codigo)).run();
}
