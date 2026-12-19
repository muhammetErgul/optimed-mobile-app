import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { WhatsappContactModal } from './WhatsappContactModal';

export function WhatsappContactBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('whatsapp.ctaButton')}
        onPress={() => setOpen(true)}
      >
        <Card
          style={[styles.card, { borderColor: colors.success, backgroundColor: colors.surface }]}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.successLight }]}>
            <Ionicons name="logo-whatsapp" size={24} color={colors.success} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text bold tone="brand">
              {t('whatsapp.ctaButton')}
            </Text>
            <Text variant="caption" tone="secondary">
              {t('whatsapp.ctaSubtitle')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.success} />
        </Card>
      </Pressable>

      <WhatsappContactModal visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: MIN_TOUCH_TARGET + 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
