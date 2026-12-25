import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text as RNText, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { triggerLightHaptic } from '@/lib/haptics';
import { fontFamilies, radius, useTheme } from '@/theme';

export type AppTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICON_SIZE = 18;

export function AppTabBar({ state, descriptors, emitter, navigateToTab, insets }: AppTabBarProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: colors.background,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.capsule,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.hairline,
            shadowColor: colors.primaryDark,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;

          const { options } = descriptor;
          const isFocused = state.index === index;
          const tintColor = isFocused ? colors.textOnPrimary : colors.textSecondary;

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
              triggerLightHaptic();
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
              style={({ pressed }) => [
                styles.tab,
                isFocused ? { backgroundColor: colors.primary } : null,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              {options.tabBarIcon?.({
                focused: isFocused,
                color: tintColor,
                size: ICON_SIZE,
              })}
              <RNText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                allowFontScaling={false}
                style={[
                  styles.label,
                  {
                    color: tintColor,
                    fontFamily: isFocused ? fontFamilies.bold : fontFamilies.medium,
                    ...(Platform.OS === 'android'
                      ? null
                      : { fontWeight: isFocused ? '700' : '500' }),
                  },
                ]}
              >
                {labelText}
              </RNText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill + 2,
    borderWidth: 1,
    padding: 4,
    gap: 2,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0px 6px 20px rgba(0, 21, 138, 0.10)',
      },
      default: {},
    }),
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 7,
    gap: 2,
    borderRadius: radius.pill - 4,
  },
  label: {
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: -0.25,
    textAlign: 'center',
    includeFontPadding: false,
    width: '100%',
  },
});
