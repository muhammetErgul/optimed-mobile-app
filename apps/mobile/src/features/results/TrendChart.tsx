import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { MetricHistoryResponse } from '@optimed/shared';
import { Card, Text } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { radius, spacing, useTheme } from '@/theme';
import { computeChartGeometry } from './medicationReminders';

interface Props {
  history: MetricHistoryResponse;
}

const CHART_WIDTH = 310;
const CHART_HEIGHT = 170;
const PAD_X = 28;

export function TrendChart({ history }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (history.points.length === 0) {
    return (
      <Card variant="tonal">
        <Text tone="secondary">{t('results.trendEmpty')}</Text>
      </Card>
    );
  }

  const geom = computeChartGeometry(
    history.points,
    history.refMin,
    history.refMax,
    CHART_WIDTH,
    CHART_HEIGHT,
    PAD_X,
  );

  const polylinePoints = geom.coords.map((c) => `${c.x},${c.y}`).join(' ');
  const selectedPoint =
    selectedIdx !== null ? (history.points[selectedIdx] ?? null) : null;
  const selectedCoord = selectedIdx !== null ? (geom.coords[selectedIdx] ?? null) : null;

  return (
    <Card variant="layered">
      <View style={styles.header}>
        <Text semibold tone="brand">
          {`${history.metricName}${history.unit ? ` (${history.unit})` : ''}`}
        </Text>
        {history.refMin !== null && history.refMax !== null ? (
          <Text variant="caption" tone="secondary">
            {t('results.trendNormalBand', {
              min: history.refMin,
              max: history.refMax,
              unit: history.unit,
            })}
          </Text>
        ) : null}
      </View>

      <View
        accessible
        accessibilityLabel={`${history.metricName} ${t('results.trendHeading')}`}
        style={{ alignItems: 'center', paddingTop: spacing.xs }}
      >
        <Svg width="100%" height={CHART_HEIGHT} viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}>
          {geom.refBand ? (
            <Rect
              x={PAD_X}
              y={geom.refBand.yTop}
              width={CHART_WIDTH - PAD_X * 2}
              height={geom.refBand.height}
              fill={colors.infoLight}
              rx={4}
            />
          ) : null}

          <Line
            x1={PAD_X}
            y1={CHART_HEIGHT - 22}
            x2={CHART_WIDTH - PAD_X}
            y2={CHART_HEIGHT - 22}
            stroke={colors.hairline}
            strokeWidth={1}
          />

          {geom.coords.length > 1 ? (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={colors.primary}
              strokeWidth={2.5}
            />
          ) : null}

          {geom.coords.map((c, idx) => {
            const dotColor = c.flag === 'normal' ? colors.primary : colors.accent;
            const isSelected = idx === selectedIdx;
            return (
              <Circle
                key={`dot-${idx}`}
                cx={c.x}
                cy={c.y}
                r={isSelected ? 7 : 5}
                fill={dotColor}
                stroke={isSelected ? colors.textPrimary : colors.surface}
                strokeWidth={2}
                onPress={() => setSelectedIdx(isSelected ? null : idx)}
              />
            );
          })}

          {geom.coords.map((c, idx) => (
            <Circle
              key={`hit-${idx}`}
              cx={c.x}
              cy={c.y}
              r={18}
              fill="transparent"
              onPress={() => setSelectedIdx(idx === selectedIdx ? null : idx)}
            />
          ))}

          {geom.coords.map((c, idx) => (
            <SvgText
              key={`val-${idx}`}
              x={c.x}
              y={Math.max(c.y - 10, 12)}
              fontSize="11"
              fontWeight="bold"
              fill={colors.textPrimary}
              textAnchor="middle"
            >
              {String(c.value)}
            </SvgText>
          ))}

          {geom.coords.map((c, idx) => (
            <SvgText
              key={`dt-${idx}`}
              x={c.x}
              y={CHART_HEIGHT - 6}
              fontSize="11"
              fill={colors.textSecondary}
              textAnchor="middle"
            >
              {c.dateLabel}
            </SvgText>
          ))}
        </Svg>
      </View>

      {selectedPoint && selectedCoord ? (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.selectedStrip, { backgroundColor: colors.surfaceSubtle }]}
        >
          <Text variant="caption" tone="secondary">
            {formatAppointmentDateTimeTr(selectedPoint.performedAt)}
          </Text>
          <Text semibold tone="brand">
            {`${selectedPoint.value}${history.unit ? ` ${history.unit}` : ''} · ${t(`results.flag_${selectedCoord.flag}`)}`}
          </Text>
        </View>
      ) : (
        <Text variant="caption" tone="secondary">
          {t('results.trendTapHint')}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 2,
  },
  selectedStrip: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    gap: 2,
  },
});
