import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { spacing, useTheme } from '@/theme';

interface Props {
  children: ReactNode;
  /** Card width + gap; enables snapping so the next card stays partially visible. */
  snapInterval?: number;
  gap?: number;
  showIndicator?: boolean;
  itemCount?: number;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Horizontal carousel with optional snapping and a compact active-item indicator. */
export function HorizontalCarousel({
  children,
  snapInterval,
  gap = spacing.sm,
  showIndicator = false,
  itemCount = 0,
  contentStyle,
}: Props) {
  const { colors } = useTheme();
  const [active, setActive] = useState(0);
  const lastIndex = useRef(0);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!snapInterval) return;
      const index = Math.round(event.nativeEvent.contentOffset.x / snapInterval);
      if (index !== lastIndex.current) {
        lastIndex.current = index;
        setActive(index);
      }
    },
    [snapInterval],
  );

  return (
    <View style={{ gap: spacing.xs }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapInterval}
        snapToAlignment="start"
        scrollEventThrottle={32}
        onScroll={showIndicator ? onScroll : undefined}
        contentContainerStyle={[{ gap }, contentStyle]}
      >
        {children}
      </ScrollView>

      {showIndicator && itemCount > 1 ? (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no">
          {Array.from({ length: itemCount }, (_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === active
                  ? { width: 18, backgroundColor: colors.primary }
                  : { backgroundColor: colors.border },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
