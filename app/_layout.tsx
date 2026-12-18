import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { StartupErrorScreen } from '@/errors/StartupErrorScreen';
import { useAppFonts } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

export default function RootLayout() {
  const fonts = useAppFonts();

  // The fonts are bundled with the app: failing to load them means a broken build.
  if (fonts.error) {
    return <StartupErrorScreen error={fonts.error} />;
  }

  if (!fonts.loaded) {
    return <View style={styles.root} />;
  }

  return (
    // Gesture Handler needs this view around everything it recognizes gestures in (the globe).
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background } });
