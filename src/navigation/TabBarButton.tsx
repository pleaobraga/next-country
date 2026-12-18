import { Pressable, StyleSheet } from 'react-native';
import type { BottomTabBarButtonProps } from 'expo-router/js-tabs';

/**
 * One tab of the bottom bar. The navigator hands over the accessibility fields, which are passed
 * on untouched; the tab in use is told apart by the accent colour of its icon and label.
 */
export function TabBarButton(props: BottomTabBarButtonProps) {
  const { children, onPress, onLongPress, testID, style, role } = props;
  return (
    <Pressable
      role={role}
      aria-label={props['aria-label']}
      aria-selected={props['aria-selected'] === true}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[style, styles.tab]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { paddingTop: 10 },
});
