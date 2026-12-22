import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Text } from './Text';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'accent';

interface Props {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
}

const FG_KEYS: Record<BadgeTone, keyof ColorTokens> = {
  neutral: 'textSecondary',
  success: 'success',
  warning: 'warning',
  error: 'error',
  info: 'info',
  accent: 'accent',
};

const BG_KEYS: Record<BadgeTone, keyof ColorTokens> = {
  neutral: 'background',
  success: 'successLight',
  warning: 'warningLight',
  error: 'errorLight',
  info: 'infoLight',
  accent: 'accentLight',
};

export function Badge({ label, tone = 'neutral', icon }: Props) {
  const { colors } = useTheme();
  const fg = colors[FG_KEYS[tone]];
  const bg = colors[BG_KEYS[tone]];
  return (
    <View accessible accessibilityLabel={label} style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : null}
      <Text
        variant="caption"
        bold
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={{ color: fg, flexShrink: 1 }}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
});
