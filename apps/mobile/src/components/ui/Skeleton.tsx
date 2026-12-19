import { StyleSheet, View, type DimensionValue } from 'react-native';
import { radius, useTheme } from '@/theme';

interface Props {
  width?: DimensionValue;
  height?: number;
}

const DEFAULT_HEIGHT = 16;

/** Static placeholder (no animation) shown while content loads. */
export function Skeleton({ width = '100%', height = DEFAULT_HEIGHT }: Props) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Yükleniyor"
      accessibilityState={{ busy: true }}
      style={[styles.block, { width, height, backgroundColor: colors.skeleton }]}
    />
  );
}

const styles = StyleSheet.create({ block: { borderRadius: radius.sm } });
