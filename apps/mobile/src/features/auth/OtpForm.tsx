import { Controller, useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OTP_CODE_LENGTH, otpVerifySchema } from '@optimed/shared';
import { Button, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useSessionStore } from '@/store/sessionStore';
import { useRequestOtp, useVerifyOtp } from './useAuth';

interface FormValues {
  code: string;
}

interface Props {
  phone: string;
}

export function OtpForm({ phone }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const setPendingPhone = useSessionStore((state) => state.setPendingPhone);
  const verify = useVerifyOtp();
  const resend = useRequestOtp();
  const { control, handleSubmit, reset } = useForm<FormValues>({ defaultValues: { code: '' } });

  const onSubmit = handleSubmit(({ code }) => verify.mutate({ phone, code }));

  const onResend = (): void => {
    resend.mutate(phone, { onSuccess: () => reset({ code: '' }) });
  };

  const onChangePhone = (): void => {
    setPendingPhone(null);
    router.back();
  };

  return (
    <>
      <Controller
        control={control}
        name="code"
        rules={{
          validate: (value) =>
            otpVerifySchema.shape.code.safeParse(value).success || t('auth.codeInvalid'),
        }}
        render={({ field, fieldState }) => (
          <Input
            label={t('auth.codeLabel')}
            leadingIcon="key-outline"
            placeholder="• • • • • •"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={OTP_CODE_LENGTH}
            error={fieldState.error?.message}
          />
        )}
      />
      {verify.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(verify.error, t)}
        </Text>
      ) : null}
      {resend.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(resend.error, t)}
        </Text>
      ) : null}
      {resend.isSuccess ? (
        <Text tone="success" accessibilityLiveRegion="polite">
          {t('auth.resent')}
        </Text>
      ) : null}
      <Button label={t('auth.verify')} onPress={() => void onSubmit()} loading={verify.isPending} />
      <Button
        label={t('auth.resend')}
        onPress={onResend}
        variant="outline"
        loading={resend.isPending}
      />
      <Button label={t('auth.changePhone')} onPress={onChangePhone} variant="outline" />
    </>
  );
}
