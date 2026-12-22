import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from '@/components/ui';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import { radius, spacing, useTheme } from '@/theme';

export function SlideVisualAppointment() {
  const { colors } = useTheme();

  return (
    <View style={styles.stage}>
      <View style={styles.photoCard}>
        <Image
          source={HOSPITAL_IMAGES.cerkezkoy}
          resizeMode="cover"
          accessibilityRole="image"
          accessibilityLabel="Optimed Çerkezköy Hastanesi"
          style={styles.heroPhoto}
        />
        <View style={styles.photoScrim} />
      </View>

      <View
        style={[
          styles.topBadge,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
        <Text variant="caption" bold tone="brand" style={styles.badgeText}>
          7/24 · 3 Şube
        </Text>
      </View>

      <View
        style={[
          styles.floatingAppointment,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.calTile, { backgroundColor: colors.accent }]}>
          <Ionicons name="calendar" size={18} color={colors.textOnAccent} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={[styles.previewLineStrong, { backgroundColor: colors.primaryLight }]} />
          <View style={[styles.previewLineSoft, { backgroundColor: colors.border }]} />
        </View>
        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
      </View>
    </View>
  );
}

export function SlideVisualResults() {
  const { colors } = useTheme();

  return (
    <View style={styles.stage}>
      <View
        style={[
          styles.backCard,
          { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.22)' },
        ]}
      />

      <View
        style={[
          styles.chartCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.chartHeader}>
          <View style={[styles.miniIconCircle, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="flask" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={[styles.previewLineStrong, { backgroundColor: colors.primaryLight, width: '58%' }]} />
            <View style={[styles.previewLineSoft, { backgroundColor: colors.border, width: '40%' }]} />
          </View>
          <View style={[styles.statusPill, { backgroundColor: colors.successLight }]}>
            <Ionicons name="checkmark-circle" size={12} color={colors.success} />
            <Text variant="caption" bold style={{ color: colors.success, fontSize: 10, lineHeight: 12 }}>
              Normal
            </Text>
          </View>
        </View>

        <View style={styles.svgWrap}>
          <Svg width="100%" height={104} viewBox="0 0 260 104">
            <Defs>
              <SvgLinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={colors.info} stopOpacity="0.28" />
                <Stop offset="100%" stopColor={colors.info} stopOpacity="0.02" />
              </SvgLinearGradient>
            </Defs>
            <Path
              d="M12 74 C 52 72, 68 46, 108 50 C 148 54, 168 24, 208 30 C 228 33, 240 22, 248 20 L 248 96 L 12 96 Z"
              fill="url(#trendFill)"
            />
            <Path
              d="M12 74 C 52 72, 68 46, 108 50 C 148 54, 168 24, 208 30 C 228 33, 240 22, 248 20"
              fill="none"
              stroke={colors.primary}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <Circle cx={108} cy={50} r={5} fill={colors.surface} stroke={colors.primary} strokeWidth={2.5} />
            <Circle cx={208} cy={30} r={5} fill={colors.surface} stroke={colors.primary} strokeWidth={2.5} />
            <Circle cx={248} cy={20} r={6} fill={colors.accent} stroke={colors.surface} strokeWidth={2.5} />
          </Svg>
        </View>

        <View style={[styles.rangeTrack, { backgroundColor: colors.background }]}>
          <View style={[styles.rangeBand, { backgroundColor: colors.infoLight }]} />
          <View style={[styles.rangeDot, { backgroundColor: colors.primary }]} />
        </View>
      </View>

      <View
        style={[
          styles.aiFloatChip,
          { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.4)' },
        ]}
      >
        <Ionicons name="sparkles" size={14} color={colors.textOnAccent} />
        <Text variant="caption" bold style={{ color: colors.textOnAccent, fontSize: 11, lineHeight: 13 }}>
          AI Özet
        </Text>
      </View>

      <View
        style={[
          styles.pdfFloatChip,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Ionicons name="document-text-outline" size={15} color={colors.info} />
        <Text variant="caption" bold tone="brand" style={{ fontSize: 11, lineHeight: 13 }}>
          PDF
        </Text>
      </View>
    </View>
  );
}

export function SlideVisualTracking() {
  const { colors } = useTheme();

  return (
    <View style={styles.stage}>
      <View
        style={[
          styles.backCard,
          { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.22)' },
        ]}
      />

      <View
        style={[
          styles.trackingCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.heartBadge, { backgroundColor: colors.accentLight }]}>
          <Ionicons name="heart" size={26} color={colors.accent} />
        </View>

        <View style={styles.pulseWrap}>
          <Svg width="100%" height={44} viewBox="0 0 240 44">
            <Path
              d="M6 24 L56 24 L72 10 L88 36 L104 6 L120 30 L134 24 L182 24 L194 14 L206 30 L218 24 L234 24"
              fill="none"
              stroke={colors.accent}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>

        <View style={styles.chipCluster}>
          <View style={[styles.featureChip, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="medkit" size={15} color={colors.primary} />
            <Text variant="caption" bold tone="brand" style={styles.chipText}>
              İlaç
            </Text>
          </View>
          <View style={[styles.featureChip, { backgroundColor: colors.successLight }]}>
            <Ionicons name="videocam" size={15} color={colors.success} />
            <Text variant="caption" bold style={[styles.chipText, { color: colors.success }]}>
              e-Muayene
            </Text>
          </View>
          <View style={[styles.featureChip, { backgroundColor: colors.infoLight }]}>
            <Ionicons name="people" size={15} color={colors.info} />
            <Text variant="caption" bold style={[styles.chipText, { color: colors.info }]}>
              Aile
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.reminderFloat,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.miniIconCircle, { backgroundColor: colors.infoLight, width: 32, height: 32 }]}>
          <Ionicons name="notifications" size={16} color={colors.info} />
        </View>
        <View style={{ gap: 2 }}>
          <View style={[styles.previewLineStrong, { backgroundColor: colors.primaryLight, width: 68 }]} />
          <View style={[styles.previewLineSoft, { backgroundColor: colors.border, width: 46 }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  photoCard: {
    width: '92%',
    height: 224,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
  },
  heroPhoto: {
    width: '100%',
    height: '100%',
  },
  photoScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 76,
    backgroundColor: 'rgba(0, 16, 107, 0.34)',
  },
  topBadge: {
    position: 'absolute',
    top: 12,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
  },
  floatingAppointment: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 214,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  calTile: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLineStrong: {
    height: 8,
    borderRadius: 4,
    width: '78%',
  },
  previewLineSoft: {
    height: 6,
    borderRadius: 3,
    width: '54%',
  },
  backCard: {
    position: 'absolute',
    width: '82%',
    height: 204,
    borderRadius: 24,
    borderWidth: 1,
    transform: [{ rotate: '-4deg' }, { translateY: -8 }],
  },
  chartCard: {
    width: '88%',
    borderRadius: 22,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  miniIconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  svgWrap: {
    width: '100%',
    height: 104,
  },
  rangeTrack: {
    height: 8,
    borderRadius: radius.pill,
    position: 'relative',
    overflow: 'hidden',
  },
  rangeBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '20%',
    width: '56%',
    borderRadius: radius.pill,
  },
  rangeDot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '62%',
    width: 8,
    borderRadius: 4,
  },
  aiFloatChip: {
    position: 'absolute',
    top: 14,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pdfFloatChip: {
    position: 'absolute',
    bottom: 14,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  trackingCard: {
    width: '88%',
    borderRadius: 22,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  heartBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseWrap: {
    width: '100%',
    height: 44,
  },
  chipCluster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  chipText: {
    fontSize: 11,
    lineHeight: 14,
  },
  reminderFloat: {
    position: 'absolute',
    top: 14,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
