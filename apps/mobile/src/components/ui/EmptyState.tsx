import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

interface Props {
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon = 'information-circle-outline',
  actionLabel,
  onAction,
}: Props) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityRole="summary" style={styles.container}>
      <View style={[styles.iconBadge, { backgroundColor: colors.primaryLight }]}>
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <Text variant="subtitle" bold style={styles.centered}>
        {title}
      </Text>
      {description ? (
        <Text tone="secondary" style={styles.centered}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="outline" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  centered: { textAlign: 'center' },
});
