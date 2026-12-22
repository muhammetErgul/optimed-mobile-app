import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  digitalTriageRequestSchema,
  TRIAGE_SEVERITIES,
  type TriageSeverity,
} from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { Badge, Button, Card, Input, PressableScale, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
import { useAiLocale, useDigitalTriage } from '@/features/ai/useAiModules';
import { getErrorMessage } from '@/lib/errorMessages';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function DigitalTriageScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const locale = useAiLocale();
  const params = useLocalSearchParams<{ appointmentId?: string; departmentName?: string }>();
  const appointmentId = typeof params.appointmentId === 'string' ? params.appointmentId : '';
  const departmentName =
    typeof params.departmentName === 'string' ? params.departmentName : undefined;

  const mutation = useDigitalTriage();
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [durationDays, setDurationDays] = useState('');
  const [severity, setSeverity] = useState<TriageSeverity>('mild');
  const [symptomsText, setSymptomsText] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (): void => {
    const trimmedDuration = durationDays.trim();
    const numericDuration = trimmedDuration.length > 0 ? Number(trimmedDuration) : null;
    const symptoms = symptomsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const trimmedNotes = additionalNotes.trim();

    const parsed = digitalTriageRequestSchema.safeParse({
      appointmentId,
      locale,
      chiefComplaint,
      durationDays: numericDuration,
      severity,
      symptoms,
      additionalNotes: trimmedNotes.length > 0 ? trimmedNotes : undefined,
    });

    if (!parsed.success) {
      setFormError(t('ai.invalidInput'));
      return;
    }

    setFormError(null);
    mutation.mutate(parsed.data);
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('ai.triageTitle')} onBack={() => router.back()} />

      <AiSafetyBanner
        emergencyFlag={mutation.data?.emergencyFlag}
        disclaimer={mutation.data?.disclaimer}
      />

      <Card>
        {departmentName ? <Badge label={departmentName} tone="info" /> : null}
        <Input
          label={t('ai.triageComplaintLabel')}
          placeholder={t('ai.triageComplaintPlaceholder')}
          value={chiefComplaint}
          onChangeText={setChiefComplaint}
          multiline
          maxLength={500}
        />
        <Input
          label={t('ai.triageDurationLabel')}
          placeholder={t('ai.triageDurationPlaceholder')}
          value={durationDays}
          onChangeText={setDurationDays}
          keyboardType="number-pad"
          maxLength={4}
        />

        <View style={styles.sectionGap}>
          <Text variant="caption" bold tone="brand">
            {t('ai.triageSeverityLabel')}
          </Text>
          <View style={styles.chipRow}>
            {TRIAGE_SEVERITIES.map((option) => {
              const selected = severity === option;
              return (
                <PressableScale
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setSeverity(option)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    variant="caption"
                    bold
                    style={{ color: selected ? colors.textOnPrimary : colors.textPrimary }}
                  >
                    {t(`ai.severity_${option}`)}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <Input
          label={t('ai.triageSymptomsLabel')}
          placeholder={t('ai.triageSymptomsPlaceholder')}
          value={symptomsText}
          onChangeText={setSymptomsText}
          maxLength={400}
        />
        <Input
          label={t('ai.triageNotesLabel')}
          placeholder={t('ai.triageNotesPlaceholder')}
          value={additionalNotes}
          onChangeText={setAdditionalNotes}
          multiline
          maxLength={600}
        />

        {formError ? <Text variant="caption" tone="error">{formError}</Text> : null}
        {mutation.isError ? (
          <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(mutation.error, t)}
          </Text>
        ) : null}

        <Button
          label={mutation.isPending ? t('common.loading') : t('ai.triageSubmitButton')}
          icon="document-text-outline"
          onPress={handleSubmit}
          loading={mutation.isPending}
        />
      </Card>

      {mutation.data ? (
        <Card variant="featured">
          <Badge
            label={
              mutation.data.sentToHbys ? t('ai.triageSentBadge') : t('ai.triageSavedBadge')
            }
            tone={mutation.data.emergencyFlag ? 'error' : mutation.data.sentToHbys ? 'success' : 'info'}
          />
          <Text>{mutation.data.summary}</Text>
          {mutation.data.hbysNoteId ? (
            <Text variant="caption" tone="secondary">
              {t('ai.triageNoteRef', { ref: mutation.data.hbysNoteId })}
            </Text>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionGap: { gap: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
