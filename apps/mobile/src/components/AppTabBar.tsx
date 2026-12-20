import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { radius, useTheme } from '@/theme';

export type AppTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICON_SIZE = 20;

export function AppTabBar({ state, descriptors, emitter, navigateToTab, insets }: AppTabBarProps) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const descriptor = descriptors[route.key];
        if (!descriptor) return null;

        const { options } = descriptor;
        const isFocused = state.index === index;
        const activeColor = options.tabBarActiveTintColor ?? colors.primary;
        const inactiveColor = options.tabBarInactiveTintColor ?? colors.textSecondary;
        const tintColor = isFocused ? activeColor : inactiveColor;

        const labelText =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : typeof options.title === 'string'
              ? options.title
              : route.name;

        const accessibilityLabel = options.tabBarAccessibilityLabel ?? labelText;

        const handlePress = (): void => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const handleLongPress = (): void => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            testID={options.tabBarButtonTestID}
            accessibilityRole="tab"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected: isFocused }}
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.78 : 1 }]}
          >
            <View
              style={[
                styles.iconPill,
                isFocused ? { backgroundColor: colors.primaryLight } : null,
              ]}
            >
              {options.tabBarIcon?.({
                focused: isFocused,
                color: tintColor,
                size: ICON_SIZE,
              })}
            </View>
            <RNText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              allowFontScaling={false}
              style={[
                styles.label,
                {
                  color: tintColor,
                  fontWeight: isFocused ? '700' : '500',
                },
              ]}
            >
              {labelText}
            </RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 4,
    gap: 3,
    borderRadius: radius.md,
  },
  iconPill: {
    width: 48,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: -0.2,
    textAlign: 'center',
    includeFontPadding: false,
    width: '100%',
  },
});
