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

const CARD_WIDTH = 204;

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
      phoneDisplay: branch.phoneDisplay,
    };
  });

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('home.selectHospital')}>
      <HorizontalCarousel
        snapInterval={CARD_WIDTH + spacing.sm}
        showIndicator
        itemCount={options.length}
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
              onPress={() => select(hospital.code, hospital.id)}
              containerStyle={styles.cardContainer}
              style={[
                styles.card,
                {
                  backgroundColor: selected ? colors.surfaceSelected : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 2 : 1,
                },
              ]}
            >
              {imageSource ? (
                <View style={styles.imageWrap}>
                  <SmartImage
                    source={imageSource}
                    accessibilityLabel={hospital.title}
                    fallbackIcon="business-outline"
                    style={styles.image}
                  />
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                      },
                    ]}
                  >
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={14} color={colors.textOnPrimary} />
                    ) : (
                      <Text
                        variant="caption"
                        bold
                        style={{ color: colors.success, fontSize: 10, lineHeight: 12 }}
                      >
                        7/24
                      </Text>
                    )}
                  </View>
                </View>
              ) : null}

              <View style={styles.body}>
                <Text variant="caption" bold tone="brand" numberOfLines={1}>
                  {hospital.title}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {`${hospital.district} / ${hospital.city}`}
                </Text>
                <View style={styles.phoneRow}>
                  <Ionicons name="call-outline" size={12} color={colors.info} />
                  <Text
                    variant="caption"
                    bold
                    numberOfLines={1}
                    style={{ color: colors.info, fontSize: 11, lineHeight: 14 }}
                  >
                    {hospital.phoneDisplay}
                  </Text>
                </View>
              </View>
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
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  imageWrap: {
    height: 92,
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  statusBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    minWidth: 26,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: spacing.sm + 2,
    gap: 3,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
});
