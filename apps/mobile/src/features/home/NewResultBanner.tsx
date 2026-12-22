import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, PressableScale, Text } from '@/components/ui';
import { useResultsList } from '@/features/results/useClinicalData';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

/**
 * Compact privacy-safe summary banner on the Home screen when a ready result exists.
 * Never displays clinical measurement values or interpretations.
 */
export function NewResultBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const resultsQuery = useResultsList(null);

  if (resultsQuery.isLoading || resultsQuery.isError) return null;

  const readyResults = (resultsQuery.data?.items ?? []).filter((item) => item.status === 'ready');
  const latest = readyResults[0];
  if (!latest) return null;

  const metaLine = latest.hospitalName
    ? `${latest.title} · ${latest.hospitalName}`
    : latest.title;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t('home.newResultTitle')} — ${latest.title}`}
      haptic
      onPress={() => router.navigate('/results')}
    >
      <Card variant="featured" style={styles.card}>
        <View style={[styles.iconTile, { backgroundColor: colors.successLight }]}>
          <Ionicons
            name={latest.type === 'radiology' ? 'scan-outline' : 'flask-outline'}
            size={22}
            color={colors.success}
          />
        </View>

        <View style={styles.copy}>
          <Text bold tone="brand" numberOfLines={2} style={styles.title}>
            {t('home.newResultTitle')}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {metaLine}
          </Text>
        </View>

        <View style={[styles.actionPill, { backgroundColor: colors.primaryLight }]}>
          <Text variant="caption" bold tone="brand" numberOfLines={1}>
            {t('home.newResultAction')}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    lineHeight: 20,
  },
  actionPill: {
    flexShrink: 0,
    minHeight: MIN_TOUCH_TARGET - 8,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
