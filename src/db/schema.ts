import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** The countries marked as seen. A row exists only while the country is marked. */
export const paisesVistos = sqliteTable('paises_vistos', {
  /** The country's id in the app's data (`src/data/countries.json`). */
  codigo: text('codigo').primaryKey(),
  /** When it was marked, in ms since 1970. */
  vistoEm: integer('visto_em').notNull(),
});
