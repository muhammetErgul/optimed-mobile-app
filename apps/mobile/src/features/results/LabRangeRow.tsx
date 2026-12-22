import type { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LabMetric, MetricFlag } from '@optimed/shared';
import { Badge, Text, type BadgeTone } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  metric: LabMetric;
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

export function LabRangeRow({ metric }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const hasRange = metric.refMin !== null && metric.refMax !== null;
  const rangeText = hasRange ? `${metric.refMin} – ${metric.refMax} ${metric.unit}` : '-';

  const { bandStartPct, bandWidthPct, markerPct } = computeMarkerPercent(metric);
  const abnormal = metric.flag !== 'normal';
  const valueColor = abnormal ? colors.accent : colors.textBrand;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.titleRow}>
            <Text bold tone="brand">
              {metric.name}
            </Text>
            <Badge
              label={t(`results.flag_${metric.flag}`).toLocaleUpperCase('tr-TR')}
              tone={FLAG_TONE[metric.flag]}
              icon={FLAG_ICON[metric.flag]}
            />
          </View>
          <Text variant="caption" tone="secondary">
            {t('results.referenceRange', { range: rangeText })}
          </Text>
        </View>

        <View style={styles.valueBox}>
          <Text variant="subtitle" bold style={{ color: valueColor }}>
            {String(metric.value)}
          </Text>
          <Text variant="caption" tone="secondary">
            {metric.unit}
          </Text>
        </View>
      </View>

      {hasRange ? (
        <View style={[styles.track, { backgroundColor: colors.background }]}>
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
              styles.marker,
              {
                left: `${markerPct}%`,
                backgroundColor: abnormal ? colors.accent : colors.info,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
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
    gap: spacing.xs,
  },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  normalBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: radius.pill,
  },
  marker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 5,
    borderRadius: 2,
  },
});
