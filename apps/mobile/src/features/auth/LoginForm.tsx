import { Controller, useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { otpRequestSchema } from '@optimed/shared';
import { Button, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useSessionStore } from '@/store/sessionStore';
import { useRequestOtp } from './useAuth';

interface FormValues {
  phone: string;
}

export function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const setPendingPhone = useSessionStore((state) => state.setPendingPhone);
  const requestOtp = useRequestOtp();
  const { control, handleSubmit } = useForm<FormValues>({ defaultValues: { phone: '' } });

  const onSubmit = handleSubmit(({ phone }) => {
    const parsed = otpRequestSchema.parse({ phone });
    requestOtp.mutate(parsed.phone, {
      onSuccess: () => {
        setPendingPhone(parsed.phone);
        router.push('/otp');
      },
    });
  });

  return (
    <>
      <Controller
        control={control}
        name="phone"
        rules={{
          validate: (value) => {
            const result = otpRequestSchema.safeParse({ phone: value });
            return result.success || result.error.issues[0]?.message || false;
          },
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('auth.phoneLabel')}
            leadingIcon="call-outline"
            placeholder={t('auth.phonePlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            error={fieldState.error?.message}
          />
        )}
      />
      {requestOtp.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(requestOtp.error, t)}
        </Text>
      ) : null}
      <Button
        label={t('auth.sendCode')}
        onPress={() => void onSubmit()}
        loading={requestOtp.isPending}
      />
    </>
  );
}
