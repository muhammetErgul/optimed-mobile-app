import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { spacing, useTheme } from '@/theme';
import { useIsOnline } from '@/hooks/useIsOnline';
import { Text } from './ui';

export function OfflineBanner() {
  const isOnline = useIsOnline();
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (isOnline) return null;
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: colors.error }]}
    >
      <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
        {t('common.offlineBanner')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: 'center' },
});
