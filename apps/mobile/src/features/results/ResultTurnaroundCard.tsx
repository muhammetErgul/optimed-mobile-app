import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Text } from '@/components/ui';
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
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('results.turnaroundTitle')}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.headerHit}
      >
        <View style={[styles.iconTile, { backgroundColor: colors.infoLight }]}>
          <Ionicons name="time-outline" size={20} color={colors.info} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text bold tone="brand">
            {t('results.turnaroundTitle')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('results.turnaroundSubtitle')}
          </Text>
        </View>
        <View style={styles.toggleChip}>
          <Text variant="caption" bold style={{ color: colors.info }}>
            {expanded ? t('results.turnaroundToggleHide') : t('results.turnaroundToggleShow')}
          </Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.info} />
        </View>
      </Pressable>

      {expanded ? (
        <View style={[styles.detailsBox, { borderTopColor: colors.border }]}>
          {rows.map((row) => (
            <View key={row.label} style={styles.rowItem}>
              <Ionicons name={row.icon} size={17} color={colors.info} />
              <Text variant="caption" style={{ flex: 1 }}>
                {row.label}
              </Text>
              <Text variant="caption" bold tone="brand">
                {row.value}
              </Text>
            </View>
          ))}

          <View
            style={[
              styles.disclaimerBox,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <Ionicons name="notifications-outline" size={16} color={colors.accent} />
            <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
              {t('results.turnaroundDisclaimer')}
            </Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  headerHit: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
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
    gap: spacing.sm,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 2,
  },
});
