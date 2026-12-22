import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';
import { PressableScale } from './PressableScale';

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'dangerOutline';

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  accessibilityHint,
}: Props) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary' ? colors.primary : variant === 'accent' ? colors.accent : colors.surface;

  const foreground =
    variant === 'primary'
      ? colors.textOnPrimary
      : variant === 'accent'
        ? colors.textOnAccent
        : variant === 'dangerOutline'
          ? colors.error
          : colors.primary;

  const borderColor =
    variant === 'outline'
      ? colors.primary
      : variant === 'dangerOutline'
        ? colors.error
        : background;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      haptic={variant === 'primary' || variant === 'accent'}
      onPress={onPress}
      style={[
        styles.base,
        {
          backgroundColor: background,
          borderColor,
        },
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={foreground} />
        ) : icon ? (
          <Ionicons name={icon} size={18} color={foreground} />
        ) : null}
        <Text
          bold
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={{ color: foreground, flexShrink: 1 }}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    minWidth: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
