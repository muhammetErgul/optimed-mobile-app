import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PressableScale, Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { useMyOrganizations } from './useOrganizations';

export function OrganizationPortalBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const memberships = useMyOrganizations();
  const primary = memberships.data?.[0];

  if (primary) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${primary.organization.name} — ${t('organization.openPortalButton')}`}
        haptic="selection"
        onPress={() => router.push('/organization')}
        style={[styles.strip, { backgroundColor: colors.successLight }]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
          <Ionicons name="shield-checkmark" size={20} color={colors.success} />
        </View>

        <View style={styles.copy}>
          <Text semibold style={{ color: colors.success }} numberOfLines={1}>
            {primary.organization.name}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {t('organization.autoAppliedNote')}
          </Text>
        </View>

        <View style={[styles.chevronCircle, { backgroundColor: colors.surface }]}>
          <Ionicons name="chevron-forward" size={16} color={colors.success} />
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t('organization.bannerTitle')} — ${t('organization.verifyCta')}`}
      haptic="selection"
      onPress={() => router.push('/organization')}
      style={[styles.strip, { backgroundColor: colors.surfaceSubtle }]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
        <Ionicons name="business-outline" size={20} color={colors.primary} />
      </View>

      <View style={styles.copy}>
        <Text semibold tone="brand" numberOfLines={1}>
          {t('organization.bannerTitle')}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={2}>
          {t('organization.bannerSubtitle')}
        </Text>
      </View>

      <View style={[styles.ctaPill, { backgroundColor: colors.primary }]}>
        <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
          {t('organization.verifyCta')}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  strip: {
    minHeight: MIN_TOUCH_TARGET + 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.xl,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  chevronCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ctaPill: {
    minHeight: 34,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
