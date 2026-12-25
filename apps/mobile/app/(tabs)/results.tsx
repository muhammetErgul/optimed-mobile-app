import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ResultSummary, ResultTypeName } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Card, PressableScale, Screen, Text } from '@/components/ui';
import {
  formatAppointmentDateTimeTr,
  formatShortDayMonthTr,
  formatSlotTimeTr,
} from '@/features/appointments/dateSlots';
import { useMyNotifications } from '@/features/notifications/useNotifications';
import { LabRangeRow } from '@/features/results/LabRangeRow';
import { PatientContextBar } from '@/features/results/PatientContextBar';
import { ResultTurnaroundCard } from '@/features/results/ResultTurnaroundCard';
import {
  useAccessiblePatients,
  useOpenResultPdf,
  usePrescriptionsList,
  useResultDetail,
  useResultsList,
} from '@/features/results/useClinicalData';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { usePatientContextStore } from '@/store/patientContextStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

type FilterChip = 'all' | 'laboratory' | 'radiology' | 'prescriptions';

const TYPE_ICONS: Record<ResultTypeName, keyof typeof Ionicons.glyphMap> = {
  laboratory: 'flask-outline',
  radiology: 'scan-outline',
  report: 'document-text-outline',
};

function FeaturedLabCard({
  summary,
  patientId,
  onOpenDetail,
}: {
  summary: ResultSummary;
  patientId: string | null;
  onOpenDetail: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const detailQuery = useResultDetail(summary.id, patientId);
  const pdfMutation = useOpenResultPdf();

  const previewMetrics = (detailQuery.data?.metrics ?? []).slice(0, 2);

  return (
    <Card variant="layered" style={styles.featuredCard}>
      <View style={styles.featuredTop}>
        <Badge
          label={t('results.readyBadge')}
          tone={summary.hasAbnormal ? 'warning' : 'success'}
          icon="checkmark-circle"
        />
        {summary.hasDocument ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('results.openPdf')}
            haptic="light"
            onPress={() => pdfMutation.mutate({ resultId: summary.id, patientId })}
            style={[
              styles.pdfRoundButton,
              {
                backgroundColor: colors.infoLight,
              },
            ]}
          >
            <Ionicons name="document-text-outline" size={18} color={colors.info} />
          </PressableScale>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={summary.title}
        onPress={onOpenDetail}
        style={({ pressed }) => [styles.featuredBody, pressed ? { opacity: 0.82 } : null]}
      >
        <View style={{ gap: 2 }}>
          <Text variant="subtitle" bold tone="brand">
            {summary.title}
          </Text>
          <Text variant="caption" tone="secondary">
            {[
              summary.performedAt ? formatAppointmentDateTimeTr(summary.performedAt) : null,
              summary.hospitalName,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>

        {previewMetrics.length > 0 ? (
          <View style={[styles.metricsPreview, { borderTopColor: colors.hairline }]}>
            {previewMetrics.map((metric, idx) => (
              <View
                key={metric.code}
                style={[
                  styles.previewMetricItem,
                  idx < previewMetrics.length - 1
                    ? { borderBottomWidth: 1, borderBottomColor: colors.hairline }
                    : null,
                ]}
              >
                <LabRangeRow metric={metric} compact />
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    </Card>
  );
}

export default function ResultsAndPrescriptionsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<FilterChip>('all');

  const selectedPatientId = usePatientContextStore((state) => state.selectedPatientId);
  const accessible = useAccessiblePatients();
  const resultsQuery = useResultsList(selectedPatientId);
  const prescriptionsQuery = usePrescriptionsList(selectedPatientId);
  useMyNotifications();

  const filteredResults = useMemo(() => {
    const all = resultsQuery.data?.items ?? [];
    if (filter === 'laboratory') return all.filter((item) => item.type === 'laboratory');
    if (filter === 'radiology') return all.filter((item) => item.type === 'radiology');
    return all;
  }, [filter, resultsQuery.data?.items]);

  const featuredLab =
    filter !== 'radiology'
      ? filteredResults.find((item) => item.type === 'laboratory' && item.status !== 'pending')
      : undefined;
  const remainingResults = featuredLab
    ? filteredResults.filter((item) => item.id !== featuredLab.id)
    : filteredResults;

  const prescriptionItems = prescriptionsQuery.data?.items ?? [];

  const chips: readonly { key: FilterChip; label: string }[] = [
    { key: 'all', label: t('results.filterAll') },
    { key: 'laboratory', label: t('results.filterLab') },
    { key: 'radiology', label: t('results.filterRadiology') },
    { key: 'prescriptions', label: t('results.filterPrescriptions') },
  ];

  const openResult = (id: string): void => {
    router.push({
      pathname: '/results/[id]',
      params: {
        id,
        ...(selectedPatientId ? { patientId: selectedPatientId } : {}),
      },
    });
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('features.resultsTitle')}
        actionIcon="notifications-outline"
        actionLabel={t('notifications.title')}
        onAction={() => router.push('/notifications')}
      />

      <PatientContextBar accessible={accessible.data} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {chips.map((chip) => {
          const active = filter === chip.key;
          return (
            <Pressable
              key={chip.key}
              accessibilityRole="tab"
              accessibilityLabel={chip.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) {
                  triggerSelectionHaptic();
                  setFilter(chip.key);
                }
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                },
              ]}
            >
              <Text
                variant="caption"
                semibold
                style={{ color: active ? colors.textOnPrimary : colors.textSecondary }}
              >
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {filter !== 'prescriptions' ? (
        <QueryState
          isLoading={resultsQuery.isLoading}
          isError={resultsQuery.isError}
          error={resultsQuery.error}
          isEmpty={filteredResults.length === 0}
          onRetry={() => void resultsQuery.refetch()}
          emptyTitle={t('features.resultsEmptyTitle')}
          emptyDescription={t('features.resultsEmptyText')}
        >
          {featuredLab ? (
            <FeaturedLabCard
              summary={featuredLab}
              patientId={selectedPatientId}
              onOpenDetail={() => openResult(featuredLab.id)}
            />
          ) : null}

          {remainingResults.length > 0 ? (
            <Card variant="layered" style={styles.groupedCard}>
              {remainingResults.map((item, idx) => {
                const isPending = item.status === 'pending';
                const statusDotColor = isPending
                  ? colors.info
                  : item.hasAbnormal
                    ? colors.warning
                    : colors.success;
                const metaParts = [
                  item.hospitalName,
                  item.performedAt ? formatShortDayMonthTr(item.performedAt) : null,
                ].filter(Boolean);

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    disabled={isPending}
                    onPress={() => {
                      if (!isPending) {
                        triggerSelectionHaptic();
                        openResult(item.id);
                      }
                    }}
                    style={({ pressed }) => [
                      styles.listRow,
                      idx < remainingResults.length - 1
                        ? { borderBottomWidth: 1, borderBottomColor: colors.hairline }
                        : null,
                      pressed && !isPending ? { backgroundColor: colors.surfaceSelected } : null,
                    ]}
                  >
                    <View
                      style={[
                        styles.typeIconTile,
                        { backgroundColor: isPending ? colors.surfaceSubtle : colors.infoLight },
                      ]}
                    >
                      <Ionicons
                        name={TYPE_ICONS[item.type]}
                        size={20}
                        color={isPending ? colors.textSecondary : colors.info}
                      />
                    </View>

                    <View style={{ flex: 1, gap: 2 }}>
                      <Text semibold tone="brand" numberOfLines={2}>
                        {item.title}
                      </Text>
                      {metaParts.length > 0 ? (
                        <Text variant="caption" tone="secondary" numberOfLines={1}>
                          {metaParts.join(' · ')}
                        </Text>
                      ) : null}
                      {isPending && item.estimatedReadyAt ? (
                        <Text variant="caption" semibold style={{ color: colors.info }}>
                          {t('results.estimatedReadyLabel', {
                            time: formatSlotTimeTr(item.estimatedReadyAt),
                          })}
                        </Text>
                      ) : null}
                      {isPending ? (
                        <Text variant="caption" tone="secondary" numberOfLines={2}>
                          {t('results.pendingAutoNotifyNote')}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.trailingCol}>
                      {isPending ? (
                        <Badge label={t('results.pendingBadge')} tone="info" />
                      ) : item.hasAbnormal ? (
                        <View
                          style={[styles.statusDot, { backgroundColor: statusDotColor }]}
                          accessibilityLabel={t('results.readyBadge')}
                        />
                      ) : (
                        <View
                          style={[styles.statusDot, { backgroundColor: statusDotColor }]}
                          accessibilityLabel={t('results.readyBadge')}
                        />
                      )}
                      {!isPending ? (
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          ) : null}
        </QueryState>
      ) : (
        <QueryState
          isLoading={prescriptionsQuery.isLoading}
          isError={prescriptionsQuery.isError}
          error={prescriptionsQuery.error}
          isEmpty={prescriptionItems.length === 0}
          onRetry={() => void prescriptionsQuery.refetch()}
          emptyTitle={t('results.prescriptionsEmptyTitle')}
          emptyDescription={t('results.prescriptionsEmptyText')}
        >
          <Card variant="layered" style={styles.groupedCard}>
            {prescriptionItems.map((rx, idx) => {
              const metaParts = [rx.doctorName, formatShortDayMonthTr(rx.issuedAt)].filter(Boolean);
              return (
                <Pressable
                  key={rx.id}
                  accessibilityRole="button"
                  accessibilityLabel={rx.departmentName ?? t('results.prescriptionDetailTitle')}
                  onPress={() => {
                    triggerSelectionHaptic();
                    router.push({
                      pathname: '/prescriptions/[id]',
                      params: {
                        id: rx.id,
                        ...(selectedPatientId ? { patientId: selectedPatientId } : {}),
                      },
                    });
                  }}
                  style={({ pressed }) => [
                    styles.listRow,
                    idx < prescriptionItems.length - 1
                      ? { borderBottomWidth: 1, borderBottomColor: colors.hairline }
                      : null,
                    pressed ? { backgroundColor: colors.surfaceSelected } : null,
                  ]}
                >
                  <View style={[styles.typeIconTile, { backgroundColor: colors.primaryLight }]}>
                    <Ionicons name="document-text-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text semibold tone="brand" numberOfLines={1}>
                      {rx.departmentName ?? t('results.prescriptionDetailTitle')}
                    </Text>
                    {metaParts.length > 0 ? (
                      <Text variant="caption" tone="secondary" numberOfLines={1}>
                        {metaParts.join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.trailingCol}>
                    <Badge
                      label={t('results.medicationCount', { count: rx.medicationCount })}
                      tone="info"
                    />
                    <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </QueryState>
      )}

      <ResultTurnaroundCard />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    gap: spacing.xs + 2,
  },
  filterChip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredCard: {
    gap: spacing.sm,
  },
  featuredTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featuredBody: {
    gap: spacing.sm,
  },
  pdfRoundButton: {
    width: MIN_TOUCH_TARGET - 4,
    height: MIN_TOUCH_TARGET - 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsPreview: {
    borderTopWidth: 1,
    paddingTop: spacing.xs,
  },
  previewMetricItem: {
    paddingVertical: spacing.sm,
  },
  groupedCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  listRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  typeIconTile: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trailingCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
