import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { RelationScopeName } from '@optimed/shared';
import { Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const SCOPES: readonly RelationScopeName[] = ['appointments', 'results', 'prescriptions'];

interface Props {
  selected: RelationScopeName[];
  onChange: (scopes: RelationScopeName[]) => void;
}

export function ScopePicker({ selected, onChange }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const toggle = (scope: RelationScopeName): void => {
    onChange(
      selected.includes(scope) ? selected.filter((item) => item !== scope) : [...selected, scope],
    );
  };

  return (
    <View style={styles.container} accessibilityLabel={t('relatives.scopesLabel')}>
      <Text variant="caption" bold tone="brand">
        {t('relatives.scopesLabel')}
      </Text>
      {SCOPES.map((scope) => {
        const checked = selected.includes(scope);
        return (
          <Pressable
            key={scope}
            accessibilityRole="checkbox"
            accessibilityLabel={t(`relatives.scope_${scope}`)}
            accessibilityState={{ checked }}
            onPress={() => toggle(scope)}
            style={[
              styles.option,
              {
                backgroundColor: checked ? colors.infoLight : colors.surface,
                borderColor: checked ? colors.info : colors.border,
              },
            ]}
          >
            <Text variant="caption" tone="brand">
              {checked ? '✓ ' : ''}
              {t(`relatives.scope_${scope}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  option: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
