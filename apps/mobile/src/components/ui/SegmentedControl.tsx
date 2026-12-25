import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { MIN_TOUCH_TARGET, radius, springs, useTheme } from '@/theme';
import { Text } from './Text';

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
}

interface Props<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (key: T) => void;
  /** Uses dark textPrimary pill instead of brand primary when enabled (e.g. auth sheets). */
  darkPill?: boolean;
  showCheckmark?: boolean;
  compact?: boolean;
}

const TRACK_PADDING = 4;

/** Sliding Reanimated segmented control with subtle selection haptic. Respects reduced-motion preferences. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  darkPill = false,
  showCheckmark = false,
  compact = false,
}: Props<T>) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((item) => item.key === value),
  );
  const translateX = useSharedValue(0);

  const innerWidth = Math.max(0, trackWidth - TRACK_PADDING * 2);
  const segmentWidth = options.length > 0 ? innerWidth / options.length : 0;

  useEffect(() => {
    const target = activeIndex * segmentWidth;
    if (reduced || trackWidth === 0) {
      translateX.value = target;
      return;
    }
    translateX.value = withSpring(target, springs.snappy);
  }, [activeIndex, reduced, segmentWidth, trackWidth, translateX]);

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onLayout = (event: LayoutChangeEvent): void => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const pillColor = darkPill ? colors.textPrimary : colors.primary;
  const activeTextColor = darkPill ? colors.surface : colors.textOnPrimary;

  return (
    <View
      accessibilityRole="tablist"
      onLayout={onLayout}
      style={[
        styles.track,
        {
          backgroundColor: darkPill ? colors.background : colors.surfaceSubtle,
          borderColor: colors.hairline,
          borderWidth: darkPill ? 0 : 1,
        },
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            {
              width: segmentWidth,
              backgroundColor: pillColor,
            },
            pillAnimatedStyle,
          ]}
        />
      ) : null}

      {options.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                triggerSelectionHaptic();
                onChange(item.key);
              }
            }}
            style={[
              styles.segment,
              compact ? styles.segmentCompact : styles.segmentDefault,
            ]}
          >
            {active && showCheckmark ? (
              <Ionicons name="checkmark" size={14} color={activeTextColor} />
            ) : null}
            <Text
              variant={compact ? 'caption' : 'body'}
              bold={active}
              medium={!active}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{
                flexShrink: 1,
                letterSpacing: -0.15,
                color: active ? activeTextColor : colors.textSecondary,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    position: 'relative',
    padding: TRACK_PADDING,
    borderRadius: radius.pill,
  },
  activePill: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: radius.pill,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
  },
  segmentDefault: {
    minHeight: MIN_TOUCH_TARGET,
  },
  segmentCompact: {
    minHeight: 38,
  },
});
