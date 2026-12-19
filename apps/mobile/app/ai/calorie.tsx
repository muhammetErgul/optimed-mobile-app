import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  FOOD_MEAL_TYPES,
  foodCalorieRequestSchema,
  type FoodImageMimeType,
  type FoodMealType,
} from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { Badge, Button, Card, Input, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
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
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const mimeType: FoodImageMimeType =
        file.type === 'image/jpeg' || file.type === 'image/webp' ? file.type : 'image/png';
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIndex = result.indexOf(',');
        const rawBase64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
        if (rawBase64.length >= 16) {
          setCustomImage({ mimeType, base64: rawBase64 });
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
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
                <Pressable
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
                </Pressable>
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
                <Pressable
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
                      backgroundColor: selected ? colors.primaryLight : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text variant="caption" bold tone="brand">
                    {t(`ai.sample_${sample.key}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {Platform.OS === 'web' ? (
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
        <Card>
          <Badge
            label={t('ai.calorieConfidence', { level: t(`ai.confidence_${mutation.data.confidence}`) })}
            tone={mutation.data.emergencyFlag ? 'error' : 'info'}
          />
          <Text variant="subtitle" bold tone="brand">
            {`${mutation.data.estimatedKcalMin}–${mutation.data.estimatedKcalMax} kcal`}
          </Text>
          <Text>{mutation.data.summary}</Text>
          <View style={styles.macroRow}>
            <View style={styles.macroItem}>
              <Text variant="caption" tone="secondary">{t('ai.macroProtein')}</Text>
              <Text bold tone="brand">{`${mutation.data.macros.proteinGrams} g`}</Text>
            </View>
            <View style={styles.macroItem}>
              <Text variant="caption" tone="secondary">{t('ai.macroCarbs')}</Text>
              <Text bold tone="brand">{`${mutation.data.macros.carbsGrams} g`}</Text>
            </View>
            <View style={styles.macroItem}>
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
    borderRadius: radius.md,
    borderWidth: 1,
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  macroItem: { flex: 1, alignItems: 'center', gap: 2 },
});
