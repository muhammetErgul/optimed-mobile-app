import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

export type WizardStageIndex = 1 | 2 | 3;

interface Props {
  activeStage: WizardStageIndex;
}

export function BookingStepper({ activeStage }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const stages: readonly { index: WizardStageIndex; label: string }[] = [
    { index: 1, label: t('appointments.stepperHospital') },
    { index: 2, label: t('appointments.stepperDepartment') },
    { index: 3, label: t('appointments.stepperDoctorSlot') },
  ];

  return (
    <View style={styles.wrapper}>
      <View style={styles.nodesRow}>
        {stages.map((stage, idx) => {
          const completed = stage.index < activeStage;
          const active = stage.index === activeStage;

          const circleBg = completed ? colors.info : active ? colors.primary : colors.surface;
          const circleBorder = completed ? colors.info : active ? colors.primary : colors.border;

          return (
            <View key={stage.index} style={styles.stageSegment}>
              <View style={styles.circleAndLine}>
                <View
                  style={[styles.circle, { backgroundColor: circleBg, borderColor: circleBorder }]}
                >
                  {completed ? (
                    <Ionicons name="checkmark" size={16} color={colors.textOnPrimary} />
                  ) : (
                    <Text
                      variant="caption"
                      bold
                      style={{ color: active ? colors.textOnPrimary : colors.textSecondary }}
                    >
                      {String(stage.index)}
                    </Text>
                  )}
                </View>

                {idx < stages.length - 1 ? (
                  <View
                    style={[
                      styles.connector,
                      { backgroundColor: completed ? colors.info : colors.border },
                    ]}
                  />
                ) : null}
              </View>

              <Text
                variant="caption"
                bold={active || completed}
                style={{
                  color: completed ? colors.info : active ? colors.textBrand : colors.textSecondary,
                }}
              >
                {stage.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: spacing.xs,
  },
  nodesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stageSegment: {
    flex: 1,
    gap: 6,
  },
  circleAndLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circle: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    flex: 1,
    height: 2,
    marginHorizontal: 6,
  },
});
