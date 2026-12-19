import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { claimRelativeInvitationSchema } from '@optimed/shared';
import { Button, Card, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';

interface Props {
  onSubmit: (code: string) => void;
  loading: boolean;
  error?: unknown;
}

interface FormValues {
  code: string;
}

export function InvitationClaimForm({ onSubmit, loading, error }: Props) {
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm<FormValues>({ defaultValues: { code: '' } });

  return (
    <Card>
      <Text variant="subtitle" bold tone="brand">
        {t('relatives.claimHeading')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('relatives.claimDescription')}
      </Text>
      <Controller
        control={control}
        name="code"
        rules={{
          validate: (value) =>
            claimRelativeInvitationSchema.shape.code.safeParse(value).success ||
            t('relatives.codeInvalid'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('relatives.codeLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="none"
            error={fieldState.error?.message}
          />
        )}
      />
      {error ? (
        <Text variant="caption" tone="error">
          {getErrorMessage(error, t)}
        </Text>
      ) : null}
      <Button
        label={t('relatives.claimButton')}
        onPress={() => void handleSubmit((values) => onSubmit(values.code.trim()))()}
        loading={loading}
      />
    </Card>
  );
}
