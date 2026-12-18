import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

import type { GlobeStats } from '@/features/globo/Globe';
import { colors, radius, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

/** How often the numbers on screen are refreshed, in ms. */
const REFRESH_MS = 500;

type Reading = { fps: number; slowestMs: number; buildMs: number; points: number; high: boolean };

const comma = (value: number, digits: number) => value.toFixed(digits).replace('.', ',');

/**
 * Temporary: measures how smoothly the globe moves on this phone (frames per second, the slowest
 * frame, and what the globe itself cost), to decide how the map is drawn. Leaves with the test.
 */
export function SmoothnessPanel({ stats }: { stats: GlobeStats }) {
  const frames = useSharedValue(0);
  const elapsed = useSharedValue(0);
  const slowest = useSharedValue(0);
  const [reading, setReading] = useState<Reading | null>(null);

  useFrameCallback((info) => {
    const step = info.timeSincePreviousFrame;
    if (step === null) return;
    frames.set(frames.get() + 1);
    elapsed.set(elapsed.get() + step);
    if (step > slowest.get()) slowest.set(step);
  });

  useEffect(() => {
    const timer = setInterval(() => {
      if (elapsed.get() > 0) {
        setReading({
          fps: (frames.get() * 1000) / elapsed.get(),
          slowestMs: slowest.get(),
          buildMs: stats.buildMs.get(),
          points: stats.points.get(),
          high: stats.highDetail.get(),
        });
      }
      frames.set(0);
      elapsed.set(0);
      slowest.set(0);
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [frames, elapsed, slowest, stats]);

  const rows: [string, string][] = reading
    ? [
        ['Quadros por segundo', comma(reading.fps, 0)],
        ['Quadro mais lento', `${comma(reading.slowestMs, 1)} ms`],
        ['Tempo do globo por quadro', `${comma(reading.buildMs, 1)} ms`],
        ['Pontos desenhados', reading.points.toLocaleString('pt-BR')],
        ['Contornos', reading.high ? 'detalhados' : 'simples'],
      ]
    : [];

  return (
    <View style={styles.panel} testID="smoothness-panel">
      <AppText variant="overline" color={colors.textMuted}>
        TESTE DE FLUIDEZ
      </AppText>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <AppText variant="caption" color={colors.textMuted}>
            {label}
          </AppText>
          <AppText variant="caption">{value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: 2,
    // Room for the five rows, so the globe above does not jump when the first reading arrives.
    minHeight: 132,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
