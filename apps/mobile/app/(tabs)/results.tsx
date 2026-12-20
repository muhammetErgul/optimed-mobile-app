import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ResultSummary, ResultTypeName } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Card, Screen, Text } from '@/components/ui';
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
    <Card>
      <View style={styles.featuredTop}>
        <Badge label={t('results.readyBadge')} tone="success" icon="checkmark-circle" />
        {summary.hasDocument ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('results.openPdf')}
            onPress={() => pdfMutation.mutate({ resultId: summary.id, patientId })}
            style={({ pressed }) => [
              styles.pdfRoundButton,
              {
                borderColor: colors.info,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="document-text" size={18} color={colors.info} />
          </Pressable>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={summary.title}
        onPress={onOpenDetail}
        style={({ pressed }) => [styles.featuredBody, pressed ? { opacity: 0.85 } : null]}
      >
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

        {previewMetrics.length > 0 ? (
          <View style={styles.metricsPreview}>
            {previewMetrics.map((metric) => (
              <LabRangeRow key={metric.code} metric={metric} />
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

      <ResultTurnaroundCard />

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
              onPress={() => setFilter(chip.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text bold style={{ color: active ? colors.textOnPrimary : colors.textSecondary }}>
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

          {remainingResults.map((item) => {
            const isPending = item.status === 'pending';
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.title}
                disabled={isPending}
                onPress={() => {
                  if (!isPending) openResult(item.id);
                }}
              >
                <Card>
                  <View style={styles.cardTopRow}>
                    <Badge
                      label={isPending ? t('results.pendingBadge') : t('results.readyBadge')}
                      tone={isPending ? 'info' : item.hasAbnormal ? 'warning' : 'success'}
                      icon={isPending ? 'time-outline' : 'checkmark-circle'}
                    />
                    {item.performedAt ? (
                      <Text variant="caption" tone="secondary">
                        {formatShortDayMonthTr(item.performedAt)}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.compactRow}>
                    <View style={[styles.typeIconTile, { backgroundColor: colors.infoLight }]}>
                      <Ionicons name={TYPE_ICONS[item.type]} size={22} color={colors.info} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text bold tone="brand">
                        {item.title}
                      </Text>
                      {item.hospitalName ? (
                        <Text variant="caption" tone="secondary">
                          {item.hospitalName}
                        </Text>
                      ) : null}
                      {isPending && item.estimatedReadyAt ? (
                        <Text variant="caption" bold style={{ color: colors.info }}>
                          {t('results.estimatedReadyLabel', {
                            time: formatSlotTimeTr(item.estimatedReadyAt),
                          })}
                        </Text>
                      ) : null}
                      {isPending ? (
                        <Text variant="caption" tone="secondary">
                          {t('results.pendingAutoNotifyNote')}
                        </Text>
                      ) : null}
                    </View>
                    {!isPending ? (
                      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          })}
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
          {prescriptionItems.map((rx) => (
            <Pressable
              key={rx.id}
              accessibilityRole="button"
              accessibilityLabel={rx.departmentName ?? t('results.prescriptionDetailTitle')}
              onPress={() =>
                router.push({
                  pathname: '/prescriptions/[id]',
                  params: {
                    id: rx.id,
                    ...(selectedPatientId ? { patientId: selectedPatientId } : {}),
                  },
                })
              }
            >
              <Card>
                <View style={styles.cardTopRow}>
                  <Badge
                    label={t('results.medicationCount', { count: rx.medicationCount })}
                    tone="info"
                    icon="medkit-outline"
                  />
                  <Text variant="caption" tone="secondary">
                    {formatShortDayMonthTr(rx.issuedAt)}
                  </Text>
                </View>
                <View style={styles.compactRow}>
                  <View style={[styles.typeIconTile, { backgroundColor: colors.infoLight }]}>
                    <Ionicons name="document-text-outline" size={22} color={colors.info} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text bold tone="brand">
                      {rx.departmentName ?? t('results.prescriptionDetailTitle')}
                    </Text>
                    {rx.doctorName ? (
                      <Text variant="caption" tone="secondary">
                        {rx.doctorName}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                </View>
              </Card>
            </Pressable>
          ))}
        </QueryState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    gap: spacing.sm,
  },
  filterChip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsPreview: {
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  typeIconTile: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
