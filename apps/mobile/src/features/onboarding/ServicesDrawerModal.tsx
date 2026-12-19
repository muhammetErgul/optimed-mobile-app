import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { buildHospitalMapsUrl, HOSPITAL_BRANCH_DIRECTORY } from '@/constants/hospitals';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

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
  onPress: () => void;
}

function DrawerRow({ icon, iconBg, iconColor, label, onPress }: DrawerRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.drawerRow, { opacity: pressed ? 0.78 : 1 }]}
    >
      <View style={[styles.rowIconCircle, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <Text bold style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ServicesDrawerModal({ visible, onClose, onProceedSignIn }: Props) {
  const { t } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.drawerSheet,
            { backgroundColor: colors.surface, borderRightColor: colors.border },
          ]}
        >
          <View style={[styles.drawerHeader, { backgroundColor: colors.headerBackground }]}>
            <SafeAreaView edges={['top']}>
              <View style={styles.drawerHeaderRow}>
                <Image
                  source={OPTIMED_LOGO_LIGHT}
                  resizeMode="contain"
                  accessibilityRole="image"
                  accessibilityLabel={t('common.appName')}
                  style={styles.logo}
                />

                <View style={styles.headerActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('theme.toggleLabel')}
                    onPress={() => void toggleScheme()}
                    style={[styles.roundBtn, { backgroundColor: colors.headerControlBg }]}
                  >
                    <Ionicons
                      name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                      size={19}
                      color={colors.textOnPrimary}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                    onPress={onClose}
                    style={[styles.roundBtn, { backgroundColor: colors.headerControlBg }]}
                  >
                    <Ionicons name="close" size={20} color={colors.textOnPrimary} />
                  </Pressable>
                </View>
              </View>
            </SafeAreaView>
          </View>

          <ScrollView contentContainerStyle={styles.scrollBody}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.drawerSignInTitle')}
              onPress={onProceedSignIn}
              style={[
                styles.signInCard,
                { backgroundColor: colors.primaryLight, borderColor: colors.border },
              ]}
            >
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                <Ionicons name="person" size={20} color={colors.textOnPrimary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text bold tone="brand">
                  {t('onboarding.drawerSignInTitle')}
                </Text>
                <Text variant="caption" tone="secondary">
                  {t('onboarding.drawerSignInSub')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            <Text variant="caption" bold tone="secondary" style={styles.groupHeading}>
              {t('onboarding.drawerGroupClinical')}
            </Text>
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
                label={`${branch.title} (${branch.phoneDisplay})`}
                onPress={() => void Linking.openURL(buildHospitalMapsUrl(branch.code))}
              />
            ))}
          </ScrollView>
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
    borderRightWidth: 1,
  },
  dismissArea: {
    flex: 1,
  },
  drawerHeader: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  drawerHeaderRow: {
    paddingTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  logo: {
    width: 132,
    height: 24,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    padding: spacing.md,
    gap: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  signInCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupHeading: {
    marginTop: spacing.sm,
    marginBottom: 2,
  },
  drawerRow: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 6,
  },
  rowIconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
