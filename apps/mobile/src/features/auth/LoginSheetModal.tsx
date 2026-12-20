import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { otpRequestSchema } from '@optimed/shared';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { Button, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import {
  isValidPassportNumber,
  isValidTurkishNationalId,
  normalizeTrPhoneInput,
} from './identityValidation';
import { useRequestOtp } from './useAuth';

type LoginMethod = 'phone' | 'tc' | 'other';
type OtherMethod = 'passport' | 'email';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function LoginSheetModal({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const setPendingPhone = useSessionStore((state) => state.setPendingPhone);
  const requestOtp = useRequestOtp();

  const [method, setMethod] = useState<LoginMethod>('phone');
  const [otherMethod, setOtherMethod] = useState<OtherMethod>('passport');
  const [phoneInput, setPhoneInput] = useState('');
  const [tcInput, setTcInput] = useState('');
  const [passportInput, setPassportInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [idError, setIdError] = useState<string | null>(null);

  const handleSubmit = (): void => {
    setPhoneError(null);
    setIdError(null);

    if (method === 'tc') {
      if (!isValidTurkishNationalId(tcInput)) {
        setIdError(t('auth.tcInvalid'));
        return;
      }
    } else if (method === 'other' && otherMethod === 'passport') {
      if (!isValidPassportNumber(passportInput)) {
        setIdError(t('auth.passportInvalid'));
        return;
      }
    } else if (method === 'other' && otherMethod === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.trim())) {
        setIdError(t('auth.emailInvalid'));
        return;
      }
    }

    const normalized = normalizeTrPhoneInput(phoneInput);
    const parsed = otpRequestSchema.safeParse({ phone: normalized });
    if (!parsed.success) {
      setPhoneError(parsed.error.issues[0]?.message ?? t('auth.phoneLabel'));
      return;
    }

    requestOtp.mutate(parsed.data.phone, {
      onSuccess: () => {
        setPendingPhone(parsed.data.phone);
        onClose();
        router.push('/otp');
      },
    });
  };

  const goToRegister = (): void => {
    onClose();
    router.push('/register');
  };

  const methods: readonly { key: LoginMethod; label: string }[] = [
    { key: 'tc', label: t('auth.methodTc') },
    { key: 'phone', label: t('auth.methodPhone') },
    { key: 'other', label: t('auth.methodOther') },
  ];

  const tcHasFullLength = tcInput.replace(/\D/g, '').length === 11;
  const liveTcError =
    method === 'tc' && tcHasFullLength && !isValidTurkishNationalId(tcInput)
      ? t('auth.tcInvalid')
      : idError;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />

        <View
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </Pressable>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetBody}
          >
            <OptimedWordmark size="md" />
            <Text variant="title" bold tone="brand" accessibilityRole="header">
              {t('auth.loginTitle')}
            </Text>
            <Text variant="caption" tone="secondary">
              {t('auth.loginSubtitle')}
            </Text>

            <View style={{ gap: 6, marginTop: spacing.xs }}>
              <Text variant="caption" bold tone="secondary">
                {t('auth.loginMethodLabel')}
              </Text>
              <View
                accessibilityRole="tablist"
                style={[styles.segmentTrack, { backgroundColor: colors.background }]}
              >
                {methods.map((item) => {
                  const active = method === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      accessibilityRole="tab"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        setMethod(item.key);
                        setIdError(null);
                      }}
                      style={[
                        styles.segmentPill,
                        active ? { backgroundColor: colors.textPrimary } : null,
                      ]}
                    >
                      {active ? (
                        <Ionicons name="checkmark" size={14} color={colors.surface} />
                      ) : null}
                      <Text
                        variant="caption"
                        bold
                        style={{ color: active ? colors.surface : colors.textPrimary }}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {method === 'tc' ? (
              <Input
                label={t('auth.tcLabel')}
                placeholder={t('auth.tcPlaceholder')}
                value={tcInput}
                onChangeText={(value) => {
                  setTcInput(value.replace(/\D/g, '').slice(0, 11));
                  if (idError) setIdError(null);
                }}
                keyboardType="number-pad"
                maxLength={11}
                error={liveTcError ?? undefined}
              />
            ) : null}

            {method === 'other' ? (
              <View style={{ gap: spacing.sm }}>
                <View style={styles.subToggleRow}>
                  {(
                    [
                      { key: 'passport', label: t('auth.methodPassport') },
                      { key: 'email', label: t('auth.methodEmail') },
                    ] as const
                  ).map((item) => {
                    const active = otherMethod === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        accessibilityRole="radio"
                        accessibilityLabel={item.label}
                        accessibilityState={{ selected: active }}
                        onPress={() => {
                          setOtherMethod(item.key);
                          setIdError(null);
                        }}
                        style={[
                          styles.subTogglePill,
                          {
                            backgroundColor: active ? colors.textPrimary : colors.background,
                            borderColor: active ? colors.textPrimary : colors.border,
                          },
                        ]}
                      >
                        {active ? (
                          <Ionicons name="checkmark" size={14} color={colors.surface} />
                        ) : null}
                        <Text
                          variant="caption"
                          bold
                          style={{ color: active ? colors.surface : colors.textPrimary }}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {otherMethod === 'passport' ? (
                  <Input
                    label={t('auth.passportLabel')}
                    placeholder={t('auth.passportPlaceholder')}
                    value={passportInput}
                    onChangeText={(value) => {
                      setPassportInput(value.toUpperCase());
                      if (idError) setIdError(null);
                    }}
                    autoCapitalize="characters"
                    error={idError ?? undefined}
                  />
                ) : (
                  <Input
                    label={t('auth.emailLabel')}
                    placeholder={t('auth.emailPlaceholder')}
                    value={emailInput}
                    onChangeText={(value) => {
                      setEmailInput(value);
                      if (idError) setIdError(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    error={idError ?? undefined}
                  />
                )}
              </View>
            ) : null}

            <View style={{ gap: 6 }}>
              <Text variant="caption" bold tone="secondary">
                {t('auth.phoneLabel')}
              </Text>
              <View
                style={[
                  styles.phoneBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: phoneError ? colors.error : colors.border,
                  },
                ]}
              >
                <View style={[styles.prefixBadge, { borderRightColor: colors.border }]}>
                  <Text variant="caption" bold tone="brand">
                    🇹🇷 +90
                  </Text>
                </View>
                <TextInput
                  value={phoneInput}
                  onChangeText={(value) => {
                    setPhoneInput(value);
                    if (phoneError) setPhoneError(null);
                  }}
                  placeholder="5XX XXX XX XX"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  style={[styles.phoneInput, { color: colors.textPrimary }]}
                />
              </View>
              {phoneError ? (
                <Text variant="caption" tone="error">
                  {phoneError}
                </Text>
              ) : null}
              {method !== 'phone' ? (
                <View style={[styles.infoHint, { backgroundColor: colors.infoLight }]}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.info} />
                  <Text variant="caption" style={{ color: colors.textBrand, flex: 1 }}>
                    {t('auth.altMethodSmsNote')}
                  </Text>
                </View>
              ) : null}
            </View>

            {requestOtp.isError ? (
              <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                {getErrorMessage(requestOtp.error, t)}
              </Text>
            ) : null}

            <Button
              label={t('auth.sendCode')}
              icon="log-in-outline"
              onPress={handleSubmit}
              loading={requestOtp.isPending}
            />

            <View style={styles.switchRow}>
              <Text variant="caption" tone="secondary">
                {t('auth.noAccountPrompt')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('auth.registerCta')}
                onPress={goToRegister}
              >
                <Text variant="caption" bold style={{ color: colors.accent }}>
                  {t('auth.registerCta')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(6, 12, 34, 0.5)',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radius.xl + 8,
    borderTopRightRadius: radius.xl + 8,
    borderTopWidth: 1,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.sm + 4,
    right: spacing.md,
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  sheetBody: {
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  segmentPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  subToggleRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  subTogglePill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    minHeight: 50,
    overflow: 'hidden',
  },
  prefixBadge: {
    paddingHorizontal: spacing.md,
    height: 30,
    justifyContent: 'center',
    borderRightWidth: 1,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    minHeight: 48,
  },
  infoHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
