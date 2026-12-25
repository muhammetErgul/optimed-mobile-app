import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandHeader } from '@/components/BrandHeader';
import { spacing, useTheme } from '@/theme';

interface Props {
  children: ReactNode;
  scroll?: boolean;
  showBrandHeader?: boolean;
  padded?: boolean;
  safeTop?: boolean;
}

export function Screen({
  children,
  scroll = true,
  showBrandHeader = true,
  padded = true,
  safeTop = true,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topEdges = showBrandHeader
    ? (['left', 'right'] as const)
    : safeTop
      ? (['top', 'left', 'right'] as const)
      : (['left', 'right'] as const);

  const bottomPad = spacing.xl + spacing.sm + insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {showBrandHeader ? (
        <SafeAreaView edges={['top']} style={{ backgroundColor: colors.headerBackground }}>
          <BrandHeader />
        </SafeAreaView>
      ) : null}
      <SafeAreaView edges={topEdges} style={[styles.body, { backgroundColor: colors.background }]}>
        {scroll ? (
          <ScrollView
            style={[styles.scroll, { backgroundColor: colors.background }]}
            contentContainerStyle={[
              padded ? styles.content : styles.unpaddedContent,
              styles.scrollContent,
              {
                backgroundColor: colors.background,
                paddingBottom: bottomPad,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              padded ? styles.content : styles.unpaddedContent,
              styles.nonScrollBody,
              {
                backgroundColor: colors.background,
                paddingBottom: bottomPad,
              },
            ]}
          >
            {children}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  nonScrollBody: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  unpaddedContent: {},
});
