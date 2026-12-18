import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';
import { Screen } from '@/ui/Screen';

type Props = { title: string; note: string };

/** Stands in for a tab whose screen is not built yet. */
export function ComingSoonScreen({ title, note }: Props) {
  return (
    <Screen>
      <View style={styles.content}>
        <AppText variant="title">{title}</AppText>
        <AppText variant="body" color={colors.textMuted}>
          {note}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.sm },
});
