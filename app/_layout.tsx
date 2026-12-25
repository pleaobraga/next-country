import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getDb, useDatabaseReady } from '@/db/client';
import { DbProvider } from '@/db/DbProvider';
import { StartupErrorScreen } from '@/errors/StartupErrorScreen';
import { ListaProvider } from '@/state/ListaProvider';
import { PedidosProvider } from '@/state/PedidosProvider';
import { SorteioProvider } from '@/state/SorteioProvider';
import { VistosProvider } from '@/state/VistosProvider';
import { useAppFonts } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

export default function RootLayout() {
  const fonts = useAppFonts();
  const database = useDatabaseReady();

  // The fonts are bundled with the app and the database lives on the phone: failing to load
  // either means a broken build or a broken install.
  const error = fonts.error ?? database.error;
  if (error) {
    return <StartupErrorScreen error={error} />;
  }

  if (!fonts.loaded || !database.ready) {
    return <View style={styles.root} />;
  }

  return (
    // Gesture Handler needs this view around everything it recognizes gestures in (the globe).
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <DbProvider db={getDb()}>
        <VistosProvider>
          <SorteioProvider>
            <ListaProvider>
              <PedidosProvider>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.background },
                  }}
                >
                  <Stack.Screen name="index" />
                  <Stack.Screen name="paises" options={{ animation: 'slide_from_right' }} />
                  <Stack.Screen name="sortear" options={{ animation: 'slide_from_bottom' }} />
                </Stack>
              </PedidosProvider>
            </ListaProvider>
          </SorteioProvider>
        </VistosProvider>
      </DbProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background } });
