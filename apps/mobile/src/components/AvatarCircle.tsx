import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { radius, useTheme } from '@/theme';

interface Props {
  name: string;
  size?: number;
  variant?: 'primary' | 'soft' | 'muted';
}

export function extractInitials(rawName: string): string {
  const cleaned = rawName.replace(/\b(Uzm\.|Op\.|Prof\.|Doç\.|Dr\.)\s*/gi, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OP';
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? 'OP').toUpperCase();
  const first = parts[0]?.[0] ?? 'O';
  const last = parts[parts.length - 1]?.[0] ?? 'P';
  return `${first}${last}`.toUpperCase();
}

export function AvatarCircle({ name, size = 50, variant = 'primary' }: Props) {
  const { colors } = useTheme();
  const initials = extractInitials(name);

  const bg =
    variant === 'primary' ? colors.primary : variant === 'soft' ? colors.infoLight : colors.border;
  const fg =
    variant === 'primary'
      ? colors.textOnPrimary
      : variant === 'soft'
        ? colors.info
        : colors.textSecondary;

  return (
    <View
      accessible
      accessibilityLabel={name}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: radius.pill,
          backgroundColor: bg,
        },
      ]}
    >
      <Text variant={size >= 56 ? 'subtitle' : 'body'} bold style={{ color: fg }}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
