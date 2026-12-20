import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { upsertPatientProfileSchema } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { Button, Card, ErrorState, Input, Screen, Skeleton, Text } from '@/components/ui';
import { APP_VERSION } from '@/constants/config';
import { OPTIMED_SOCIAL_LINKS } from '@/constants/optimedBrand';
import { useLogout } from '@/features/auth/useAuth';
import { OrganizationPortalBanner } from '@/features/organizations/OrganizationPortalBanner';
import { useAccessiblePatients } from '@/features/results/useClinicalData';
import { WhatsappContactModal } from '@/features/whatsapp/WhatsappContactModal';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, setAppLanguage } from '@/i18n';
import { confirmAction } from '@/lib/confirmAction';
import { getErrorMessage } from '@/lib/errorMessages';
import { ApiRequestError } from '@/services/apiClient';
import { fetchOwnProfile, saveOwnProfile } from '@/services/patientService';
import { usePatientContextStore } from '@/store/patientContextStore';
import { type ThemeMode } from '@/store/themeStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const HTTP_NOT_FOUND = 404;

interface ProfileFormValues {
  firstName: string;
  lastName: string;
}

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  showDivider?: boolean;
}

function ProfileMenuItem({ icon, label, onPress, showDivider = true }: MenuItemProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        showDivider ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={[styles.menuIconCircle, { backgroundColor: colors.infoLight }]}>
        <Ionicons name={icon} size={20} color={colors.info} />
      </View>
      <Text bold tone="brand" style={{ flex: 1 }}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const [editing, setEditing] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const selectedPatientId = usePatientContextStore((state) => state.selectedPatientId);
  const selectPatient = usePatientContextStore((state) => state.selectPatient);
  const accessible = useAccessiblePatients();

  const profile = useQuery({
    queryKey: ['patient', 'me'],
    queryFn: fetchOwnProfile,
    retry: false,
  });

  const notCreated =
    profile.error instanceof ApiRequestError && profile.error.status === HTTP_NOT_FOUND;

  const { control, handleSubmit, reset } = useForm<ProfileFormValues>({
    defaultValues: { firstName: '', lastName: '' },
  });

  useEffect(() => {
    if (profile.data) {
      reset({ firstName: profile.data.firstName, lastName: profile.data.lastName });
    }
  }, [profile.data, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      saveOwnProfile({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        gender: profile.data?.gender ?? 'unspecified',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patient'] });
      setEditing(false);
    },
  });

  const confirmLogout = (): void => {
    confirmAction({
      title: t('profile.logout'),
      message: t('profile.logoutConfirm'),
      cancelLabel: t('common.cancel'),
      confirmLabel: t('profile.logout'),
      destructive: true,
      onConfirm: () => logout.mutate(),
    });
  };

  const fullName = profile.data
    ? `${profile.data.firstName} ${profile.data.lastName}`.trim()
    : t('profile.guestName');

  const relatives = accessible.data?.relatives ?? [];

  return (
    <Screen showBrandHeader={false}>
      <Card style={styles.heroCard}>
        <Text variant="caption" bold tone="secondary">
          {t('profile.sectionLabel')}
        </Text>

        {profile.isLoading ? (
          <Skeleton height={64} />
        ) : profile.isError && !notCreated ? (
          <ErrorState onRetry={() => void profile.refetch()} />
        ) : (
          <View style={styles.avatarRow}>
            <AvatarCircle name={fullName} size={68} variant="primary" />
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="title" bold tone="brand">
                {fullName}
              </Text>
              {notCreated ? (
                <Text variant="caption" tone="secondary">
                  {t('profile.notCompletedText')}
                </Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('profile.editProfileAction')}
                onPress={() => setEditing((prev) => !prev)}
                style={styles.editLink}
              >
                <Ionicons name="create-outline" size={16} color={colors.info} />
                <Text variant="caption" bold style={{ color: colors.info }}>
                  {t('profile.editProfileAction')}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {editing ? (
          <View style={styles.editForm}>
            <Controller
              control={control}
              name="firstName"
              rules={{
                validate: (v) =>
                  upsertPatientProfileSchema.shape.firstName.safeParse(v).success ||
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
                validate: (v) =>
                  upsertPatientProfileSchema.shape.lastName.safeParse(v).success ||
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
            {saveMutation.isError ? (
              <Text variant="caption" tone="error">
                {getErrorMessage(saveMutation.error, t)}
              </Text>
            ) : null}
            <Button
              label={t('profile.saveProfileAction')}
              onPress={() => void handleSubmit((vals) => saveMutation.mutate(vals))()}
              loading={saveMutation.isPending}
            />
          </View>
        ) : null}
      </Card>

      <View style={{ gap: spacing.xs }}>
        <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
          {t('profile.familyHeading')}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.familyRow}
        >
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel={t('profile.familySelf')}
            accessibilityState={{ selected: selectedPatientId === null }}
            onPress={() => selectPatient(null)}
            style={styles.familyItem}
          >
            <View
              style={[
                styles.familyRing,
                { borderColor: selectedPatientId === null ? colors.info : 'transparent' },
              ]}
            >
              <AvatarCircle name={fullName} size={54} variant="primary" />
            </View>
            <Text variant="caption" bold tone="brand">
              {t('profile.familySelf')}
            </Text>
            <Text variant="caption" tone="secondary">
              {t('profile.familyActive')}
            </Text>
          </Pressable>

          {relatives.map((rel) => {
            const active = selectedPatientId === rel.patientId;
            return (
              <Pressable
                key={rel.patientId}
                accessibilityRole="radio"
                accessibilityLabel={rel.fullName}
                accessibilityState={{ selected: active }}
                onPress={() => selectPatient(rel.patientId)}
                style={styles.familyItem}
              >
                <View
                  style={[styles.familyRing, { borderColor: active ? colors.info : 'transparent' }]}
                >
                  <AvatarCircle
                    name={rel.fullName}
                    size={54}
                    variant={active ? 'primary' : 'muted'}
                  />
                </View>
                <Text variant="caption" bold={active} numberOfLines={1}>
                  {rel.fullName}
                </Text>
                <Text variant="caption" tone="secondary">
                  {t('profile.familyRelative')}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.familyAdd')}
            onPress={() => router.push('/relatives')}
            style={styles.familyItem}
          >
            <View style={[styles.addRelativeCircle, { borderColor: colors.border }]}>
              <Ionicons name="add" size={22} color={colors.textSecondary} />
            </View>
            <Text variant="caption" tone="secondary">
              {t('profile.familyAdd')}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <OrganizationPortalBanner />

      <Card style={styles.menuCard}>
        <ProfileMenuItem
          icon="medkit-outline"
          label={t('profile.menuPrescriptions')}
          onPress={() => router.navigate('/results')}
        />
        <ProfileMenuItem
          icon="card-outline"
          label={t('profile.menuPayments')}
          onPress={() => router.push('/payments')}
        />
        <ProfileMenuItem
          icon="business-outline"
          label={t('profile.menuOrganization')}
          onPress={() => router.push('/organization')}
        />
        <ProfileMenuItem
          icon="newspaper-outline"
          label={t('profile.menuFeed')}
          onPress={() => router.push('/feed')}
        />
        <ProfileMenuItem
          icon="logo-whatsapp"
          label={t('profile.menuWhatsapp')}
          onPress={() => setWhatsappOpen(true)}
        />
        <ProfileMenuItem
          icon="notifications-outline"
          label={t('profile.menuNotifications')}
          onPress={() => router.push('/notifications')}
        />
        <ProfileMenuItem
          icon="shield-checkmark-outline"
          label={t('profile.menuKvkk')}
          onPress={() => router.push('/privacy')}
        />
        <ProfileMenuItem
          icon="people-outline"
          label={t('doctors.profileMenu')}
          onPress={() => router.push('/doctors')}
        />
        <ProfileMenuItem
          icon="location-outline"
          label={t('profile.menuHospitals')}
          onPress={() => router.push('/hospitals')}
          showDivider={false}
        />
      </Card>

      <WhatsappContactModal visible={whatsappOpen} onClose={() => setWhatsappOpen(false)} />

      <View style={{ gap: spacing.xs }}>
        <Text variant="caption" bold tone="secondary">
          {t('theme.heading')}
        </Text>
        <View style={styles.langRow}>
          {(
            [
              { key: 'light', icon: 'sunny-outline', label: t('theme.light') },
              { key: 'dark', icon: 'moon-outline', label: t('theme.dark') },
              { key: 'system', icon: 'phone-portrait-outline', label: t('theme.system') },
            ] as const
          ).map((opt: { key: ThemeMode; icon: keyof typeof Ionicons.glyphMap; label: string }) => {
            const active = mode === opt.key;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="radio"
                accessibilityLabel={opt.label}
                accessibilityState={{ selected: active }}
                onPress={() => void setMode(opt.key)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={styles.themeChipContent}>
                  <Ionicons
                    name={opt.icon}
                    size={15}
                    color={active ? colors.textOnPrimary : colors.textBrand}
                  />
                  <Text
                    variant="caption"
                    bold
                    numberOfLines={1}
                    style={{ color: active ? colors.textOnPrimary : colors.textBrand }}
                  >
                    {opt.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <Text variant="caption" bold tone="secondary">
          {t('profile.language')}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.langScrollRow}
        >
          {SUPPORTED_LANGUAGES.map((language) => {
            const active = i18n.language === language;
            return (
              <Pressable
                key={language}
                accessibilityRole="radio"
                accessibilityLabel={LANGUAGE_NAMES[language]}
                accessibilityState={{ selected: active }}
                onPress={() => void setAppLanguage(language)}
                style={[
                  styles.langScrollChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  bold
                  style={{ color: active ? colors.textOnPrimary : colors.textBrand }}
                >
                  {`${language.toUpperCase()} · ${LANGUAGE_NAMES[language]}`}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <Button
        label={t('profile.logout')}
        variant="dangerOutline"
        icon="log-out-outline"
        onPress={confirmLogout}
        loading={logout.isPending}
      />

      <View style={styles.socialSection}>
        <Text variant="caption" bold tone="secondary" style={{ textAlign: 'center' }}>
          {t('profile.socialHeading')}
        </Text>
        <View style={styles.socialRow}>
          {OPTIMED_SOCIAL_LINKS.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="link"
              accessibilityLabel={item.label}
              onPress={() => void Linking.openURL(item.url)}
              style={({ pressed }) => [
                styles.socialCircle,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name={item.icon} size={19} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      </View>

      <Text variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
        {t('profile.version', { version: APP_VERSION })}
      </Text>

      {__DEV__ ? (
        <Link href="/dev/styleguide" accessibilityRole="link" style={{ alignSelf: 'center' }}>
          <Text variant="caption" tone="secondary">
            Stil rehberi (geliştirme)
          </Text>
        </Link>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  editLink: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  editForm: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  familyRow: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  familyItem: {
    alignItems: 'center',
    width: 72,
    gap: 2,
  },
  familyRing: {
    padding: 3,
    borderRadius: radius.pill,
    borderWidth: 2,
  },
  addRelativeCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCard: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    gap: 0,
  },
  menuRow: {
    minHeight: MIN_TOUCH_TARGET + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  menuIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  langChip: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langScrollRow: {
    gap: spacing.sm,
  },
  langScrollChip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialSection: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  socialCircle: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
