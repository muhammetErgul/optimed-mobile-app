import type { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LabMetric, MetricFlag } from '@optimed/shared';
import { Badge, Text, type BadgeTone } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  metric: LabMetric;
  compact?: boolean;
  selected?: boolean;
  onPress?: () => void;
}

const FLAG_TONE: Record<MetricFlag, BadgeTone> = {
  low: 'warning',
  normal: 'success',
  high: 'accent',
};

const FLAG_ICON: Record<MetricFlag, keyof typeof Ionicons.glyphMap> = {
  low: 'arrow-down-circle-outline',
  normal: 'checkmark-circle-outline',
  high: 'arrow-up-circle-outline',
};

function computeMarkerPercent(metric: LabMetric): {
  bandStartPct: number;
  bandWidthPct: number;
  markerPct: number;
} {
  const min = metric.refMin ?? 0;
  const max = metric.refMax ?? Math.max(metric.value * 1.25, 100);
  const span = Math.max(max - min, 1);
  const scaleMin = Math.max(0, min - span * 0.35);
  const scaleMax = max + span * 0.45;
  const total = Math.max(scaleMax - scaleMin, 1);

  const clamp = (val: number): number => Math.min(96, Math.max(4, val));
  const bandStartPct = clamp(((min - scaleMin) / total) * 100);
  const bandEndPct = clamp(((max - scaleMin) / total) * 100);
  const markerPct = clamp(((metric.value - scaleMin) / total) * 100);

  return {
    bandStartPct,
    bandWidthPct: Math.max(12, bandEndPct - bandStartPct),
    markerPct,
  };
}

export function LabRangeRow({ metric, compact = false, selected = false, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const hasRange = metric.refMin !== null && metric.refMax !== null;
  const rangeText = hasRange ? `${metric.refMin} – ${metric.refMax} ${metric.unit}` : '-';

  const { bandStartPct, bandWidthPct, markerPct } = computeMarkerPercent(metric);
  const abnormal = metric.flag !== 'normal';
  const valueColor = abnormal ? colors.accent : colors.textBrand;
  const statusLabel = t(`results.flag_${metric.flag}`);

  const content = (
    <View
      style={[
        styles.container,
        compact ? styles.compactPad : null,
        selected ? { backgroundColor: colors.surfaceSelected } : null,
      ]}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.titleRow}>
            {!abnormal ? (
              <View
                style={[styles.normalDot, { backgroundColor: colors.success }]}
                accessibilityElementsHidden
              />
            ) : null}
            <Text semibold tone="brand" numberOfLines={2} style={{ flexShrink: 1 }}>
              {metric.name}
            </Text>
            {abnormal ? (
              <Badge
                label={statusLabel.toLocaleUpperCase('tr-TR')}
                tone={FLAG_TONE[metric.flag]}
                icon={FLAG_ICON[metric.flag]}
              />
            ) : null}
          </View>
          <Text variant="caption" tone="secondary">
            {t('results.referenceRange', { range: rangeText })}
          </Text>
        </View>

        <View style={styles.valueBox}>
          <Text variant="bodyLarge" bold style={{ color: valueColor }}>
            {String(metric.value)}
          </Text>
          {metric.unit ? (
            <Text variant="caption" tone="secondary">
              {metric.unit}
            </Text>
          ) : null}
        </View>
      </View>

      {hasRange ? (
        <View style={[styles.track, { backgroundColor: colors.surfaceSubtle }]}>
          <View
            style={[
              styles.normalBand,
              {
                left: `${bandStartPct}%`,
                width: `${bandWidthPct}%`,
                backgroundColor: colors.infoLight,
              },
            ]}
          />
          <View
            style={[
              styles.markerDot,
              {
                left: `${markerPct}%`,
                backgroundColor: abnormal ? colors.accent : colors.info,
                borderColor: colors.surface,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${metric.name}, ${metric.value} ${metric.unit}, ${statusLabel}`}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => (pressed ? { opacity: 0.78 } : null)}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={`${metric.name}, ${metric.value} ${metric.unit}, ${statusLabel}`}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  compactPad: {
    paddingVertical: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  normalDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    flexShrink: 0,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    justifyContent: 'center',
    position: 'relative',
  },
  normalBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: radius.pill,
  },
  markerDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    marginLeft: -5,
    top: -2,
  },
});
