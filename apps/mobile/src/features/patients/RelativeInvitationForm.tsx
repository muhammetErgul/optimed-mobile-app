import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  createRelativeInvitationSchema,
  type CreateRelativeInvitationInput,
} from '@optimed/shared';
import { Button, Card, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { ScopePicker } from './ScopePicker';

const RELATION_TYPES = ['parent', 'child', 'spouse', 'sibling', 'other'] as const;
const PERMISSION_DURATIONS = [30, 90, 365] as const;

interface Props {
  onSubmit: (input: CreateRelativeInvitationInput) => void;
  loading: boolean;
  error?: unknown;
}

export function RelativeInvitationForm({ onSubmit, loading, error }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { control, handleSubmit, setError, formState } = useForm<CreateRelativeInvitationInput>({
    defaultValues: { relationType: 'other', scopes: ['appointments'], expiresInDays: 90 },
  });

  const submit = handleSubmit((values) => {
    const parsed = createRelativeInvitationSchema.safeParse(values);
    if (!parsed.success) {
      setError('root', { message: t('relatives.validationError') });
      return;
    }
    onSubmit(parsed.data);
  });

  return (
    <Card>
      <Text variant="subtitle" bold tone="brand">
        {t('relatives.inviteHeading')}
      </Text>

      <Controller
        control={control}
        name="relationType"
        render={({ field }) => (
          <View style={styles.optionList}>
            <Text variant="caption" bold tone="brand">
              {t('relatives.relationTypeLabel')}
            </Text>
            {RELATION_TYPES.map((relationType) => {
              const selected = field.value === relationType;
              return (
                <Pressable
                  key={relationType}
                  accessibilityRole="radio"
                  accessibilityLabel={t(`relatives.relation_${relationType}`)}
                  accessibilityState={{ selected }}
                  onPress={() => field.onChange(relationType)}
                  style={[
                    styles.option,
                    {
                      backgroundColor: selected ? colors.infoLight : colors.surface,
                      borderColor: selected ? colors.info : colors.border,
                    },
                  ]}
                >
                  <Text variant="caption" tone="brand">
                    {t(`relatives.relation_${relationType}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <Controller
        control={control}
        name="scopes"
        rules={{
          validate: (value) =>
            createRelativeInvitationSchema.shape.scopes.safeParse(value).success ||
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

      <Controller
        control={control}
        name="expiresInDays"
        render={({ field }) => (
          <View style={styles.optionList}>
            <Text variant="caption" bold tone="brand">
              {t('relatives.durationLabel')}
            </Text>
            <View style={styles.durationRow}>
              {PERMISSION_DURATIONS.map((days) => {
                const selected = field.value === days;
                return (
                  <Pressable
                    key={days}
                    accessibilityRole="radio"
                    accessibilityLabel={t('relatives.durationDays', { days })}
                    accessibilityState={{ selected }}
                    onPress={() => field.onChange(days)}
                    style={[
                      styles.durationOption,
                      {
                        backgroundColor: selected ? colors.infoLight : colors.surface,
                        borderColor: selected ? colors.info : colors.border,
                      },
                    ]}
                  >
                    <Text variant="caption" tone="brand">
                      {t('relatives.durationDays', { days })}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      />

      {formState.errors.root?.message || error ? (
        <Text variant="caption" tone="error">
          {formState.errors.root?.message ?? getErrorMessage(error, t)}
        </Text>
      ) : null}
      <Button
        label={t('relatives.createInviteButton')}
        icon="person-add-outline"
        onPress={() => void submit()}
        loading={loading}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  optionList: { gap: spacing.xs },
  option: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  durationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  durationOption: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
