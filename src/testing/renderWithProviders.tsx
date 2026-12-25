import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DbProvider } from '@/db/DbProvider';
import { createTestDb } from '@/db/testing/createTestDb';
import type { Db } from '@/db/types';
import { ListaProvider } from '@/state/ListaProvider';
import { PedidosProvider, usePedidos, type Pedido } from '@/state/PedidosProvider';
import { SorteioProvider } from '@/state/SorteioProvider';
import { VistosProvider } from '@/state/VistosProvider';

type Options = { db?: Db };

/** The room the app has on the phone it is made for. */
const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 699 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/**
 * Renders `ui` inside the app's providers: a database (a fresh in-memory one unless `db` is
 * given), the marked countries, what the draw remembers and the requests to the map. `pedir` makes a request as another
 * screen would, and `pedidos` collects the ones nobody was listening to. For tests only.
 */
export async function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const db = options.db ?? createTestDb();
  const link: { pedir: (pedido: Pedido) => void } = { pedir: () => {} };
  function Link() {
    link.pedir = usePedidos().pedir;
    return null;
  }
  const result = await render(
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={METRICS}>
        <DbProvider db={db}>
          <VistosProvider>
            <SorteioProvider>
              <ListaProvider>
                <PedidosProvider>
                  <Link />
                  {ui}
                </PedidosProvider>
              </ListaProvider>
            </SorteioProvider>
          </VistosProvider>
        </DbProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>,
  );
  return { ...result, db, pedir: (pedido: Pedido) => link.pedir(pedido) };
}
