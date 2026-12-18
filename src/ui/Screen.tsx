import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';

type Props = { children: ReactNode; testID?: string };

/** The frame of a tab's screen: the app background, clear of the status bar. */
export function Screen({ children, testID }: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View testID={testID} style={[styles.screen, { paddingTop: top }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
