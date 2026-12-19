import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { HOSPITALS } from '@/constants/hospitals';
import { Text } from '@/components/ui';
import { fetchHospitals } from '@/services/catalogService';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export function HospitalSelector() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const selectedCode = useHospitalStore((state) => state.selectedCode);
  const selectedId = useHospitalStore((state) => state.selectedId);
  const select = useHospitalStore((state) => state.select);

  const hospitalsQuery = useQuery({
    queryKey: ['catalog', 'hospitals'],
    queryFn: fetchHospitals,
  });

  const remoteItems = hospitalsQuery.data?.items;

  useEffect(() => {
    if (!remoteItems?.length) return;
    const matched = remoteItems.find((h) => h.code === selectedCode) ?? remoteItems[0];
    if (matched && matched.id !== selectedId) {
      select(matched.code, matched.id);
    }
  }, [remoteItems, select, selectedCode, selectedId]);

  const options = remoteItems?.length
    ? remoteItems.map((h) => ({ code: h.code, id: h.id, label: h.district ?? h.name }))
    : HOSPITALS.map((h) => ({ code: h.code, id: null, label: h.name }));

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('home.selectHospital')}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {options.map((hospital) => {
          const selected = hospital.code === selectedCode;
          return (
            <Pressable
              key={hospital.code}
              accessibilityRole="radio"
              accessibilityLabel={hospital.label}
              accessibilityState={{ selected }}
              onPress={() => select(hospital.code, hospital.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text bold style={{ color: selected ? colors.textOnPrimary : colors.textBrand }}>
                {hospital.label}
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
