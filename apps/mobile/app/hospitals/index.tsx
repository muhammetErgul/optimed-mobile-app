import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { localizeHospitalTitle, resolveLocale } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { OptimedIntroVideoCard } from '@/components/OptimedIntroVideoCard';
import { Badge, Button, Card, Input, Screen, Text } from '@/components/ui';
import {
  buildHospitalMapsUrl,
  HOSPITAL_BRANCH_DIRECTORY,
  type HospitalBranchInfo,
} from '@/constants/hospitals';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import { useHospitals } from '@/features/appointments/useAppointments';
import { WhatsappContactBanner } from '@/features/whatsapp/WhatsappContactBanner';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function HospitalsDirectoryScreen() {
  const { t, i18n } = useTranslation();
  const activeLocale = resolveLocale(i18n.language);
  const { colors } = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const selectGlobalHospital = useHospitalStore((state) => state.select);
  const hospitalsQuery = useHospitals();

  const branches = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return HOSPITAL_BRANCH_DIRECTORY;
    return HOSPITAL_BRANCH_DIRECTORY.filter(
      (b) =>
        b.title.toLocaleLowerCase('tr-TR').includes(q) ||
        b.district.toLocaleLowerCase('tr-TR').includes(q) ||
        b.address.toLocaleLowerCase('tr-TR').includes(q),
    );
  }, [search]);

  const bookAtBranch = (branch: HospitalBranchInfo): void => {
    const remote = hospitalsQuery.data?.items.find((item) => item.code === branch.code);
    selectGlobalHospital(branch.code, remote?.id ?? null);
    router.push('/appointments/new');
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('hospitals.title')}
        subtitle={t('hospitals.subtitle')}
        onBack={() => router.back()}
      />

      <Input
        leadingIcon="search"
        placeholder={t('hospitals.searchPlaceholder')}
        value={search}
        onChangeText={setSearch}
      />

      <WhatsappContactBanner />

      <OptimedIntroVideoCard compact />

      {branches.map((branch) => {
        const branchTitle = localizeHospitalTitle(branch.code, branch.title, activeLocale);
        return (
          <Card key={branch.code} style={styles.branchCard}>
            <View style={[styles.heroBanner, { backgroundColor: colors.primary }]}>
              <Image
                source={HOSPITAL_IMAGES[branch.code]}
                resizeMode="cover"
                accessibilityRole="image"
                accessibilityLabel={branchTitle}
                style={styles.heroImage}
              />
              <View style={[styles.districtPill, { backgroundColor: colors.surface }]}>
                <Ionicons name="location-sharp" size={13} color={colors.info} />
                <Text variant="caption" bold tone="brand">
                  {branch.district}
                </Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <Text variant="subtitle" bold tone="brand">
                {branchTitle}
              </Text>

            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
                {branch.address}
              </Text>
            </View>

            <View style={styles.addressRow}>
              <Ionicons name="call-outline" size={15} color={colors.info} />
              <Text variant="caption" bold style={{ color: colors.info }}>
                {branch.phoneDisplay}
              </Text>
              <Text variant="caption" tone="secondary">
                {`· ${branch.email}`}
              </Text>
            </View>

            <View style={styles.badgesRow}>
              {branch.hasEmergency247 ? (
                <Badge label={t('hospitals.emergency247')} tone="success" icon="time-outline" />
              ) : null}
              {branch.accreditation ? (
                <Badge label={branch.accreditation} tone="accent" icon="ribbon-outline" />
              ) : null}
              <Badge label={`${branch.areaLabel} · ${branch.bedsCount}`} tone="info" icon="bed-outline" />
              <Text variant="caption" tone="secondary">
                {t('hospitals.clinicHours', { hours: branch.clinicHours })}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('hospitals.callButton')} ${branch.phoneDisplay}`}
                onPress={() => void Linking.openURL(branch.phoneTel)}
                style={({ pressed }) => [
                  styles.callButton,
                  { backgroundColor: colors.infoLight, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Ionicons name="call" size={16} color={colors.info} />
                <Text variant="caption" bold style={{ color: colors.info }}>
                  {t('hospitals.callButton')}
                </Text>
              </Pressable>

              <View style={{ flex: 1 }}>
                <Button
                  label={t('hospitals.mapButton')}
                  variant="outline"
                  icon="map-outline"
                  onPress={() => void Linking.openURL(buildHospitalMapsUrl(branch.code))}
                />
              </View>
            </View>

            <Button
              label={t('hospitals.detailsButton')}
              variant="outline"
              icon="information-circle-outline"
              onPress={() => router.push(`/hospitals/${branch.code}`)}
            />
            <Button
              label={t('hospitals.bookAtBranchButton')}
              icon="calendar-outline"
              onPress={() => bookAtBranch(branch)}
            />
          </View>
        </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  branchCard: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  heroBanner: {
    position: 'relative',
    width: '100%',
    height: 112,
    overflow: 'hidden',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  districtPill: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  cardBody: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  callButton: {
    minHeight: 48,
    minWidth: MIN_TOUCH_TARGET + 28,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
