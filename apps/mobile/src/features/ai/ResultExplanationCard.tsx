import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { resultExplanationRequestSchema } from '@optimed/shared';
import { Badge, Button, Card, Input, Text, type BadgeTone } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { spacing } from '@/theme';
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
  const locale = useAiLocale();
  const mutation = useResultExplanation();
  const [question, setQuestion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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
    <Card>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('ai.resultExplainTitle')}
      </Text>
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
      {formError ? <Text variant="caption" tone="error">{formError}</Text> : null}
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
          {mutation.data.highlights.map((highlight) => (
            <View key={highlight.code} style={styles.highlightRow}>
              <View style={styles.highlightHeader}>
                <Text bold tone="brand">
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
    </Card>
  );
}

const styles = StyleSheet.create({
  outputBlock: { gap: spacing.sm, paddingTop: spacing.xs },
  highlightRow: { gap: 4 },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
