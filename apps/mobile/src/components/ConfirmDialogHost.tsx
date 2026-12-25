import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { useConfirmDialogStore } from '@/lib/confirmAction';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export function ConfirmDialogHost() {
  const { colors } = useTheme();
  const active = useConfirmDialogStore((state) => state.active);
  const close = useConfirmDialogStore((state) => state.close);
  const confirm = useConfirmDialogStore((state) => state.confirm);

  if (!active) return null;

  const isDestructive = Boolean(active.destructive);
  const badgeBg = isDestructive ? colors.errorLight : colors.primaryLight;
  const badgeColor = isDestructive ? colors.error : colors.primary;
  const confirmBg = isDestructive ? colors.error : colors.primary;
  const confirmFg = isDestructive ? '#FFFFFF' : colors.textOnPrimary;

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      visible={active !== null}
      onRequestClose={close}
    >
      <Pressable
        style={styles.backdrop}
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel={active.cancelLabel}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          accessibilityRole="alert"
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
            <Ionicons
              name={isDestructive ? 'alert-circle-outline' : 'help-circle-outline'}
              size={28}
              color={badgeColor}
            />
          </View>

          <View style={styles.textBlock}>
            <Text variant="subtitle" bold tone="brand" style={styles.centerText}>
              {active.title}
            </Text>
            <Text variant="body" tone="secondary" style={styles.centerText}>
              {active.message}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={active.cancelLabel}
              onPress={close}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text bold tone="brand" numberOfLines={1}>
                {active.cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={active.confirmLabel}
              onPress={confirm}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: confirmBg,
                  borderColor: confirmBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text bold numberOfLines={1} style={{ color: confirmFg }}>
                {active.confirmLabel}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 14, 62, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: spacing.xs,
    width: '100%',
  },
  centerText: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    paddingTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
