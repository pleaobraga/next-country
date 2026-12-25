import { eq } from 'drizzle-orm';

import { preferencias } from '../schema';
import type { Db } from '../types';

/** What the app remembers: the country drawn last, and the continent it was asked for in. */
export type Chave = 'proximo' | 'continente';

export function lerPreferencia(db: Db, chave: Chave): string | null {
  const linha = db.select().from(preferencias).where(eq(preferencias.chave, chave)).get();
  return linha?.valor ?? null;
}

/** Keeps a value in place of the one before it, or forgets the key (`null`). */
export function guardarPreferencia(db: Db, chave: Chave, valor: string | null): void {
  if (valor === null) {
    db.delete(preferencias).where(eq(preferencias.chave, chave)).run();
    return;
  }
  db.insert(preferencias)
    .values({ chave, valor })
    .onConflictDoUpdate({ target: preferencias.chave, set: { valor } })
    .run();
}
