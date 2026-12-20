import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const topEdges = showBrandHeader
    ? (['left', 'right'] as const)
    : safeTop
      ? (['top', 'left', 'right'] as const)
      : (['left', 'right'] as const);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {showBrandHeader ? (
        <SafeAreaView edges={['top']} style={{ backgroundColor: colors.headerBackground }}>
          <BrandHeader />
        </SafeAreaView>
      ) : null}
      <SafeAreaView edges={topEdges} style={styles.body}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={padded ? styles.content : styles.unpaddedContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={padded ? styles.content : styles.unpaddedContent}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl + spacing.sm },
  unpaddedContent: { paddingBottom: spacing.xl + spacing.sm },
});
