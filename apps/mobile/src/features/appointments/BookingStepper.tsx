import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { radius, spacing, springs, useTheme } from '@/theme';

export type WizardStageIndex = 1 | 2 | 3;

interface Props {
  activeStage: WizardStageIndex;
}

function StageNode({
  stageIndex,
  active,
  completed,
  label,
  showConnector,
  reduced,
}: {
  stageIndex: WizardStageIndex;
  active: boolean;
  completed: boolean;
  label: string;
  showConnector: boolean;
  reduced: boolean;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(active ? 1.06 : 1);
  const connectorProgress = useSharedValue(completed ? 1 : 0);

  useEffect(() => {
    const targetScale = active ? 1.06 : 1;
    const targetConn = completed ? 1 : 0;
    if (reduced) {
      scale.value = targetScale;
      connectorProgress.value = targetConn;
      return;
    }
    scale.value = withSpring(targetScale, springs.snappy);
    connectorProgress.value = withSpring(targetConn, springs.progress);
  }, [active, completed, connectorProgress, reduced, scale]);

  const nodeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const connectorFillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(Math.max(0, Math.min(1, connectorProgress.value)) * 100)}%`,
  }));

  const circleBg = completed ? colors.info : active ? colors.primary : colors.surfaceElevated;
  const circleBorder = completed ? colors.info : active ? colors.primary : colors.border;

  return (
    <View style={styles.stageSegment}>
      <View style={styles.circleAndLine}>
        <Animated.View
          style={[
            styles.nodeHalo,
            {
              backgroundColor: active ? colors.primaryLight : 'transparent',
            },
            nodeStyle,
          ]}
        >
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
                {String(stageIndex)}
              </Text>
            )}
          </View>
        </Animated.View>

        {showConnector ? (
          <View style={[styles.connectorTrack, { backgroundColor: colors.hairline }]}>
            <Animated.View
              style={[
                styles.connectorFill,
                { backgroundColor: colors.info },
                connectorFillStyle,
              ]}
            />
          </View>
        ) : null}
      </View>

      <Text
        variant="caption"
        bold={active || completed}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={{
          color: completed ? colors.info : active ? colors.textBrand : colors.textSecondary,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function BookingStepper({ activeStage }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const progress = useSharedValue((activeStage - 1) / 2);

  useEffect(() => {
    const target = (activeStage - 1) / 2;
    if (reduced) {
      progress.value = target;
      return;
    }
    progress.value = withSpring(target, springs.progress);
  }, [activeStage, progress, reduced]);

  const fillStyle = useAnimatedStyle(() => {
    const pct = 16 + progress.value * 84;
    return { width: `${Math.round(Math.max(16, Math.min(100, pct)))}%` };
  });

  const stages: readonly { index: WizardStageIndex; label: string }[] = [
    { index: 1, label: t('appointments.stepperHospital') },
    { index: 2, label: t('appointments.stepperDepartment') },
    { index: 3, label: t('appointments.stepperDoctorSlot') },
  ];

  return (
    <View style={styles.wrapper}>
      <View style={styles.nodesRow}>
        {stages.map((stage, idx) => (
          <StageNode
            key={stage.index}
            stageIndex={stage.index}
            active={stage.index === activeStage}
            completed={stage.index < activeStage}
            label={stage.label}
            showConnector={idx < stages.length - 1}
            reduced={reduced}
          />
        ))}
      </View>

      <View style={[styles.progressTrack, { backgroundColor: colors.hairline }]}>
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: colors.primary },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: spacing.xs,
    gap: spacing.sm,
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
  nodeHalo: {
    padding: 3,
    borderRadius: radius.pill,
  },
  circle: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    marginHorizontal: 4,
    overflow: 'hidden',
  },
  connectorFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
