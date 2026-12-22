import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  RECOMMENDATION_FOCUS_AREAS,
  recommendationRequestSchema,
  type RecommendationFocusArea,
} from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { Badge, Button, Card, Input, PressableScale, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
import { useAiLocale, useRecommendations } from '@/features/ai/useAiModules';
import { formatTry } from '@/features/campaigns/useCampaigns';
import { getErrorMessage } from '@/lib/errorMessages';
import { useCheckoutDraftStore } from '@/store/checkoutDraftStore';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function RecommendationsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const locale = useAiLocale();
  const mutation = useRecommendations();
  const setCheckoutDraft = useCheckoutDraftStore((state) => state.setDraft);
  const selectedHospitalId = useHospitalStore((state) => state.selectedId);
  const selectedHospitalCode = useHospitalStore((state) => state.selectedCode);

  const [focusArea, setFocusArea] = useState<RecommendationFocusArea>('general');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleLoad = (): void => {
    const trimmedNote = note.trim();
    const parsed = recommendationRequestSchema.safeParse({
      locale,
      focusArea,
      note: trimmedNote.length > 0 ? trimmedNote : undefined,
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
      <PageTopBar title={t('ai.recommendationsTitle')} onBack={() => router.back()} />

      <AiSafetyBanner
        emergencyFlag={mutation.data?.emergencyFlag}
        disclaimer={mutation.data?.disclaimer}
      />

      <Card>
        <View style={styles.sectionGap}>
          <Text variant="caption" bold tone="brand">
            {t('ai.focusAreaLabel')}
          </Text>
          <View style={styles.chipRow}>
            {RECOMMENDATION_FOCUS_AREAS.map((area) => {
              const selected = focusArea === area;
              return (
                <PressableScale
                  key={area}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setFocusArea(area)}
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
                    {t(`ai.focus_${area}`)}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <Input
          label={t('ai.recommendationsNoteLabel')}
          placeholder={t('ai.recommendationsNotePlaceholder')}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={400}
        />

        {formError ? <Text variant="caption" tone="error">{formError}</Text> : null}
        {mutation.isError ? (
          <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(mutation.error, t)}
          </Text>
        ) : null}

        <Button
          label={mutation.isPending ? t('common.loading') : t('ai.recommendationsSubmitButton')}
          icon="bulb-outline"
          onPress={handleLoad}
          loading={mutation.isPending}
        />
      </Card>

      {mutation.data ? (
        <>
          <Card variant="featured">
            <Text>{mutation.data.summary}</Text>
          </Card>

          {mutation.data.items.map((item, index) => (
            <Card key={`${item.category}-${index}`} variant="interactive">
              <Badge label={t(`ai.recCategory_${item.category}`)} tone="info" />
              <Text bold tone="brand">
                {item.title}
              </Text>
              <Text variant="caption" tone="secondary">
                {item.description}
              </Text>
              {item.suggestedService ? (
                <>
                  <View style={styles.serviceMeta}>
                    <Badge label={formatTry(item.suggestedService.unitPrice)} tone="success" />
                    {item.suggestedService.campaignTitle ? (
                      <Badge label={item.suggestedService.campaignTitle} tone="info" />
                    ) : null}
                  </View>
                  <Button
                    label={t('ai.buySuggestedService')}
                    icon="card-outline"
                    onPress={() => {
                      const service = item.suggestedService!;
                      setCheckoutDraft({
                        hospitalId: selectedHospitalId,
                        hospitalCode: selectedHospitalCode,
                        items: [
                          {
                            serviceCode: service.serviceCode,
                            title: service.title,
                            departmentSlug: service.departmentSlug ?? undefined,
                            unitPrice: service.unitPrice,
                            quantity: 1,
                          },
                        ],
                      });
                      router.push('/payments/checkout');
                    }}
                  />
                </>
              ) : null}
              {item.suggestedDepartmentSlug ? (
                <Button
                  label={t('ai.bookSuggestedAppointment')}
                  variant="outline"
                  icon="calendar-outline"
                  onPress={() => router.push('/appointments/new')}
                />
              ) : null}
            </Card>
          ))}
        </>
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
  serviceMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
