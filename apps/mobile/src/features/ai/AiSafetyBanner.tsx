import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  emergencyFlag?: boolean;
  disclaimer?: string | null;
}

export function AiSafetyBanner({ emergencyFlag = false, disclaimer }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.banner,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.iconTile, { backgroundColor: colors.infoLight }]}>
          <Ionicons name="information-circle-outline" size={20} color={colors.info} />
        </View>
        <Text variant="caption" tone="secondary" style={styles.flexText}>
          {disclaimer ?? t('ai.disclaimer')}
        </Text>
      </View>

      {emergencyFlag ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.emergencyBox,
            { backgroundColor: colors.errorLight, borderColor: colors.error },
          ]}
        >
          <View style={styles.emergencyHeader}>
            <Ionicons name="warning" size={22} color={colors.error} />
            <Text bold tone="error" style={styles.flexText}>
              {t('ai.emergencyTitle')}
            </Text>
          </View>
          <Text variant="caption" tone="error">
            {t('ai.emergencyBody')}
          </Text>
          <Button
            label={t('ai.call112')}
            icon="call"
            onPress={() => void Linking.openURL('tel:112')}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyBox: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  flexText: { flex: 1 },
});
