import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { MIN_TOUCH_TARGET, fontSizes, radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  error?: string;
}

export function Input({ label, leadingIcon, error, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text variant="caption" bold style={{ color: colors.textBrand }}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.fieldBox,
          {
            borderColor: error ? colors.error : colors.border,
            backgroundColor: colors.surface,
          },
        ]}
      >
        {leadingIcon ? (
          <Ionicons name={leadingIcon} size={20} color={colors.textSecondary} />
        ) : null}
        <TextInput
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={colors.textSecondary}
          allowFontScaling
          {...rest}
          style={[styles.input, { color: colors.textPrimary }]}
        />
      </View>
      {error ? (
        <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  fieldBox: {
    minHeight: Math.max(50, MIN_TOUCH_TARGET),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    fontSize: fontSizes.body,
  },
});
