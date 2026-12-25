import { useEffect, useState, type ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { upsertPatientProfileSchema } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import {
  Button,
  Card,
  ErrorState,
  Input,
  PressableScale,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { APP_VERSION } from '@/constants/config';
import { OPTIMED_SOCIAL_LINKS } from '@/constants/optimedBrand';
import { useLogout } from '@/features/auth/useAuth';
import { OrganizationPortalBanner } from '@/features/organizations/OrganizationPortalBanner';
import { pickProfilePhotoAsync } from '@/features/profile/pickProfilePhoto';
import { useAccessiblePatients } from '@/features/results/useClinicalData';
import { WhatsappContactModal } from '@/features/whatsapp/WhatsappContactModal';
import {
  isSupportedLanguage,
  LANGUAGE_NAMES,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { confirmAction } from '@/lib/confirmAction';
import { getErrorMessage } from '@/lib/errorMessages';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { ApiRequestError } from '@/services/apiClient';
import { fetchOwnProfile, saveOwnProfile } from '@/services/patientService';
import { usePatientContextStore } from '@/store/patientContextStore';
import { useProfilePhotoStore } from '@/store/profilePhotoStore';
import { type ThemeMode } from '@/store/themeStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../assets/images/logo-light.png') as number;
const HTTP_NOT_FOUND = 404;

interface ProfileFormValues {
  firstName: string;
  lastName: string;
}

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
  showDivider?: boolean;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
}

function ProfileMenuItem({
  icon,
  label,
  subtitle,
  onPress,
  showDivider = true,
  rightIcon = 'chevron-forward',
  iconColor,
}: MenuItemProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        pressed ? { backgroundColor: colors.surfaceSelected } : null,
      ]}
    >
      <View style={[styles.menuIconTile, { backgroundColor: colors.background }]}>
        <Ionicons name={icon} size={20} color={iconColor ?? colors.textBrand} />
      </View>
      <View style={styles.menuCopy}>
        <Text bold tone="primary">
          {label}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons name={rightIcon} size={18} color={colors.textSecondary} />
      {showDivider ? (
        <View style={[styles.insetDivider, { backgroundColor: colors.hairline }]} />
      ) : null}
    </Pressable>
  );
}

function ProfileMenuGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.xs + 2 }}>
      <Text variant="subtitle" bold tone="primary" accessibilityRole="header">
        {title}
      </Text>
      <Card variant="layered" style={styles.menuCard}>
        {children}
      </Card>
    </View>
  );
}

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, mode, setMode } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const [editing, setEditing] = useState(false);
  const [langExpanded, setLangExpanded] = useState(false);
  const [themeExpanded, setThemeExpanded] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  const photoUri = useProfilePhotoStore((state) => state.photoUri);
  const setPhotoFromPicker = useProfilePhotoStore((state) => state.setPhotoFromPicker);
  const clearPhoto = useProfilePhotoStore((state) => state.clearPhoto);

  const handlePickPhoto = async (): Promise<void> => {
    setPhotoError(null);
    setPickingPhoto(true);
    try {
      const outcome = await pickProfilePhotoAsync();
      if (outcome.status === 'denied') {
        setPhotoError(t('profile.photoPermissionDenied'));
        return;
      }
      if (outcome.status === 'picked') {
        await setPhotoFromPicker(outcome.uri);
        triggerSelectionHaptic();
      }
    } catch (error) {
      setPhotoError(getErrorMessage(error, t));
    } finally {
      setPickingPhoto(false);
    }
  };

  const handleRemovePhoto = (): void => {
    triggerSelectionHaptic();
    setPhotoError(null);
    void clearPhoto();
  };

  const selectedPatientId = usePatientContextStore((state) => state.selectedPatientId);
  const selectPatient = usePatientContextStore((state) => state.selectPatient);
  const accessible = useAccessiblePatients();

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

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

  const heroGradient: readonly [string, string, string] =
    scheme === 'dark'
      ? ['#070E36', '#0E1C61', '#15277C']
      : ['#00106B', '#00158A', '#0A1E6E'];

  const themeLabel =
    mode === 'light'
      ? t('theme.light')
      : mode === 'dark'
        ? t('theme.dark')
        : t('theme.system');

  return (
    <Screen showBrandHeader={false}>
      <Text variant="headline" bold tone="brand" accessibilityRole="header">
        {t('profile.title')}
      </Text>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View pointerEvents="none" style={styles.heroOrb} />

        <View style={styles.heroTopRow}>
          <Image
            source={OPTIMED_LOGO_LIGHT}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={t('common.appName')}
            style={styles.heroLogo}
          />
          <View style={styles.heroStatusPill}>
            <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
            <Text variant="caption" bold style={{ color: '#FFFFFF', fontSize: 11, lineHeight: 14 }}>
              {t('profile.familyActive')}
            </Text>
          </View>
        </View>

        {profile.isLoading ? (
          <Skeleton height={60} />
        ) : profile.isError && !notCreated ? (
          <ErrorState onRetry={() => void profile.refetch()} />
        ) : (
          <View style={styles.heroIdentityRow}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={photoUri ? t('profile.photoChange') : t('profile.photoAdd')}
              disabled={pickingPhoto}
              haptic="selection"
              onPress={() => void handlePickPhoto()}
              style={styles.avatarTouchWrap}
            >
              <AvatarCircle name={fullName} photoUrl={photoUri} size={68} variant="soft" />
              <View
                style={[
                  styles.cameraBadge,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.heroGradientMid,
                  },
                ]}
              >
                <Ionicons name="camera" size={13} color="#FFFFFF" />
              </View>
            </PressableScale>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="title" bold style={{ color: '#FFFFFF' }} numberOfLines={2}>
                {fullName}
              </Text>
              <Text
                variant="caption"
                style={{ color: colors.textOnHeaderMuted }}
                numberOfLines={2}
              >
                {notCreated ? t('profile.notCompletedText') : t('home.slogan')}
              </Text>
            </View>
          </View>
        )}

        {photoError ? (
          <Text
            variant="caption"
            accessibilityLiveRegion="polite"
            style={{ color: '#FFD7C4' }}
          >
            {photoError}
          </Text>
        ) : null}

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('profile.editProfileAction')}
          haptic
          onPress={() => setEditing((prev) => !prev)}
          style={styles.heroEditBtn}
        >
          <Ionicons
            name={editing ? 'close-outline' : 'create-outline'}
            size={16}
            color="#FFFFFF"
          />
          <Text variant="caption" bold style={{ color: '#FFFFFF' }}>
            {editing ? t('common.close') : t('profile.editProfileAction')}
          </Text>
        </PressableScale>
      </LinearGradient>

      {editing ? (
        <Card variant="layered">
          <View style={styles.photoActionsRow}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={photoUri ? t('profile.photoChange') : t('profile.photoAdd')}
              disabled={pickingPhoto}
              haptic="selection"
              onPress={() => void handlePickPhoto()}
              containerStyle={{ flex: 1 }}
              style={[styles.photoActionBtn, { backgroundColor: colors.surfaceSubtle }]}
            >
              <Ionicons name="camera-outline" size={17} color={colors.primary} />
              <Text variant="caption" semibold tone="brand" numberOfLines={1}>
                {photoUri ? t('profile.photoChange') : t('profile.photoAdd')}
              </Text>
            </PressableScale>

            {photoUri ? (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('profile.photoRemove')}
                haptic="selection"
                onPress={handleRemovePhoto}
                style={[styles.photoActionBtn, { backgroundColor: colors.errorLight }]}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error} />
                <Text variant="caption" semibold tone="error" numberOfLines={1}>
                  {t('profile.photoRemove')}
                </Text>
              </PressableScale>
            ) : null}
          </View>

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
        </Card>
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <Text variant="subtitle" bold tone="primary" accessibilityRole="header">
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
              <AvatarCircle name={fullName} photoUrl={photoUri} size={52} variant="primary" />
            </View>
            <Text variant="caption" bold tone="brand">
              {t('profile.familySelf')}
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
                    size={52}
                    variant={active ? 'primary' : 'muted'}
                  />
                </View>
                <Text variant="caption" bold={active} numberOfLines={1}>
                  {rel.fullName}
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
            <Text variant="caption" tone="secondary" numberOfLines={2} style={styles.centeredText}>
              {t('profile.familyAdd')}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <OrganizationPortalBanner />

      <ProfileMenuGroup title={t('profile.groupHealth')}>
        <ProfileMenuItem
          icon="medkit-outline"
          label={t('profile.menuPrescriptions')}
          onPress={() => router.navigate('/results')}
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
        />
        <ProfileMenuItem
          icon="newspaper-outline"
          label={t('profile.menuFeed')}
          onPress={() => router.push('/feed')}
          showDivider={false}
        />
      </ProfileMenuGroup>

      <ProfileMenuGroup title={t('profile.groupPayments')}>
        <ProfileMenuItem
          icon="card-outline"
          label={t('profile.menuPayments')}
          onPress={() => router.push('/payments')}
        />
        <ProfileMenuItem
          icon="business-outline"
          label={t('profile.menuOrganization')}
          onPress={() => router.push('/organization')}
          showDivider={false}
        />
      </ProfileMenuGroup>

      <ProfileMenuGroup title={t('profile.groupApp')}>
        <ProfileMenuItem
          icon="globe-outline"
          label={t('profile.language')}
          subtitle={LANGUAGE_NAMES[currentLang]}
          rightIcon={langExpanded ? 'chevron-up' : 'chevron-down'}
          onPress={() => setLangExpanded((prev) => !prev)}
        />
        {langExpanded ? (
          <View
            style={[
              styles.inlinePicker,
              { borderBottomWidth: 1, borderBottomColor: colors.border },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.langScrollRow}
            >
              {SUPPORTED_LANGUAGES.map((language) => {
                const active = currentLang === language;
                return (
                  <Pressable
                    key={language}
                    accessibilityRole="radio"
                    accessibilityLabel={LANGUAGE_NAMES[language]}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      void setAppLanguage(language);
                      setLangExpanded(false);
                    }}
                    style={[
                      styles.langScrollChip,
                      {
                        backgroundColor: active ? colors.primary : colors.background,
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
        ) : null}

        <ProfileMenuItem
          icon={scheme === 'dark' ? 'moon-outline' : 'sunny-outline'}
          label={t('theme.heading')}
          subtitle={themeLabel}
          rightIcon={themeExpanded ? 'chevron-up' : 'chevron-down'}
          onPress={() => setThemeExpanded((prev) => !prev)}
        />
        {themeExpanded ? (
          <View
            style={[
              styles.inlinePicker,
              { borderBottomWidth: 1, borderBottomColor: colors.border },
            ]}
          >
            <SegmentedControl<ThemeMode>
              value={mode}
              onChange={(next) => void setMode(next)}
              compact
              options={[
                { key: 'light', label: t('theme.light') },
                { key: 'dark', label: t('theme.dark') },
                { key: 'system', label: t('theme.system') },
              ]}
            />
          </View>
        ) : null}

        <ProfileMenuItem
          icon="notifications-outline"
          label={t('profile.menuNotifications')}
          onPress={() => router.push('/notifications')}
        />
        <ProfileMenuItem
          icon="logo-whatsapp"
          label={t('profile.menuWhatsapp')}
          iconColor={colors.success}
          onPress={() => setWhatsappOpen(true)}
        />
        <ProfileMenuItem
          icon="information-circle-outline"
          label={t('profile.menuAbout')}
          onPress={() => router.push('/about')}
          showDivider={false}
        />
      </ProfileMenuGroup>

      <ProfileMenuGroup title={t('profile.groupLegal')}>
        <ProfileMenuItem
          icon="shield-checkmark-outline"
          label={t('profile.menuKvkk')}
          rightIcon="open-outline"
          onPress={() => router.push('/privacy')}
          showDivider={false}
        />
      </ProfileMenuGroup>

      <WhatsappContactModal visible={whatsappOpen} onClose={() => setWhatsappOpen(false)} />

      <Button
        label={t('profile.logout')}
        variant="dangerOutline"
        icon="log-out-outline"
        onPress={confirmLogout}
        loading={logout.isPending}
      />

      <View style={styles.socialSection}>
        <Text variant="caption" bold tone="secondary" style={styles.centeredText}>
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

      <View style={styles.footerBrand}>
        <OptimedWordmark size="sm" />
        <Text variant="caption" tone="secondary">
          {t('profile.version', { version: APP_VERSION })}
        </Text>
        {__DEV__ ? (
          <Link href="/dev/styleguide" accessibilityRole="link">
            <Text variant="caption" tone="secondary">
              Stil rehberi (geliştirme)
            </Text>
          </Link>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 24,
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOrb: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroLogo: {
    width: 112,
    height: 21,
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  heroIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarTouchWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  photoActionBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
  },
  heroEditBtn: {
    alignSelf: 'flex-start',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  familyRow: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  familyItem: {
    alignItems: 'center',
    width: 74,
    gap: 4,
  },
  familyRing: {
    padding: 3,
    borderRadius: radius.pill,
    borderWidth: 2,
  },
  addRelativeCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  menuRow: {
    position: 'relative',
    minHeight: MIN_TOUCH_TARGET + 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  menuIconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
    gap: 1,
  },
  insetDivider: {
    position: 'absolute',
    left: 68,
    right: 0,
    bottom: 0,
    height: 1,
  },
  inlinePicker: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  langScrollRow: {
    gap: spacing.xs + 2,
  },
  langScrollChip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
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
  footerBrand: {
    alignItems: 'center',
    gap: 4,
    paddingTop: spacing.xs,
  },
  centeredText: {
    textAlign: 'center',
  },
});
