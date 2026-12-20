import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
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
            <Card>
              <Badge label={t(`results.type_${detailQuery.data.type}`)} tone="info" />
              <Text variant="subtitle" bold tone="brand">
                {detailQuery.data.title}
              </Text>
              {detailQuery.data.performedAt ? (
                <Text variant="caption" tone="secondary">
                  {formatAppointmentDateTimeTr(detailQuery.data.performedAt)}
                </Text>
              ) : null}
              {detailQuery.data.hospitalName ? (
                <Text variant="caption" tone="secondary">
                  {detailQuery.data.hospitalName}
                </Text>
              ) : null}
              {detailQuery.data.hasDocument ? (
                <Button
                  label={pdfMutation.isPending ? t('results.openingPdf') : t('results.openPdf')}
                  onPress={() => pdfMutation.mutate({ resultId, patientId })}
                  loading={pdfMutation.isPending}
                />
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
              {detailQuery.data.type === 'radiology' && detailQuery.data.status === 'ready' ? (
                <Button
                  label={pacsMutation.isPending ? t('results.openingPacs') : t('results.openPacs')}
                  variant="outline"
                  icon="scan-outline"
                  onPress={() => pacsMutation.mutate({ resultId, patientId })}
                  loading={pacsMutation.isPending}
                />
              ) : null}
              {pacsMutation.isError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {getErrorMessage(pacsMutation.error, t)}
                </Text>
              ) : null}
            </Card>

            {detailQuery.data.reportText ? (
              <Card>
                <Text bold tone="brand">
                  {t('results.reportHeading')}
                </Text>
                <Text>{detailQuery.data.reportText}</Text>
              </Card>
            ) : null}

            {detailQuery.data.status === 'ready' ? (
              <ResultExplanationCard resultId={resultId} patientId={patientId} />
            ) : null}

            {metrics.map((metric) => (
              <Card key={metric.code}>
                <LabRangeRow metric={metric} />
              </Card>
            ))}

            {metrics.length > 0 ? (
              <>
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
                        onPress={() => setSelectedMetricCode(metric.code)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected ? colors.primary : colors.surface,
                            borderColor: selected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          bold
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
              </>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: { gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
