import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

interface Props {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Bir sorun oluştu',
  message = 'İşlem tamamlanamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.',
  onRetry,
}: Props) {
  return (
    <View accessible accessibilityRole="alert" style={styles.container}>
      <Text variant="subtitle" bold tone="error" style={styles.centered}>
        {title}
      </Text>
      <Text tone="secondary" style={styles.centered}>
        {message}
      </Text>
      {onRetry ? <Button label="Tekrar dene" onPress={onRetry} variant="outline" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  centered: { textAlign: 'center' },
});
