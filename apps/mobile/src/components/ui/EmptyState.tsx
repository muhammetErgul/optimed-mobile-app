import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

interface Props {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: Props) {
  return (
    <View accessible accessibilityRole="summary" style={styles.container}>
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
  centered: { textAlign: 'center' },
});
