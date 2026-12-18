import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { CONTINENTES, type Filtro } from '@/domain/paises';
import { colors, fontFamilies, spacing } from '@/theme/tokens';
import { AppText } from '@/ui/AppText';

type Props = { escolhido: Filtro; onEscolher: (filtro: Filtro) => void };

const OPCOES: { id: Filtro; nome: string }[] = [{ id: 'todos', nome: 'Todos' }, ...CONTINENTES];

/** A row of continents to filter a list by. It scrolls sideways, without a scroll bar. */
export function ContinenteChips({ escolhido, onEscolher }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.chips}
      keyboardShouldPersistTaps="handled"
    >
      {OPCOES.map((opcao) => {
        const on = opcao.id === escolhido;
        return (
          <Pressable
            key={opcao.id}
            role="button"
            accessibilityState={{ selected: on }}
            onPress={() => onEscolher(opcao.id)}
            style={[styles.chip, on && styles.chipOn]}
            testID={`chip-${opcao.id}`}
          >
            <AppText
              variant="body"
              color={on ? colors.onAccent : colors.text}
              style={on ? styles.labelOn : styles.label}
            >
              {opcao.nome}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A fixed height: a horizontal list would otherwise be squeezed by the list under it.
  scroll: { flexGrow: 0, flexShrink: 0, height: 48, marginTop: spacing.md },
  chips: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  chip: {
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { fontFamily: fontFamilies.medium },
  labelOn: { fontFamily: fontFamilies.semiBold },
});
