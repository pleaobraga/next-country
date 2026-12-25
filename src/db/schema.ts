import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** The countries marked as seen. A row exists only while the country is marked. */
export const paisesVistos = sqliteTable('paises_vistos', {
  /** The country's id in the app's data (`src/data/countries.json`). */
  codigo: text('codigo').primaryKey(),
  /** When it was seen, in ms since 1970: the moment of the mark, or a day picked later. */
  vistoEm: integer('visto_em').notNull(),
});

/** Small things the app remembers between openings, one per row. */
export const preferencias = sqliteTable('preferencias', {
  chave: text('chave').primaryKey(),
  valor: text('valor').notNull(),
});
