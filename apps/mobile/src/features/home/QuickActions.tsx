import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, PressableScale, Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

interface SecondaryActionProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  onPress: () => void;
}

function SecondaryAction({ title, icon, iconBg, iconColor, onPress }: SecondaryActionProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      haptic="selection"
      onPress={onPress}
      containerStyle={styles.stripItemContainer}
      style={styles.stripItem}
    >
      <View style={[styles.stripIconCircle, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text
        variant="caption"
        semibold
        tone="brand"
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={styles.stripLabel}
      >
        {title}
      </Text>
    </PressableScale>
  );
}

export function QuickActions() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('home.quickActionsHeading')}
      </Text>

      {/* Tier 1: Two prominent asymmetric-feel primary actions */}
      <View style={styles.primaryRow}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('home.quickAppointment')}
          accessibilityHint={t('home.quickAppointmentHint')}
          haptic="light"
          onPress={() => router.push('/appointments/new')}
          containerStyle={styles.primaryContainer}
        >
          <LinearGradient
            colors={[colors.heroGradientStart, colors.heroGradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.primaryCard, styles.primaryShadow, { shadowColor: colors.heroGradientStart }]}
          >
            <View style={[styles.primaryIconBadge, { backgroundColor: colors.accent }]}>
              <Ionicons name="calendar" size={20} color={colors.textOnAccent} />
            </View>
            <View style={styles.primaryCopy}>
              <Text bold style={styles.primaryTitle} numberOfLines={1}>
                {t('home.quickAppointment')}
              </Text>
              <Text
                variant="caption"
                style={{ color: colors.textOnHeaderMuted, fontSize: 11.5, lineHeight: 15 }}
                numberOfLines={1}
              >
                {t('home.quickAppointmentSub')}
              </Text>
            </View>
          </LinearGradient>
        </PressableScale>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('home.quickResults')}
          accessibilityHint={t('home.quickResultsHint')}
          haptic="light"
          onPress={() => router.navigate('/results')}
          containerStyle={styles.primaryContainer}
        >
          <Card variant="layered" style={styles.secondaryHeroCard}>
            <View style={[styles.primaryIconBadge, { backgroundColor: colors.infoLight }]}>
              <Ionicons name="clipboard-outline" size={20} color={colors.info} />
            </View>
            <View style={styles.primaryCopy}>
              <Text bold tone="brand" style={styles.secondaryTitle} numberOfLines={1}>
                {t('home.quickResults')}
              </Text>
              <Text
                variant="caption"
                tone="secondary"
                style={{ fontSize: 11.5, lineHeight: 15 }}
                numberOfLines={1}
              >
                {t('home.quickResultsSub')}
              </Text>
            </View>
          </Card>
        </PressableScale>
      </View>

      {/* Tier 2: Single borderless tonal strip for 4 secondary shortcuts */}
      <Card variant="tonal" style={styles.strip}>
        <SecondaryAction
          title={t('home.quickHospitals')}
          icon="business-outline"
          iconBg={colors.infoLight}
          iconColor={colors.info}
          onPress={() => router.push('/hospitals')}
        />
        <SecondaryAction
          title={t('home.quickPrescriptions')}
          icon="medkit-outline"
          iconBg={colors.primaryLight}
          iconColor={colors.primary}
          onPress={() => router.navigate('/results')}
        />
        <SecondaryAction
          title={t('home.quickCalorie')}
          icon="restaurant-outline"
          iconBg={colors.accentLight}
          iconColor={colors.accent}
          onPress={() => router.push('/ai/calorie')}
        />
        <SecondaryAction
          title={t('home.quickRecommendations')}
          icon="bulb-outline"
          iconBg={colors.successLight}
          iconColor={colors.success}
          onPress={() => router.push('/ai/recommendations')}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  primaryContainer: {
    flex: 1,
  },
  primaryCard: {
    minHeight: 108,
    borderRadius: radius.xl,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  primaryShadow: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.22,
        shadowRadius: 16,
      },
      android: { elevation: 4 },
      web: { boxShadow: '0px 10px 24px rgba(0, 14, 92, 0.20)' },
      default: {},
    }),
  },
  secondaryHeroCard: {
    minHeight: 108,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  primaryIconBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCopy: {
    gap: 2,
  },
  primaryTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
  },
  secondaryTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.xs + 2,
    gap: 2,
  },
  stripItemContainer: {
    flex: 1,
  },
  stripItem: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  stripIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripLabel: {
    fontSize: 10.5,
    lineHeight: 13.5,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
});
