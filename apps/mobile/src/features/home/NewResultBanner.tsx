import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PressableScale, Text } from '@/components/ui';
import { useResultsList } from '@/features/results/useClinicalData';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

/**
 * Compact privacy-safe tonal notification strip on the Home screen when a ready result exists.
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
      style={[styles.strip, { backgroundColor: colors.successLight }]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
        <Ionicons
          name={latest.type === 'radiology' ? 'scan-outline' : 'flask-outline'}
          size={20}
          color={colors.success}
        />
      </View>

      <View style={styles.copy}>
        <Text semibold style={[styles.title, { color: colors.success }]} numberOfLines={2}>
          {t('home.newResultTitle')}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {metaLine}
        </Text>
      </View>

      <View style={[styles.actionPill, { backgroundColor: colors.surface }]}>
        <Text variant="caption" bold tone="brand" numberOfLines={1}>
          {t('home.newResultAction')}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={colors.primary} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    minHeight: MIN_TOUCH_TARGET - 10,
    paddingHorizontal: spacing.sm + 3,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
