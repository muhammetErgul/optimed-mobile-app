import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OTP_CODE_LENGTH, otpVerifySchema } from '@optimed/shared';
import { Button, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useSessionStore } from '@/store/sessionStore';
import { radius, spacing, useTheme } from '@/theme';
import { useRequestOtp, useVerifyOtp } from './useAuth';

interface FormValues {
  code: string;
}

interface Props {
  phone: string;
}

const DIGIT_INDICES = Array.from({ length: OTP_CODE_LENGTH }, (_, idx) => idx);

export function OtpForm({ phone }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const setPendingPhone = useSessionStore((state) => state.setPendingPhone);
  const verify = useVerifyOtp();
  const resend = useRequestOtp();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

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
        render={({ field, fieldState }) => {
          const digits = field.value ?? '';
          const hasError = Boolean(fieldState.error);

          return (
            <View style={styles.fieldWrap}>
              <Text variant="caption" bold tone="brand">
                {t('auth.codeLabel')}
              </Text>

              <Pressable
                accessible={false}
                onPress={() => inputRef.current?.focus()}
                style={styles.cellsWrap}
              >
                <View style={styles.cellsRow} pointerEvents="none">
                  {DIGIT_INDICES.map((idx) => {
                    const char = digits[idx] ?? '';
                    const isFilled = char.length > 0;
                    const isActive =
                      focused &&
                      (idx === digits.length ||
                        (digits.length === OTP_CODE_LENGTH && idx === OTP_CODE_LENGTH - 1));

                    const borderColor = hasError
                      ? colors.error
                      : isActive
                        ? colors.primary
                        : isFilled
                          ? colors.info
                          : colors.border;

                    const bg = isActive ? colors.surfaceSelected : colors.surface;

                    return (
                      <View
                        key={idx}
                        style={[
                          styles.cell,
                          {
                            borderColor,
                            backgroundColor: bg,
                          },
                        ]}
                      >
                        <Text variant="title" bold tone="brand">
                          {char}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <TextInput
                  ref={inputRef}
                  accessibilityLabel={t('auth.codeLabel')}
                  value={digits}
                  onChangeText={(raw) =>
                    field.onChange(raw.replace(/\D/g, '').slice(0, OTP_CODE_LENGTH))
                  }
                  onFocus={() => setFocused(true)}
                  onBlur={() => {
                    setFocused(false);
                    field.onBlur();
                  }}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                  maxLength={OTP_CODE_LENGTH}
                  caretHidden
                  style={styles.hiddenInput}
                />
              </Pressable>

              {fieldState.error?.message ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {fieldState.error.message}
                </Text>
              ) : null}
            </View>
          );
        }}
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

const styles = StyleSheet.create({
  fieldWrap: {
    gap: spacing.xs + 2,
  },
  cellsWrap: {
    position: 'relative',
  },
  cellsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs + 2,
  },
  cell: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.01,
    fontSize: 22,
  },
});
