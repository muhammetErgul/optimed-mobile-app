import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AccessiblePatientsResponse, RelationScopeName } from '@optimed/shared';
import { Text } from '@/components/ui';
import { usePatientContextStore } from '@/store/patientContextStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

interface Props {
  accessible: AccessiblePatientsResponse | undefined;
  requiredScope?: RelationScopeName;
}

/**
 * Renders a "Kendim / Yakınım" switcher only when the signed-in user has at least one
 * active relative authorization.
 */
export function PatientContextBar({ accessible, requiredScope }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const selectedPatientId = usePatientContextStore((state) => state.selectedPatientId);
  const selectPatient = usePatientContextStore((state) => state.selectPatient);

  const relatives =
    accessible?.relatives.filter((relative) =>
      requiredScope ? relative.scopes.includes(requiredScope) : true,
    ) ?? [];
  if (relatives.length === 0) return null;

  const options: { id: string | null; label: string }[] = [
    { id: null, label: t('results.patientSelf') },
    ...relatives.map((rel) => ({ id: rel.patientId, label: rel.fullName })),
  ];

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('results.selectProfile')}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {options.map((option) => {
          const selected = option.id === selectedPatientId;
          return (
            <Pressable
              key={option.id ?? 'self'}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => selectPatient(option.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text bold style={{ color: selected ? colors.textOnPrimary : colors.textBrand }}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
