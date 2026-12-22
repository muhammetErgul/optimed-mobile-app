import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PressableScale, Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const ICON_SIZE = 17;
const BADGE_SIZE = 34;

interface QuickTileProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  hint?: string;
  onPress: () => void;
}

function QuickTile({ title, icon, iconBg, iconColor, hint, onPress }: QuickTileProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      containerStyle={styles.tileContainer}
      style={[
        styles.tile,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.primaryDark,
        },
      ]}
    >
      <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={ICON_SIZE} color={iconColor} />
      </View>
      <Text
        variant="caption"
        bold
        tone="brand"
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={{ flex: 1, fontSize: 12.5, lineHeight: 16, letterSpacing: -0.2 }}
        numberOfLines={2}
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

      <View style={styles.row}>
        <QuickTile
          title={t('home.quickAppointment')}
          icon="calendar"
          iconBg={colors.accentLight}
          iconColor={colors.accent}
          hint={t('home.quickAppointmentHint')}
          onPress={() => router.push('/appointments/new')}
        />
        <QuickTile
          title={t('home.quickResults')}
          icon="clipboard-outline"
          iconBg={colors.infoLight}
          iconColor={colors.primary}
          hint={t('home.quickResultsHint')}
          onPress={() => router.navigate('/results')}
        />
      </View>

      <View style={styles.row}>
        <QuickTile
          title={t('home.quickHospitals')}
          icon="business-outline"
          iconBg={colors.infoLight}
          iconColor={colors.info}
          onPress={() => router.push('/hospitals')}
        />
        <QuickTile
          title={t('home.quickPrescriptions')}
          icon="medkit-outline"
          iconBg={colors.primaryLight}
          iconColor={colors.primary}
          onPress={() => router.navigate('/results')}
        />
      </View>

      <View style={styles.row}>
        <QuickTile
          title={t('home.quickCalorie')}
          icon="restaurant-outline"
          iconBg={colors.accentLight}
          iconColor={colors.accent}
          onPress={() => router.push('/ai/calorie')}
        />
        <QuickTile
          title={t('home.quickRecommendations')}
          icon="bulb-outline"
          iconBg={colors.primaryLight}
          iconColor={colors.primary}
          onPress={() => router.push('/ai/recommendations')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tileContainer: {
    flex: 1,
  },
  tile: {
    flex: 1,
    minHeight: Math.max(70, MIN_TOUCH_TARGET),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 3,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.xl,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 1 },
      default: {},
    }),
  },
  iconBadge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
