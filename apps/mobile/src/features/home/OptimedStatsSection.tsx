import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { OPTIMED_GLOBE_IMAGE_URL } from '@/constants/optimedBrand';
import { radius, spacing, useTheme } from '@/theme';

interface StatTileProps {
  value: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

function StatTile({ value, label, icon }: StatTileProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.tile,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text variant="title" bold tone="brand">
        {value}
      </Text>
      <Text variant="caption" tone="secondary" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export function OptimedStatsSection() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('home.statsHeading')}
      </Text>

      <View style={styles.gridRow}>
        <StatTile value="50+" label={t('home.statDepartments')} icon="medkit-outline" />
        <StatTile value="150+" label={t('home.statDoctors')} icon="people-outline" />
      </View>

      <View style={styles.gridRow}>
        <StatTile value="36.000 m²" label={t('home.statArea')} icon="business-outline" />
        <StatTile value="300+" label={t('home.statBeds')} icon="bed-outline" />
      </View>

      <View style={[styles.globalCard, { backgroundColor: colors.headerBackground }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="caption" bold style={{ color: colors.accent }}>
            OPTIMED INTERNATIONAL
          </Text>
          <Text variant="subtitle" bold style={{ color: '#FFFFFF' }}>
            {t('home.statCountriesTitle')}
          </Text>
          <Text variant="caption" style={{ color: colors.primaryLight }}>
            {t('home.statCountriesSub')}
          </Text>
        </View>
        <Image
          source={{ uri: OPTIMED_GLOBE_IMAGE_URL }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel={t('home.statCountriesTitle')}
          style={styles.globe}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    gap: 4,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  globalCard: {
    borderRadius: radius.xl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    overflow: 'hidden',
  },
  globe: {
    width: 82,
    height: 82,
  },
});
