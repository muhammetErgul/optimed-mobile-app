import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type ImageResizeMode,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { motion, useTheme } from '@/theme';

interface Props {
  source: ImageSourcePropType;
  accessibilityLabel?: string;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ViewStyle>;
  fallbackIcon?: keyof typeof Ionicons.glyphMap;
}

/**
 * Image with a stable-size placeholder, a short fade-in on load and an icon fallback on error.
 * The container keeps its dimensions at all times so loading never shifts layout.
 */
export function SmartImage({
  source,
  accessibilityLabel,
  resizeMode = 'cover',
  style,
  fallbackIcon = 'image-outline',
}: Props) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const [failed, setFailed] = useState(false);

  useEffect(() => () => opacity.stopAnimation(), [opacity]);

  const onLoad = (): void => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: reduced ? 0 : motion.select,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.box, { backgroundColor: colors.skeleton }, style]}>
      {failed ? (
        <View style={styles.center}>
          <Ionicons name={fallbackIcon} size={32} color={colors.textSecondary} />
        </View>
      ) : (
        <Animated.Image
          source={source}
          resizeMode={resizeMode}
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel}
          onLoad={onLoad}
          onError={() => setFailed(true)}
          style={[styles.image, { opacity }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
