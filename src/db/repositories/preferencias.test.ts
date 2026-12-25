import { createTestDb } from '../testing/createTestDb';

import { guardarPreferencia, lerPreferencia } from './preferencias';

describe('preferencias', () => {
  it('knows nothing at first', () => {
    expect(lerPreferencia(createTestDb(), 'proximo')).toBeNull();
  });

  it('keeps one value per key, the latest', () => {
    const db = createTestDb();
    guardarPreferencia(db, 'proximo', 'JPN');
    guardarPreferencia(db, 'continente', 'asia');
    guardarPreferencia(db, 'proximo', 'BRA');

    expect(lerPreferencia(db, 'proximo')).toBe('BRA');
    expect(lerPreferencia(db, 'continente')).toBe('asia');
  });

  it('forgets a key given nothing', () => {
    const db = createTestDb();
    guardarPreferencia(db, 'proximo', 'JPN');
    guardarPreferencia(db, 'proximo', null);
    guardarPreferencia(db, 'continente', null);

    expect(lerPreferencia(db, 'proximo')).toBeNull();
    expect(lerPreferencia(db, 'continente')).toBeNull();
  });
});
