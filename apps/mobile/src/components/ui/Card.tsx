import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';

/**
 * standard    – default information card
 * interactive – tappable card, slightly stronger border
 * featured    – prominent card with a brand accent edge
 * flat        – no elevation, for dense lists
 */
export type CardVariant = 'standard' | 'interactive' | 'featured' | 'flat';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: CardVariant;
  selected?: boolean;
}

export function Card({ children, style, variant = 'standard', selected = false }: Props) {
  const { colors } = useTheme();
  const isFlat = variant === 'flat';
  return (
    <View
      style={[
        styles.card,
        isFlat ? null : styles.elevated,
        {
          backgroundColor: selected ? colors.surfaceSelected : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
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
});
