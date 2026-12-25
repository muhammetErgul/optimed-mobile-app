import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { otpRequestSchema } from '@optimed/shared';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { Button, Card, Input, Screen, Text } from '@/components/ui';
import {
  formatBirthDateMask,
  isValidPassportNumber,
  isValidTurkishNationalId,
  normalizeTrPhoneInput,
  parseBirthDateToIso,
} from '@/features/auth/identityValidation';
import { useRequestOtp } from '@/features/auth/useAuth';
import { getErrorMessage } from '@/lib/errorMessages';
import { fetchConsentDocuments } from '@/services/consentService';
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

type Step = 1 | 2 | 3;
type Citizenship = 'tr' | 'foreign';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setPendingPhone = useSessionStore((state) => state.setPendingPhone);
  const setPendingRegistration = useSessionStore((state) => state.setPendingRegistration);
  const requestOtp = useRequestOtp();

  const docsQuery = useQuery({
    queryKey: ['consents', 'documents'],
    queryFn: fetchConsentDocuments,
    staleTime: 5 * 60 * 1000,
  });

  const [step, setStep] = useState<Step>(1);
  const [citizenship, setCitizenship] = useState<Citizenship>('tr');
  const [tcNo, setTcNo] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDateRaw, setBirthDateRaw] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [explicitAccepted, setExplicitAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const stepsMeta: readonly { id: Step; label: string }[] = [
    { id: 1, label: t('auth.stepIdentity') },
    { id: 2, label: t('auth.stepContact') },
    { id: 3, label: t('auth.stepConsent') },
  ];

  const handleBack = (): void => {
    setStepError(null);
    if (step > 1) setStep((prev) => (prev - 1) as Step);
    else router.back();
  };

  const handleNextFromIdentity = (): void => {
    setStepError(null);
    if (citizenship === 'tr') {
      if (!isValidTurkishNationalId(tcNo)) {
        setStepError(t('auth.tcInvalid'));
        return;
      }
    } else {
      if (!isValidPassportNumber(passportNo)) {
        setStepError(t('auth.passportInvalid'));
        return;
      }
      if (fatherName.trim().length < 2) {
        setStepError(t('auth.fatherNamePlaceholder'));
        return;
      }
    }

    if (firstName.trim().length < 2) {
      setStepError(t('appointments.firstNameRequired'));
      return;
    }
    if (lastName.trim().length < 2) {
      setStepError(t('appointments.lastNameRequired'));
      return;
    }
    if (!parseBirthDateToIso(birthDateRaw)) {
      setStepError(t('auth.birthDateInvalid'));
      return;
    }
    setStep(2);
  };

  const handleNextFromContact = (): void => {
    setStepError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStepError(t('auth.emailInvalid'));
      return;
    }
    const normalized = normalizeTrPhoneInput(phone);
    const parsed = otpRequestSchema.safeParse({ phone: normalized });
    if (!parsed.success) {
      setStepError(parsed.error.issues[0]?.message ?? t('auth.phoneLabel'));
      return;
    }
    setStep(3);
  };

  const handleCompleteRegister = (): void => {
    setStepError(null);
    if (!privacyAccepted || !explicitAccepted) {
      setStepError(t('auth.mustAcceptConsents'));
      return;
    }

    const normalizedPhone = normalizeTrPhoneInput(phone);
    const parsedPhone = otpRequestSchema.safeParse({ phone: normalizedPhone });
    if (!parsedPhone.success) {
      setStepError(parsedPhone.error.issues[0]?.message ?? t('auth.phoneLabel'));
      return;
    }

    const birthDateIso = parseBirthDateToIso(birthDateRaw) ?? undefined;

    requestOtp.mutate(parsedPhone.data.phone, {
      onSuccess: () => {
        setPendingRegistration({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          ...(birthDateIso ? { birthDate: birthDateIso } : {}),
          email: email.trim().toLowerCase(),
          marketingConsent: marketingAccepted,
        });
        setPendingPhone(parsedPhone.data.phone);
        router.push('/otp');
      },
    });
  };

  const liveTcError =
    citizenship === 'tr' && tcNo.length === 11 && !isValidTurkishNationalId(tcNo)
      ? t('auth.tcInvalid')
      : undefined;

  const privacyDoc = docsQuery.data?.find((doc) => doc.type === 'privacy_notice');

  return (
    <Screen showBrandHeader={false} padded={false}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.surface }}>
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={handleBack}
            style={styles.iconHit}
          >
            <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
          </Pressable>
          <OptimedWordmark size="sm" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={() => router.replace('/login')}
            style={styles.iconHit}
          >
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.body}>
        <Text variant="title" bold tone="brand" accessibilityRole="header">
          {t('auth.registerTitle')}
        </Text>

        <View style={styles.stepperRow}>
          {stepsMeta.map((item, idx) => {
            const done = step > item.id;
            const active = step === item.id;
            return (
              <View key={item.id} style={styles.stepWrapper}>
                <View style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      {
                        backgroundColor: done || active ? colors.primary : colors.surface,
                        borderColor: done || active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={16} color={colors.textOnPrimary} />
                    ) : (
                      <Text
                        variant="caption"
                        bold
                        style={{ color: active ? colors.textOnPrimary : colors.textSecondary }}
                      >
                        {item.id}
                      </Text>
                    )}
                  </View>
                  <Text
                    variant="caption"
                    bold={active || done}
                    tone={active || done ? 'brand' : 'secondary'}
                    numberOfLines={1}
                    style={{ fontSize: 11 }}
                  >
                    {item.label}
                  </Text>
                </View>

                {idx < stepsMeta.length - 1 ? (
                  <View
                    style={[
                      styles.stepConnector,
                      { backgroundColor: done ? colors.primary : colors.border },
                    ]}
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        <Card style={styles.formCard}>
          {step === 1 ? (
            <>
              <Text variant="caption" bold tone="secondary">
                {t('auth.citizenshipLabel')}
              </Text>
              <View style={[styles.segmentTrack, { backgroundColor: colors.background }]}>
                {(
                  [
                    { key: 'tr', label: t('auth.citizenTr') },
                    { key: 'foreign', label: t('auth.citizenForeign') },
                  ] as const
                ).map((item) => {
                  const active = citizenship === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      accessibilityRole="radio"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        setCitizenship(item.key);
                        setStepError(null);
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

              {citizenship === 'tr' ? (
                <Input
                  label={`${t('auth.tcLabel')} *`}
                  placeholder={t('auth.tcPlaceholder')}
                  value={tcNo}
                  onChangeText={(value) => {
                    setTcNo(value.replace(/\D/g, '').slice(0, 11));
                    if (stepError) setStepError(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={11}
                  error={liveTcError}
                />
              ) : (
                <>
                  <Input
                    label={`${t('auth.passportLabel')} *`}
                    placeholder={t('auth.passportPlaceholder')}
                    value={passportNo}
                    onChangeText={(value) => setPassportNo(value.toUpperCase())}
                    autoCapitalize="characters"
                  />
                  <View style={[styles.infoBanner, { backgroundColor: colors.infoLight }]}>
                    <Ionicons name="information-circle-outline" size={18} color={colors.info} />
                    <Text variant="caption" style={{ color: colors.textBrand, flex: 1 }}>
                      {t('auth.passportFatherInfo')}
                    </Text>
                  </View>
                </>
              )}

              <Input
                label={`${t('appointments.firstNameLabel')} *`}
                placeholder={t('appointments.firstNameLabel')}
                value={firstName}
                onChangeText={setFirstName}
              />
              <Input
                label={`${t('appointments.lastNameLabel')} *`}
                placeholder={t('appointments.lastNameLabel')}
                value={lastName}
                onChangeText={setLastName}
              />
              {citizenship === 'foreign' ? (
                <Input
                  label={`${t('auth.fatherNameLabel')} *`}
                  placeholder={t('auth.fatherNamePlaceholder')}
                  value={fatherName}
                  onChangeText={setFatherName}
                />
              ) : null}
              <Input
                label={`${t('auth.birthDateLabel')} *`}
                leadingIcon="calendar-outline"
                placeholder={t('auth.birthDatePlaceholder')}
                value={birthDateRaw}
                onChangeText={(value) => setBirthDateRaw(formatBirthDateMask(value))}
                keyboardType="number-pad"
                maxLength={10}
              />

              {stepError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {stepError}
                </Text>
              ) : null}

              <Button
                label={t('onboarding.nextButton')}
                icon="arrow-forward"
                onPress={handleNextFromIdentity}
              />

              <View style={styles.switchRow}>
                <Text variant="caption" tone="secondary">
                  {t('auth.hasAccountPrompt')}
                </Text>
                <Pressable onPress={() => router.replace('/login')}>
                  <Text variant="caption" bold style={{ color: colors.accent }}>
                    {t('auth.loginCta')}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Input
                label={`${t('auth.emailLabel')} *`}
                leadingIcon="mail-outline"
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (stepError) setStepError(null);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={{ gap: 6 }}>
                <Text variant="caption" bold tone="secondary">
                  {`${t('auth.phoneLabel')} *`}
                </Text>
                <View
                  style={[
                    styles.phoneBox,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.prefixBadge, { borderRightColor: colors.border }]}>
                    <Text variant="caption" bold tone="brand">
                      🇹🇷 +90
                    </Text>
                  </View>
                  <TextInput
                    value={phone}
                    onChangeText={(value) => {
                      setPhone(value);
                      if (stepError) setStepError(null);
                    }}
                    placeholder="5XX XXX XX XX"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="phone-pad"
                    textContentType="telephoneNumber"
                    autoComplete="tel"
                    style={[styles.phoneInput, { color: colors.textPrimary }]}
                  />
                </View>
                <Text variant="caption" tone="secondary">
                  {t('auth.phoneSmsHint')}
                </Text>
              </View>

              {stepError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {stepError}
                </Text>
              ) : null}

              <Button
                label={t('onboarding.nextButton')}
                icon="arrow-forward"
                onPress={handleNextFromContact}
              />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Text variant="subtitle" bold tone="brand">
                {t('auth.consentsHeading')}
              </Text>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: privacyAccepted }}
                onPress={() => setPrivacyAccepted((prev) => !prev)}
                style={styles.checkRow}
              >
                <Ionicons
                  name={privacyAccepted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={privacyAccepted ? colors.primary : colors.textSecondary}
                />
                <Text variant="caption" style={{ flex: 1 }}>
                  {`${t('auth.kvkkRequiredLabel')} *`}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('auth.readPrivacyNotice')}
                onPress={() => setPrivacyModalOpen(true)}
                style={styles.readDocLink}
              >
                <Ionicons name="document-text-outline" size={16} color={colors.accent} />
                <Text variant="caption" bold style={{ color: colors.accent }}>
                  {t('auth.readPrivacyNotice')}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: explicitAccepted }}
                onPress={() => setExplicitAccepted((prev) => !prev)}
                style={styles.checkRow}
              >
                <Ionicons
                  name={explicitAccepted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={explicitAccepted ? colors.primary : colors.textSecondary}
                />
                <Text variant="caption" style={{ flex: 1 }}>
                  {`${t('auth.explicitConsentRequiredLabel')} *`}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: marketingAccepted }}
                onPress={() => setMarketingAccepted((prev) => !prev)}
                style={styles.checkRow}
              >
                <Ionicons
                  name={marketingAccepted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={marketingAccepted ? colors.primary : colors.textSecondary}
                />
                <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
                  {t('auth.marketingOptionalLabel')}
                </Text>
              </Pressable>

              {stepError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {stepError}
                </Text>
              ) : null}

              {requestOtp.isError ? (
                <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
                  {getErrorMessage(requestOtp.error, t)}
                </Text>
              ) : null}

              <Button
                label={t('auth.completeRegisterCta')}
                icon="person-add-outline"
                onPress={handleCompleteRegister}
                loading={requestOtp.isPending}
              />
            </>
          ) : null}
        </Card>
      </View>

      <Modal
        visible={privacyModalOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setPrivacyModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.md,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text variant="subtitle" bold tone="brand" style={{ flex: 1 }}>
                {privacyDoc?.title ?? t('auth.readPrivacyNotice')}
              </Text>
              <Pressable onPress={() => setPrivacyModalOpen(false)} style={styles.iconHit}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
              <Text tone="secondary">{privacyDoc?.text ?? t('auth.kvkkShieldNote')}</Text>
            </ScrollView>
            <Button label={t('common.close')} onPress={() => setPrivacyModalOpen(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderBottomWidth: 1,
  },
  iconHit: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: spacing.md,
    gap: spacing.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 56,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    marginBottom: 18,
    marginHorizontal: 4,
  },
  formCard: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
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
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 4,
  },
  readDocLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingLeft: 30,
    marginTop: -6,
    marginBottom: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(6, 12, 34, 0.5)',
  },
  modalSheet: {
    maxHeight: '75%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
