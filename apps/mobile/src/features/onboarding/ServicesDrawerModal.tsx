import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { Text } from '@/components/ui';
import { buildHospitalMapsUrl, HOSPITAL_BRANCH_DIRECTORY } from '@/constants/hospitals';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../../assets/images/logo-light.png') as number;

interface Props {
  visible: boolean;
  onClose: () => void;
  onProceedSignIn: () => void;
}

interface DrawerRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  label: string;
  trailing?: string;
  onPress: () => void;
}

function DrawerRow({ icon, iconBg, iconColor, label, trailing, onPress }: DrawerRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={trailing ? `${label} ${trailing}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.drawerRow, { opacity: pressed ? 0.72 : 1 }]}
    >
      <View style={[styles.rowIconCircle, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <Text bold style={{ flex: 1 }}>
        {label}
      </Text>
      {trailing ? (
        <Text variant="caption" bold tone="secondary">
          {trailing}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function ServicesDrawerModal({ visible, onClose, onProceedSignIn }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const insets = useSafeAreaInsets();

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    void setAppLanguage(next);
  };

  const topInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight ?? 0)
      : insets.top;

  const bottomPadding = Math.max(insets.bottom, spacing.md);

  const headerGradient: readonly [string, string, string] =
    scheme === 'dark'
      ? ['#0C174A', '#131D42', colors.surface]
      : ['#E8EEFF', '#F5F7FD', colors.surface];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.drawerSheet,
            { backgroundColor: colors.surface, borderRightColor: colors.border },
          ]}
        >
          <LinearGradient
            colors={headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.seamlessHeader, { paddingTop: topInset + spacing.sm }]}
          >
            <View style={styles.topRow}>
              {scheme === 'dark' ? (
                <Image
                  source={OPTIMED_LOGO_LIGHT}
                  resizeMode="contain"
                  accessibilityRole="image"
                  accessibilityLabel={t('common.appName')}
                  style={styles.logo}
                />
              ) : (
                <OptimedWordmark size="md" />
              )}

              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('theme.toggleLabel')}
                  onPress={() => void toggleScheme()}
                  style={({ pressed }) => [styles.minimalIconBtn, { opacity: pressed ? 0.65 : 1 }]}
                >
                  <Ionicons
                    name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={21}
                    color={colors.textBrand}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                  onPress={onClose}
                  style={({ pressed }) => [styles.minimalIconBtn, { opacity: pressed ? 0.65 : 1 }]}
                >
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.drawerSignInTitle')}
              onPress={onProceedSignIn}
              style={({ pressed }) => [styles.profilePromptRow, { opacity: pressed ? 0.78 : 1 }]}
            >
              <View style={[styles.avatarCircle, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="person" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyLarge" bold tone="brand">
                  {t('onboarding.drawerSignInTitle')}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={2}>
                  {t('onboarding.drawerSignInSub')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>
          </LinearGradient>

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <DrawerRow
              icon="add-circle-outline"
              iconBg={colors.accentLight}
              iconColor={colors.accent}
              label={t('home.quickAppointment')}
              onPress={onProceedSignIn}
            />
            <DrawerRow
              icon="calendar-outline"
              iconBg={colors.infoLight}
              iconColor={colors.info}
              label={t('features.appointmentsTitle')}
              onPress={onProceedSignIn}
            />
            <DrawerRow
              icon="flask-outline"
              iconBg={colors.successLight}
              iconColor={colors.success}
              label={t('features.resultsTitle')}
              onPress={onProceedSignIn}
            />

            <Text variant="caption" bold tone="secondary" style={styles.groupHeading}>
              {t('onboarding.drawerGroupTracking')}
            </Text>
            <DrawerRow
              icon="medkit-outline"
              iconBg={colors.primaryLight}
              iconColor={colors.primary}
              label={t('profile.menuPrescriptions')}
              onPress={onProceedSignIn}
            />
            <DrawerRow
              icon="pricetag-outline"
              iconBg={colors.warningLight}
              iconColor={colors.warning}
              label={t('features.campaignsTitle')}
              onPress={onProceedSignIn}
            />
            <DrawerRow
              icon="business-outline"
              iconBg={colors.infoLight}
              iconColor={colors.info}
              label={t('profile.menuOrganization')}
              onPress={onProceedSignIn}
            />
            <DrawerRow
              icon="card-outline"
              iconBg={colors.accentLight}
              iconColor={colors.accent}
              label={t('profile.menuPayments')}
              onPress={onProceedSignIn}
            />

            <Text variant="caption" bold tone="secondary" style={styles.groupHeading}>
              {t('onboarding.drawerGroupBranches')}
            </Text>
            {HOSPITAL_BRANCH_DIRECTORY.map((branch) => (
              <DrawerRow
                key={branch.code}
                icon="location-outline"
                iconBg={colors.infoLight}
                iconColor={colors.info}
                label={branch.title}
                onPress={() => void Linking.openURL(buildHospitalMapsUrl(branch.code))}
              />
            ))}

            <Text variant="caption" bold tone="secondary" style={styles.groupHeading}>
              {t('onboarding.drawerGroupSettings')}
            </Text>
            <DrawerRow
              icon="globe-outline"
              iconBg={colors.background}
              iconColor={colors.textBrand}
              label={t('onboarding.drawerLanguage')}
              trailing={currentLang.toUpperCase()}
              onPress={cycleLanguage}
            />
          </ScrollView>

          <View
            style={[
              styles.stickyFooter,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.surface,
                paddingBottom: bottomPadding,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('auth.loginCta')}
              onPress={onProceedSignIn}
              style={({ pressed }) => [styles.footerSignIn, { opacity: pressed ? 0.72 : 1 }]}
            >
              <Ionicons name="log-in-outline" size={21} color={colors.textBrand} />
              <Text bold tone="brand">
                {t('auth.loginCta')}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={styles.dismissArea}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(6, 12, 34, 0.55)',
  },
  drawerSheet: {
    width: '82%',
    maxWidth: 340,
    height: '100%',
    flexDirection: 'column',
    overflow: 'hidden',
    borderRightWidth: 1,
  },
  dismissArea: {
    flex: 1,
  },
  seamlessHeader: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    minHeight: MIN_TOUCH_TARGET,
  },
  logo: {
    width: 126,
    height: 24,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  minimalIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilePromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollBody: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    gap: 2,
  },
  groupHeading: {
    marginTop: spacing.md,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  drawerRow: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 6,
  },
  rowIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  footerSignIn: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
});
