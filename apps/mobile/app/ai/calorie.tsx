import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  FOOD_MEAL_TYPES,
  foodCalorieRequestSchema,
  type FoodImageMimeType,
  type FoodMealType,
} from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { Badge, Button, Card, Input, PressableScale, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
import {
  isDeviceImagePickerAvailable,
  pickMealImageFromDevice,
} from '@/features/ai/mealImagePicker';
import { useAiLocale, useFoodCalorie } from '@/features/ai/useAiModules';
import { getErrorMessage } from '@/lib/errorMessages';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const SAMPLE_PHOTOS: readonly {
  key: 'salad' | 'grill' | 'breakfast';
  mimeType: FoodImageMimeType;
  base64: string;
}[] = [
  {
    key: 'salad',
    mimeType: 'image/png',
    base64:
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  },
  {
    key: 'grill',
    mimeType: 'image/png',
    base64:
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  },
  {
    key: 'breakfast',
    mimeType: 'image/png',
    base64:
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  },
];

export default function FoodCalorieScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const locale = useAiLocale();
  const mutation = useFoodCalorie();

  const [mealType, setMealType] = useState<FoodMealType>('lunch');
  const [selectedSample, setSelectedSample] = useState(SAMPLE_PHOTOS[0]!);
  const [customImage, setCustomImage] = useState<{ mimeType: FoodImageMimeType; base64: string } | null>(null);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleWebFilePick = (): void => {
    void pickMealImageFromDevice().then((picked) => {
      if (picked) setCustomImage(picked);
    });
  };

  const handleEstimate = (): void => {
    const activePhoto = customImage ?? {
      mimeType: selectedSample.mimeType,
      base64: selectedSample.base64,
    };
    const trimmedDescription = description.trim();
    const parsed = foodCalorieRequestSchema.safeParse({
      locale,
      mealType,
      mimeType: activePhoto.mimeType,
      imageBase64: activePhoto.base64,
      description: trimmedDescription.length > 0 ? trimmedDescription : undefined,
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
      <PageTopBar title={t('ai.calorieTitle')} onBack={() => router.back()} />

      <AiSafetyBanner
        emergencyFlag={mutation.data?.emergencyFlag}
        disclaimer={mutation.data?.disclaimer}
      />

      <Card>
        <View style={styles.sectionGap}>
          <Text variant="caption" bold tone="brand">
            {t('ai.mealTypeLabel')}
          </Text>
          <View style={styles.chipRow}>
            {FOOD_MEAL_TYPES.map((type) => {
              const selected = mealType === type;
              return (
                <PressableScale
                  key={type}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setMealType(type)}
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
                    {t(`ai.meal_${type}`)}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionGap}>
          <Text variant="caption" bold tone="brand">
            {t('ai.samplePhotoLabel')}
          </Text>
          <View style={styles.chipRow}>
            {SAMPLE_PHOTOS.map((sample) => {
              const selected = !customImage && selectedSample.key === sample.key;
              return (
                <PressableScale
                  key={sample.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setCustomImage(null);
                    setSelectedSample(sample);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.surfaceSelected : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text variant="caption" bold tone="brand">
                    {t(`ai.sample_${sample.key}`)}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
          {Platform.OS === 'web' && isDeviceImagePickerAvailable() ? (
            <Button
              label={customImage ? t('ai.photoSelected') : t('ai.uploadPhotoButton')}
              variant="outline"
              icon="image-outline"
              onPress={handleWebFilePick}
            />
          ) : (
            <Text variant="caption" tone="secondary">
              {t('ai.cameraPendingNote')}
            </Text>
          )}
        </View>

        <Input
          label={t('ai.calorieDescriptionLabel')}
          placeholder={t('ai.calorieDescriptionPlaceholder')}
          value={description}
          onChangeText={setDescription}
          maxLength={300}
        />

        {formError ? <Text variant="caption" tone="error">{formError}</Text> : null}
        {mutation.isError ? (
          <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(mutation.error, t)}
          </Text>
        ) : null}

        <Button
          label={mutation.isPending ? t('common.loading') : t('ai.calorieSubmitButton')}
          icon="restaurant-outline"
          onPress={handleEstimate}
          loading={mutation.isPending}
        />
      </Card>

      {mutation.data ? (
        <Card variant="featured">
          <Badge
            label={t('ai.calorieConfidence', { level: t(`ai.confidence_${mutation.data.confidence}`) })}
            tone={mutation.data.emergencyFlag ? 'error' : 'info'}
          />
          <Text variant="title" bold tone="brand">
            {`${mutation.data.estimatedKcalMin}–${mutation.data.estimatedKcalMax} kcal`}
          </Text>
          <Text>{mutation.data.summary}</Text>
          <View style={styles.macroRow}>
            <View
              style={[
                styles.macroItem,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Text variant="caption" tone="secondary">{t('ai.macroProtein')}</Text>
              <Text bold tone="brand">{`${mutation.data.macros.proteinGrams} g`}</Text>
            </View>
            <View
              style={[
                styles.macroItem,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Text variant="caption" tone="secondary">{t('ai.macroCarbs')}</Text>
              <Text bold tone="brand">{`${mutation.data.macros.carbsGrams} g`}</Text>
            </View>
            <View
              style={[
                styles.macroItem,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Text variant="caption" tone="secondary">{t('ai.macroFat')}</Text>
              <Text bold tone="brand">{`${mutation.data.macros.fatGrams} g`}</Text>
            </View>
          </View>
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
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
