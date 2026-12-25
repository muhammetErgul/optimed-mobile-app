import { useId } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { CampaignItem } from '@optimed/shared';
import { SmartImage } from '@/components/SmartImage';
import { Badge, Card, Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';
import { primaryRuleBadgeLabel } from './useCampaigns';

interface Props {
  campaign: CampaignItem;
}

export function CampaignCard({ campaign }: Props) {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');

  const badgeText = primaryRuleBadgeLabel(campaign);
  const topRule = campaign.rules[0];
  const scrimColors: readonly [string, string] =
    scheme === 'dark'
      ? ['rgba(5, 11, 43, 0.0)', 'rgba(5, 11, 43, 0.80)']
      : ['rgba(0, 14, 92, 0.0)', 'rgba(0, 14, 92, 0.62)'];

  return (
    <Card variant="layered" style={styles.card}>
      <View style={styles.coverWrap}>
        {campaign.imageUrl ? (
          <>
            <SmartImage
              source={{ uri: campaign.imageUrl }}
              accessibilityLabel={campaign.title}
              fallbackIcon="pricetag-outline"
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient colors={scrimColors} style={StyleSheet.absoluteFill} />
          </>
        ) : (
          <LinearGradient
            colors={[colors.heroGradientStart, colors.heroGradientMid, colors.heroGradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.fallbackCover]}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 320 158"
              preserveAspectRatio="xMidYMid slice"
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <RadialGradient id={`cmpGlow_${uid}`} cx="78%" cy="32%" r="54%">
                  <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.34" />
                  <Stop offset="100%" stopColor="#00158A" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx="250" cy="50" r="110" fill={`url(#cmpGlow_${uid})`} />
              <Circle
                cx="64"
                cy="128"
                r="74"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
              />
              <Circle
                cx="260"
                cy="52"
                r="48"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
            </Svg>
            <View style={[styles.fallbackIconCircle, { backgroundColor: colors.surfaceGlass }]}>
              <Ionicons name="pricetag-outline" size={30} color="#FFFFFF" />
            </View>
          </LinearGradient>
        )}

        <View style={styles.badgeOverlayRow}>
          {badgeText ? (
            <View style={[styles.accentPill, { backgroundColor: colors.accent }]}>
              <Ionicons name="sparkles" size={12} color={colors.textOnAccent} />
              <Text variant="caption" bold style={{ color: colors.textOnAccent }}>
                {badgeText}
              </Text>
            </View>
          ) : (
            <View />
          )}

          {topRule?.combinable ? (
            <Badge label={t('campaigns.combinableBadge')} tone="info" />
          ) : null}
        </View>
      </View>

      <View style={styles.body}>
        <Text variant="subtitle" bold tone="brand" numberOfLines={2}>
          {campaign.title}
        </Text>
        {campaign.description ? (
          <Text tone="secondary" style={styles.description}>
            {campaign.description}
          </Text>
        ) : null}
        {campaign.hospitalName ? (
          <View style={[styles.metaFooter, { borderTopColor: colors.hairline }]}>
            <Ionicons name="location-outline" size={14} color={colors.info} />
            <Text variant="caption" semibold style={{ color: colors.info }}>
              {campaign.hospitalName}
            </Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
    borderWidth: 0,
  },
  coverWrap: {
    width: '100%',
    height: 158,
    position: 'relative',
    overflow: 'hidden',
  },
  fallbackCover: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOverlayRow: {
    position: 'absolute',
    top: spacing.sm + 2,
    left: spacing.sm + 2,
    right: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  accentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  description: {
    lineHeight: 22,
  },
  metaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderTopWidth: 1,
    paddingTop: spacing.xs + 4,
    marginTop: spacing.xs,
  },
});
