import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { resultExplanationRequestSchema } from '@optimed/shared';
import { Badge, Button, Card, Input, Text, type BadgeTone } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { AiSafetyBanner } from './AiSafetyBanner';
import { useAiLocale, useResultExplanation } from './useAiModules';

interface Props {
  resultId: string;
  patientId?: string | null;
}

const STATUS_TONE: Record<'normal' | 'low' | 'high', BadgeTone> = {
  normal: 'success',
  low: 'warning',
  high: 'error',
};

export function ResultExplanationCard({ resultId, patientId }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useAiLocale();
  const mutation = useResultExplanation();
  const [expanded, setExpanded] = useState(false);
  const [question, setQuestion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mutation.data) {
      setExpanded(true);
    }
  }, [mutation.data]);

  const handleExplain = (): void => {
    const trimmed = question.trim();
    const parsed = resultExplanationRequestSchema.safeParse({
      resultId,
      patientId: patientId ?? undefined,
      locale,
      question: trimmed.length > 0 ? trimmed : undefined,
    });
    if (!parsed.success) {
      setFormError(t('ai.invalidInput'));
      return;
    }
    setFormError(null);
    mutation.mutate(parsed.data);
  };

  return (
    <Card variant="tonal" style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('ai.resultExplainTitle')}
        accessibilityState={{ expanded }}
        onPress={() => {
          triggerSelectionHaptic();
          setExpanded((prev) => !prev);
        }}
        style={styles.headerHit}
      >
        <View style={[styles.iconTile, { backgroundColor: colors.accentLight }]}>
          <Ionicons name="sparkles-outline" size={18} color={colors.accent} />
        </View>
        <Text semibold tone="brand" style={{ flex: 1 }} accessibilityRole="header">
          {t('ai.resultExplainTitle')}
        </Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>

      {expanded ? (
        <View style={[styles.body, { borderTopColor: colors.hairline }]}>
          <AiSafetyBanner
            emergencyFlag={mutation.data?.emergencyFlag}
            disclaimer={mutation.data?.disclaimer}
          />
          <Input
            label={t('ai.resultQuestionLabel')}
            placeholder={t('ai.resultQuestionPlaceholder')}
            value={question}
            onChangeText={setQuestion}
            maxLength={500}
          />
          {formError ? (
            <Text variant="caption" tone="error">
              {formError}
            </Text>
          ) : null}
          {mutation.isError ? (
            <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
              {getErrorMessage(mutation.error, t)}
            </Text>
          ) : null}
          <Button
            label={mutation.isPending ? t('common.loading') : t('ai.resultExplainButton')}
            icon="sparkles-outline"
            onPress={handleExplain}
            loading={mutation.isPending}
          />

          {mutation.data ? (
            <View style={styles.outputBlock}>
              <Text>{mutation.data.explanation}</Text>
              {mutation.data.highlights.length > 0 ? (
                <View style={[styles.highlightList, { borderTopColor: colors.hairline }]}>
                  {mutation.data.highlights.map((highlight, idx) => (
                    <View
                      key={highlight.code}
                      style={[
                        styles.highlightRow,
                        idx < (mutation.data?.highlights.length ?? 0) - 1
                          ? { borderBottomWidth: 1, borderBottomColor: colors.hairline }
                          : null,
                      ]}
                    >
                      <View style={styles.highlightHeader}>
                        <Text semibold tone="brand">
                          {highlight.name}
                        </Text>
                        <Badge
                          label={t(`ai.metricStatus_${highlight.status}`)}
                          tone={STATUS_TONE[highlight.status]}
                        />
                      </View>
                      <Text variant="caption" tone="secondary">
                        {highlight.note}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    gap: 0,
  },
  headerHit: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    borderTopWidth: 1,
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.xs + 2,
    gap: spacing.sm,
  },
  outputBlock: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  highlightList: {
    borderTopWidth: 1,
    paddingTop: spacing.xs,
  },
  highlightRow: {
    gap: 4,
    paddingVertical: spacing.sm,
  },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
