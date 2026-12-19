import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { createDependentPatientSchema, type CreateDependentPatientInput } from '@optimed/shared';
import { Button, Card, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { ScopePicker } from './ScopePicker';

interface Props {
  onSubmit: (input: CreateDependentPatientInput) => void;
  loading: boolean;
  error?: unknown;
}

export function DependentPatientForm({ onSubmit, loading, error }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [guardianAttested, setGuardianAttested] = useState(false);
  const { control, handleSubmit, setError, formState } = useForm<CreateDependentPatientInput>({
    defaultValues: { firstName: '', lastName: '', birthDate: '', scopes: ['appointments'] },
  });

  const submit = handleSubmit((values) => {
    const parsed = createDependentPatientSchema.safeParse(values);
    if (!parsed.success) {
      setError('root', { message: t('relatives.validationError') });
      return;
    }
    onSubmit(parsed.data);
  });

  return (
    <Card>
      <Text variant="subtitle" bold tone="brand">
        {t('relatives.dependentHeading')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('relatives.guardianAttestation')}
      </Text>

      <Controller
        control={control}
        name="firstName"
        rules={{
          validate: (value) =>
            createDependentPatientSchema.shape.firstName.safeParse(value).success ||
            t('appointments.firstNameRequired'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('appointments.firstNameLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="lastName"
        rules={{
          validate: (value) =>
            createDependentPatientSchema.shape.lastName.safeParse(value).success ||
            t('appointments.lastNameRequired'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('appointments.lastNameLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="birthDate"
        rules={{
          validate: (value) =>
            createDependentPatientSchema.shape.birthDate.safeParse(value).success ||
            t('relatives.birthDateInvalid'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('relatives.birthDateLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="numbers-and-punctuation"
            placeholder="YYYY-MM-DD"
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="scopes"
        rules={{
          validate: (value) =>
            createDependentPatientSchema.shape.scopes.safeParse(value).success ||
            t('relatives.scopeRequired'),
        }}
        render={({ field }) => (
          <>
            <ScopePicker selected={field.value} onChange={field.onChange} />
            {formState.errors.scopes?.message ? (
              <Text variant="caption" tone="error">
                {formState.errors.scopes.message}
              </Text>
            ) : null}
          </>
        )}
      />

      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t('relatives.guardianCheckbox')}
        accessibilityState={{ checked: guardianAttested }}
        onPress={() => setGuardianAttested((checked) => !checked)}
        style={[styles.attestation, { borderColor: colors.border }]}
      >
        <View
          style={[
            styles.checkmark,
            {
              borderColor: guardianAttested ? colors.info : colors.border,
              backgroundColor: guardianAttested ? colors.infoLight : colors.surface,
            },
          ]}
        >
          <Text variant="caption" bold tone="brand">
            {guardianAttested ? '✓' : ''}
          </Text>
        </View>
        <Text variant="caption" style={styles.attestationText}>
          {t('relatives.guardianCheckbox')}
        </Text>
      </Pressable>

      {formState.errors.root?.message || error ? (
        <Text variant="caption" tone="error">
          {formState.errors.root?.message ?? getErrorMessage(error, t)}
        </Text>
      ) : null}
      <Button
        label={t('relatives.createDependentButton')}
        onPress={() => void submit()}
        loading={loading}
        disabled={!guardianAttested}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  attestation: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attestationText: { flex: 1 },
});
