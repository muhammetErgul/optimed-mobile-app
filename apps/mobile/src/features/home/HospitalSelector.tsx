import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { localizeHospitalTitle, resolveLocale } from '@optimed/shared';
import { HOSPITAL_BRANCH_DIRECTORY, type HospitalBranchCode } from '@/constants/hospitals';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { SmartImage } from '@/components/SmartImage';
import { PressableScale, Text } from '@/components/ui';
import { fetchHospitals } from '@/services/catalogService';
import { useHospitalStore } from '@/store/hospitalStore';
import { radius, spacing, useTheme } from '@/theme';

const CARD_WIDTH = 196;

function isHospitalBranchCode(code: string): code is HospitalBranchCode {
  return code === 'cerkezkoy' || code === 'corlu' || code === 'kapakli';
}

export function HospitalSelector() {
  const { t, i18n } = useTranslation();
  const activeLocale = resolveLocale(i18n.language);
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

  const options = HOSPITAL_BRANCH_DIRECTORY.map((branch) => {
    const matched = remoteItems?.find((h) => h.code === branch.code);
    return {
      code: branch.code,
      id: matched?.id ?? null,
      title: localizeHospitalTitle(branch.code, branch.title, activeLocale),
      district: branch.district,
      city: branch.city,
    };
  });

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('home.selectHospital')}>
      <HorizontalCarousel
        snapInterval={CARD_WIDTH + spacing.sm}
        showIndicator={false}
        contentStyle={styles.row}
      >
        {options.map((hospital) => {
          const selected = hospital.code === selectedCode;
          const imageSource = isHospitalBranchCode(hospital.code)
            ? HOSPITAL_IMAGES[hospital.code]
            : null;
          return (
            <PressableScale
              key={hospital.code}
              accessibilityRole="radio"
              accessibilityLabel={hospital.title}
              accessibilityState={{ selected }}
              haptic="selection"
              onPress={() => select(hospital.code, hospital.id)}
              containerStyle={styles.cardContainer}
              style={[
                styles.card,
                {
                  backgroundColor: selected ? colors.surfaceSelected : colors.surfaceSubtle,
                  borderColor: selected ? colors.primary : 'transparent',
                  borderWidth: selected ? 1.5 : 0,
                },
              ]}
            >
              {imageSource ? (
                <View style={styles.thumbWrap}>
                  <SmartImage
                    source={imageSource}
                    accessibilityLabel={hospital.title}
                    fallbackIcon="business-outline"
                    style={styles.thumb}
                  />
                </View>
              ) : null}

              <View style={styles.body}>
                <Text variant="caption" semibold tone="brand" numberOfLines={1}>
                  {hospital.district}
                </Text>
                <Text
                  variant="caption"
                  tone="secondary"
                  numberOfLines={1}
                  style={styles.metaText}
                >
                  {`7/24 · ${hospital.city}`}
                </Text>
              </View>

              {selected ? (
                <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              ) : null}
            </PressableScale>
          );
        })}
      </HorizontalCarousel>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 2 },
  cardContainer: { width: CARD_WIDTH },
  card: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xs + 4,
    paddingRight: spacing.sm + 2,
    borderRadius: radius.xl,
  },
  thumbWrap: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  metaText: {
    fontSize: 11,
    lineHeight: 14,
  },
});
