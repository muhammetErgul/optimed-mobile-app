import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';

/**
 * standard    – default information card
 * interactive – tappable card, slightly stronger border
 * featured    – prominent card with a brand accent edge
 * flat        – no elevation, for dense lists
 * layered     – elevated primary surface with refined wide shadow depth
 * tonal       – borderless subtle tinted surface to reduce repetitive card boxes
 */
export type CardVariant = 'standard' | 'interactive' | 'featured' | 'flat' | 'layered' | 'tonal';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: CardVariant;
  selected?: boolean;
}

export function Card({ children, style, variant = 'standard', selected = false }: Props) {
  const { colors } = useTheme();
  const isFlat = variant === 'flat';
  const isTonal = variant === 'tonal';
  const isLayered = variant === 'layered';

  const backgroundColor = selected
    ? colors.surfaceSelected
    : isTonal
      ? colors.surfaceSubtle
      : isLayered
        ? colors.surfaceElevated
        : colors.surface;

  const borderColor = selected ? colors.primary : isTonal ? 'transparent' : colors.border;

  return (
    <View
      style={[
        styles.card,
        isTonal ? styles.tonal : null,
        isLayered ? styles.layered : isFlat || isTonal ? null : styles.elevated,
        {
          backgroundColor,
          borderColor,
          shadowColor: colors.primaryDark,
        },
        variant === 'featured'
          ? { borderLeftWidth: 4, borderLeftColor: colors.accent }
          : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  tonal: {
    borderWidth: 0,
  },
  elevated: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0px 2px 10px rgba(0, 21, 138, 0.05)',
      },
      default: {},
    }),
  },
  layered: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.09,
        shadowRadius: 18,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 10px 28px rgba(0, 21, 138, 0.08)',
      },
      default: {},
    }),
  },
});
