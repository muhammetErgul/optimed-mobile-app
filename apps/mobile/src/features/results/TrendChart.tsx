import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { MetricHistoryResponse } from '@optimed/shared';
import { Card, Text } from '@/components/ui';
import { spacing, useTheme } from '@/theme';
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

  if (history.points.length === 0) {
    return (
      <Card>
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

  return (
    <Card>
      <Text bold tone="brand">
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
              fill={colors.primaryLight}
              rx={4}
            />
          ) : null}

          <Line
            x1={PAD_X}
            y1={CHART_HEIGHT - 22}
            x2={CHART_WIDTH - PAD_X}
            y2={CHART_HEIGHT - 22}
            stroke={colors.border}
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
            return (
              <Circle
                key={`dot-${idx}`}
                cx={c.x}
                cy={c.y}
                r={5}
                fill={dotColor}
                stroke={colors.surface}
                strokeWidth={2}
              />
            );
          })}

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
    </Card>
  );
}
