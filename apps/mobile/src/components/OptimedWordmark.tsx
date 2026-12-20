import { StyleSheet, Text as RNText, View } from 'react-native';
import { useTheme } from '@/theme';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light';
  subtitle?: string;
  align?: 'left' | 'center';
}

export function OptimedWordmark({ size = 'md', tone = 'auto', subtitle, align = 'left' }: Props) {
  const { colors, scheme } = useTheme();
  const isLight = tone === 'light' || (tone === 'auto' && scheme === 'dark');
  const wordColor = isLight ? '#FFFFFF' : colors.primary;
  const subColor = isLight ? 'rgba(255,255,255,0.78)' : colors.textSecondary;

  const fontSize = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;
  const barWidth = size === 'sm' ? 7 : size === 'lg' ? 11 : 9;
  const barHeight = size === 'sm' ? 16 : size === 'lg' ? 25 : 20;

  return (
    <View style={[styles.wrap, align === 'center' ? styles.centered : null]}>
      <View style={styles.row}>
        <RNText
          accessibilityRole="text"
          style={[
            styles.word,
            {
              color: wordColor,
              fontSize,
              lineHeight: fontSize + 4,
            },
          ]}
        >
          OPTİMED
        </RNText>
        <View
          style={[
            styles.accentBlock,
            {
              width: barWidth,
              height: barHeight,
              backgroundColor: colors.accent,
            },
          ]}
        />
      </View>
      {subtitle ? (
        <RNText
          numberOfLines={1}
          style={[
            styles.subtitle,
            {
              color: subColor,
              textAlign: align,
            },
          ]}
        >
          {subtitle}
        </RNText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
  },
  centered: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  word: {
    fontWeight: '800',
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  accentBlock: {
    borderRadius: 2,
  },
  subtitle: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
    letterSpacing: 1.4,
  },
});
