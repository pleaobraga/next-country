import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import migrations from '../../drizzle/migrations';

import type { Db } from './types';

const DATABASE_NAME = 'next-country.db';

let instance: ReturnType<typeof createExpoDb> | undefined;

function createExpoDb() {
  return drizzle(openDatabaseSync(DATABASE_NAME));
}

function getExpoDb() {
  instance ??= createExpoDb();
  return instance;
}

/**
 * The app's database, opened once. Only `app/_layout.tsx` may call this, and only once
 * `useDatabaseReady` says the database is ready.
 */
export function getDb(): Db {
  return getExpoDb();
}

/** Opens the database and applies pending migrations. */
async function prepareDatabase(): Promise<void> {
  // Inside the promise, so a failure to open ends in the startup error screen instead of
  // being thrown while the root layout renders.
  await migrate(getExpoDb(), migrations);
}

/** Prepares the database once. `error` holds anything that went wrong on the way. */
export function useDatabaseReady(): { ready: boolean; error: Error | null } {
  const [state, setState] = useState<{ ready: boolean; error: Error | null }>({
    ready: false,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    prepareDatabase()
      .then(() => {
        if (!cancelled) setState({ ready: true, error: null });
      })
      .catch((caught: unknown) => {
        const error = caught instanceof Error ? caught : new Error(String(caught));
        if (!cancelled) setState({ ready: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
