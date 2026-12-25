import { createTestDb } from '../testing/createTestDb';

import { desmarcarVisto, listarVistos, marcarVisto, mudarDataVisto } from './paisesVistos';

describe('paisesVistos', () => {
  it('starts empty', () => {
    expect(listarVistos(createTestDb()).size).toBe(0);
  });

  it('keeps what was marked and when', () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    marcarVisto(db, 'BRA', 2000);

    expect([...listarVistos(db)]).toEqual([
      ['JPN', 1000],
      ['BRA', 2000],
    ]);
  });

  it('keeps the first date when a country is marked twice', () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    marcarVisto(db, 'JPN', 5000);

    expect(listarVistos(db).get('JPN')).toBe(1000);
  });

  it('forgets a country that is unmarked', () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    desmarcarVisto(db, 'JPN');
    desmarcarVisto(db, 'BRA');

    expect(listarVistos(db).size).toBe(0);
  });
  it('changes the date of a marked country, and of no other', () => {
    const db = createTestDb();
    marcarVisto(db, 'JPN', 1000);
    marcarVisto(db, 'BRA', 2000);
    mudarDataVisto(db, 'JPN', 500);
    mudarDataVisto(db, 'ARG', 500);

    expect([...listarVistos(db)]).toEqual([
      ['JPN', 500],
      ['BRA', 2000],
    ]);
  });
});
