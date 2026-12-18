import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

type Props = { error: Error };

/**
 * Full-screen fallback for when the app cannot start: the bundled fonts cannot be loaded, or the
 * database cannot be opened or prepared.
 */
export function StartupErrorScreen({ error }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <View style={styles.screen}>
      <AppText variant="heading">O app não conseguiu abrir</AppText>
      <AppText variant="body" color={colors.textMuted} testID="startup-error-message">
        {error.message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
    gap: spacing.md,
    justifyContent: 'center',
  },
});
