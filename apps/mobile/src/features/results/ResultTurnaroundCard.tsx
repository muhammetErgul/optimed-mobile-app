import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export function ResultTurnaroundCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const rows: readonly {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
  }[] = [
    {
      icon: 'flask-outline',
      label: t('results.turnaroundBiochemLabel'),
      value: t('results.turnaroundBiochemValue'),
    },
    {
      icon: 'water-outline',
      label: t('results.turnaroundHormoneLabel'),
      value: t('results.turnaroundHormoneValue'),
    },
    {
      icon: 'eyedrop-outline',
      label: t('results.turnaroundMicroLabel'),
      value: t('results.turnaroundMicroValue'),
    },
    {
      icon: 'scan-outline',
      label: t('results.turnaroundRadiologyLabel'),
      value: t('results.turnaroundRadiologyValue'),
    },
  ];

  return (
    <View style={[styles.strip, { backgroundColor: colors.surfaceSubtle }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('results.turnaroundTitle')}
        accessibilityState={{ expanded }}
        onPress={() => {
          triggerSelectionHaptic();
          setExpanded((prev) => !prev);
        }}
        style={styles.headerHit}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.infoLight }]}>
          <Ionicons name="time-outline" size={16} color={colors.info} />
        </View>
        <Text variant="caption" semibold tone="brand" style={{ flex: 1 }} numberOfLines={1}>
          {t('results.turnaroundTitle')}
        </Text>
        <View style={styles.toggleChip}>
          <Text variant="caption" semibold style={{ color: colors.info }}>
            {expanded ? t('results.turnaroundToggleHide') : t('results.turnaroundToggleShow')}
          </Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={15} color={colors.info} />
        </View>
      </Pressable>

      {expanded ? (
        <View style={[styles.detailsBox, { borderTopColor: colors.hairline }]}>
          <Text variant="caption" tone="secondary">
            {t('results.turnaroundSubtitle')}
          </Text>

          {rows.map((row) => (
            <View key={row.label} style={styles.rowItem}>
              <Ionicons name={row.icon} size={16} color={colors.info} />
              <Text variant="caption" style={{ flex: 1 }}>
                {row.label}
              </Text>
              <Text variant="caption" semibold tone="brand">
                {row.value}
              </Text>
            </View>
          ))}

          <View style={[styles.disclaimerBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="notifications-outline" size={15} color={colors.accent} />
            <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
              {t('results.turnaroundDisclaimer')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs,
  },
  headerHit: {
    minHeight: MIN_TOUCH_TARGET - 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailsBox: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginTop: 2,
  },
});
