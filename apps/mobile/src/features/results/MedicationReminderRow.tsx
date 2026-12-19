import { Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MedicationItem } from '@optimed/shared';
import { Badge, Card, Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';
import { useMedicationReminder } from './useClinicalData';

interface Props {
  prescriptionId: string;
  medication: MedicationItem;
}

export function MedicationReminderRow({ prescriptionId, medication }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reminderKey = `${prescriptionId}:${medication.code}`;
  const reminder = useMedicationReminder(reminderKey, medication.suggestedTimes);

  const timesJoined = medication.suggestedTimes.join(' • ');
  const toggleLabel = t('results.reminderToggle', { times: timesJoined });

  return (
    <Card>
      <Text bold tone="brand">
        {medication.name}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        <Badge label={`${medication.dosage} • ${medication.frequency}`} tone="info" />
        <Badge label={t('results.durationDays', { days: medication.durationDays })} />
      </View>
      {medication.instructions ? <Text tone="secondary">{medication.instructions}</Text> : null}

      {medication.suggestedTimes.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            minHeight: MIN_TOUCH_TARGET,
            paddingTop: spacing.xs,
          }}
        >
          <Switch
            accessibilityLabel={toggleLabel}
            value={reminder.enabled}
            disabled={reminder.isPending}
            onValueChange={(next) => reminder.toggle(next)}
            thumbColor={colors.surface}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
          <Text style={{ flex: 1 }}>{toggleLabel}</Text>
        </View>
      ) : null}

      {reminder.lastResult === 'permission_denied' ? (
        <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
          {t('results.reminderPermissionDenied')}
        </Text>
      ) : null}

      {reminder.lastResult === 'enabled_web' ? (
        <Text variant="caption" tone="success" accessibilityLiveRegion="polite">
          {t('results.reminderEnabledWeb')}
        </Text>
      ) : null}
    </Card>
  );
}
