import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { LabMetric } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { ResultExplanationCard } from '@/features/ai/ResultExplanationCard';
import { LabRangeRow } from '@/features/results/LabRangeRow';
import { TrendChart } from '@/features/results/TrendChart';
import {
  useMetricHistory,
  useOpenPacsViewer,
  useOpenResultPdf,
  useResultDetail,
} from '@/features/results/useClinicalData';
import { getErrorMessage } from '@/lib/errorMessages';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const EMPTY_METRICS: readonly LabMetric[] = [];

export default function ResultDetailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; patientId?: string }>();
  const resultId = typeof params.id === 'string' ? params.id : '';
  const patientId = typeof params.patientId === 'string' ? params.patientId : null;

  const detailQuery = useResultDetail(resultId, patientId);
  const pdfMutation = useOpenResultPdf();
  const pacsMutation = useOpenPacsViewer();

  const metrics = detailQuery.data?.metrics ?? EMPTY_METRICS;
  const [selectedMetricCode, setSelectedMetricCode] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedMetricCode && metrics.length > 0) {
      setSelectedMetricCode(metrics[0]!.code);
    }
  }, [metrics, selectedMetricCode]);

  const historyQuery = useMetricHistory(selectedMetricCode, patientId);

  const showPacs =
    detailQuery.data?.type === 'radiology' && detailQuery.data?.status === 'ready';
  const hasActions = Boolean(detailQuery.data?.hasDocument || showPacs);

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('results.detailTitle')} onBack={() => router.back()} />

      <QueryState
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        error={detailQuery.error}
        isEmpty={!detailQuery.data}
        onRetry={() => void detailQuery.refetch()}
        emptyTitle={t('errors.result_not_found')}
      >
        {detailQuery.data ? (
          <>
            {/* Compact layered clinical summary header */}
            <Card variant="layered" style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <Badge label={t(`results.type_${detailQuery.data.type}`)} tone="info" />
                {detailQuery.data.performedAt ? (
                  <Text variant="caption" tone="secondary">
                    {formatAppointmentDateTimeTr(detailQuery.data.performedAt)}
                  </Text>
                ) : null}
              </View>

              <View style={{ gap: 4 }}>
                <Text variant="title" bold tone="brand">
                  {detailQuery.data.title}
                </Text>
                {detailQuery.data.hospitalName ? (
                  <View style={styles.locationRow}>
                    <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
                    <Text variant="caption" tone="secondary">
                      {detailQuery.data.hospitalName}
                    </Text>
                  </View>
                ) : null}
              </View>

              {hasActions ? (
                <View style={styles.actionRow}>
                  {detailQuery.data.hasDocument ? (
                    <View style={styles.actionItem}>
                      <Button
                        label={
                          pdfMutation.isPending ? t('results.openingPdf') : t('results.openPdf')
                        }
                        icon="document-text-outline"
                        onPress={() => pdfMutation.mutate({ resultId, patientId })}
                        loading={pdfMutation.isPending}
                      />
                    </View>
                  ) : null}
                  {showPacs ? (
                    <View style={styles.actionItem}>
                      <Button
                        label={
                          pacsMutation.isPending ? t('results.openingPacs') : t('results.openPacs')
                        }
                        variant="outline"
                        icon="scan-outline"
                        onPress={() => pacsMutation.mutate({ resultId, patientId })}
                        loading={pacsMutation.isPending}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}

              {pdfMutation.isError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {getErrorMessage(pdfMutation.error, t)}
                </Text>
              ) : null}
              {pdfMutation.data === false ? (
                <Text variant="caption" tone="secondary">
                  {t('results.pdfUnsupported')}
                </Text>
              ) : null}
              {pacsMutation.isError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {getErrorMessage(pacsMutation.error, t)}
                </Text>
              ) : null}
            </Card>

            {/* Primary clinical data first: single grouped card for all metrics */}
            {metrics.length > 0 ? (
              <Card variant="layered" style={styles.metricsCard}>
                {metrics.map((metric, idx) => {
                  const selected = metric.code === selectedMetricCode;
                  return (
                    <View
                      key={metric.code}
                      style={[
                        styles.metricItem,
                        idx < metrics.length - 1
                          ? { borderBottomWidth: 1, borderBottomColor: colors.hairline }
                          : null,
                      ]}
                    >
                      <LabRangeRow
                        metric={metric}
                        compact
                        selected={selected}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setSelectedMetricCode(metric.code);
                        }}
                      />
                    </View>
                  );
                })}
              </Card>
            ) : null}

            {/* Clean tonal reading block for radiology/clinical report text */}
            {detailQuery.data.reportText ? (
              <Card variant="tonal" style={styles.reportCard}>
                <Text semibold tone="brand">
                  {t('results.reportHeading')}
                </Text>
                <Text style={styles.reportText}>{detailQuery.data.reportText}</Text>
              </Card>
            ) : null}

            {/* Collapsible AI explanation stays tucked until needed */}
            {detailQuery.data.status === 'ready' ? (
              <ResultExplanationCard resultId={resultId} patientId={patientId} />
            ) : null}

            {/* Interactive metric history trend */}
            {metrics.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
                  {t('results.trendHeading')}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {metrics.map((metric) => {
                    const selected = metric.code === selectedMetricCode;
                    return (
                      <Pressable
                        key={metric.code}
                        accessibilityRole="radio"
                        accessibilityLabel={metric.name}
                        accessibilityState={{ selected }}
                        onPress={() => {
                          if (!selected) {
                            triggerSelectionHaptic();
                            setSelectedMetricCode(metric.code);
                          }
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected ? colors.primary : colors.surfaceSubtle,
                          },
                        ]}
                      >
                        <Text
                          variant="caption"
                          semibold
                          style={{
                            color: selected ? colors.textOnPrimary : colors.textBrand,
                          }}
                        >
                          {metric.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {historyQuery.data ? <TrendChart history={historyQuery.data} /> : null}
              </View>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    gap: spacing.sm + 2,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: 2,
  },
  actionItem: {
    flexGrow: 1,
    flexBasis: '46%',
  },
  metricsCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  metricItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  reportCard: {
    gap: spacing.xs + 2,
  },
  reportText: {
    lineHeight: 24,
  },
  chipRow: {
    gap: spacing.xs + 2,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET - 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
});
