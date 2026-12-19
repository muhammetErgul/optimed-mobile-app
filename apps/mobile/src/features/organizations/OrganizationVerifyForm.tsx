import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { verifyOrganizationMemberSchema } from '@optimed/shared';
import { Button, Card, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useVerifyOrganization } from './useOrganizations';

interface FormValues {
  organizationCode: string;
  employeeRef: string;
  verificationCode: string;
}

interface Props {
  onVerified?: () => void;
}

export function OrganizationVerifyForm({ onVerified }: Props) {
  const { t } = useTranslation();
  const verifyMutation = useVerifyOrganization();

  const { control, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      organizationCode: '',
      employeeRef: '',
      verificationCode: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    verifyMutation.mutate(values, {
      onSuccess: () => onVerified?.(),
    });
  });

  return (
    <Card>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('organization.formTitle')}
      </Text>
      <Text tone="secondary">{t('organization.formSubtitle')}</Text>

      <Controller
        control={control}
        name="organizationCode"
        rules={{
          validate: (v) =>
            verifyOrganizationMemberSchema.shape.organizationCode.safeParse(v).success ||
            t('organization.orgCodeRequired'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('organization.orgCodeLabel')}
            placeholder="Örn. ORNEK-KURUM-1"
            autoCapitalize="characters"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="employeeRef"
        rules={{
          validate: (v) =>
            verifyOrganizationMemberSchema.shape.employeeRef.safeParse(v).success ||
            t('organization.employeeRefRequired'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('organization.employeeRefLabel')}
            placeholder="Örn. SICIL-1001"
            autoCapitalize="characters"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="verificationCode"
        rules={{
          validate: (v) =>
            verifyOrganizationMemberSchema.shape.verificationCode.safeParse(v).success ||
            t('organization.codeRequired'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('organization.codeLabel')}
            placeholder="XXXX-XXXX"
            autoCapitalize="characters"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      {verifyMutation.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(verifyMutation.error, t)}
        </Text>
      ) : null}

      <Button
        label={t('organization.submitVerify')}
        onPress={() => void onSubmit()}
        loading={verifyMutation.isPending}
      />
    </Card>
  );
}
