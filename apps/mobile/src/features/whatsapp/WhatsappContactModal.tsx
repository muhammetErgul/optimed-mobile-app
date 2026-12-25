import { Ionicons } from '@expo/vector-icons';
import type { WhatsappUnitName } from '@optimed/shared';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Badge, Text } from '@/components/ui';
import { HOSPITALS } from '@/constants/hospitals';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { useWhatsappUnits } from './useWhatsappUnits';

const UNIT_ICONS: Record<WhatsappUnitName, keyof typeof Ionicons.glyphMap> = {
  appointment: 'calendar-outline',
  results: 'flask-outline',
  checkup: 'shield-checkmark-outline',
  corporate: 'business-outline',
  international: 'globe-outline',
  patient_rights: 'chatbubbles-outline',
};

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function WhatsappContactModal({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const selectedHospitalCode = useHospitalStore((state) => state.selectedCode);
  const { units, openUnit } = useWhatsappUnits(selectedHospitalCode);

  const branchName =
    HOSPITALS.find((h) => h.code === selectedHospitalCode)?.name ?? t('common.appName');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={styles.headerRow}>
            <View style={[styles.waBadge, { backgroundColor: colors.successLight }]}>
              <Ionicons name="logo-whatsapp" size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
                {t('whatsapp.modalTitle')}
              </Text>
              <Text variant="caption" tone="secondary">
                {t('whatsapp.modalSubtitle')}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.branchRow}>
            <Badge
              label={t('whatsapp.selectedBranchBadge', { branch: branchName })}
              tone="success"
              icon="location-outline"
            />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.unitList}>
            {units.map((item) => {
              const title = t(`whatsapp.unit_${item.unit}_title`);
              const desc = t(`whatsapp.unit_${item.unit}_desc`);
              return (
                <Pressable
                  key={item.unit}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  onPress={() => {
                    onClose();
                    void openUnit(item);
                  }}
                  style={({ pressed }) => [
                    styles.unitRow,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={[styles.unitIcon, { backgroundColor: colors.successLight }]}>
                    <Ionicons name={UNIT_ICONS[item.unit]} size={20} color={colors.success} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text bold tone="brand">
                      {title}
                    </Text>
                    <Text variant="caption" tone="secondary">
                      {desc}
                    </Text>
                  </View>
                  <Ionicons name="open-outline" size={18} color={colors.success} />
                </Pressable>
              );
            })}
          </ScrollView>

          <Text variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
            {t('whatsapp.kvkkFootnote')}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sheet: {
    maxHeight: '84%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  waBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unitList: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  unitRow: {
    minHeight: MIN_TOUCH_TARGET + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  unitIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
