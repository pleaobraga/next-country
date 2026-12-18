import type { Pais } from '@/domain/paises';

import countries from './countries.json';

/** Every country and territory the app knows, in alphabetical order. */
export const PAISES = countries as readonly Pais[];

const porId = new Map(PAISES.map((pais) => [pais.id, pais]));

export function paisPorId(id: string): Pais | undefined {
  return porId.get(id);
}

/** The countries that count: the 193 members of the UN, the Vatican and Palestine. */
export const SOBERANOS = PAISES.filter((pais) => pais.soberano);
