import { Image, Linking, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { localizeHospitalTitle, resolveLocale } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import { buildHospitalMapsUrl } from '@/constants/hospitals';
import { findHospitalBranch } from '@/features/hospitals/findHospitalBranch';
import { useDepartments, useHospitals } from '@/features/appointments/useAppointments';
import { useHospitalStore } from '@/store/hospitalStore';
import { spacing } from '@/theme';

export default function HospitalBranchScreen() {
  const { t, i18n } = useTranslation();
  const activeLocale = resolveLocale(i18n.language);
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = typeof params.code === 'string' ? params.code : undefined;
  const branch = findHospitalBranch(code);
  const branchTitle = branch
    ? localizeHospitalTitle(branch.code, branch.title, activeLocale)
    : t('hospitals.title');
  const hospitalsQuery = useHospitals();
  const hospital = hospitalsQuery.data?.items.find((item) => item.code === branch?.code) ?? null;
  const departmentsQuery = useDepartments(hospital?.id ?? null);
  const selectHospital = useHospitalStore((state) => state.select);

  const bookAtBranch = (): void => {
    if (!branch || !hospital) return;
    selectHospital(branch.code, hospital.id);
    router.push('/appointments/new');
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={branchTitle}
        onBack={() => router.back()}
      />

      {!branch ? (
        <QueryState
          isLoading={false}
          isError={false}
          isEmpty
          onRetry={() => undefined}
          emptyTitle={t('hospitals.branchNotFound')}
        >
          {null}
        </QueryState>
      ) : (
        <QueryState
          isLoading={hospitalsQuery.isLoading}
          isError={hospitalsQuery.isError}
          error={hospitalsQuery.error}
          isEmpty={hospitalsQuery.isSuccess && !hospital}
          onRetry={() => void hospitalsQuery.refetch()}
          emptyTitle={t('hospitals.branchNotFound')}
        >
          {hospital ? (
            <>
              <Image
                source={HOSPITAL_IMAGES[branch.code]}
                resizeMode="cover"
                accessibilityRole="image"
                accessibilityLabel={branchTitle}
                style={styles.branchImage}
              />

              <Card>
                <Text variant="subtitle" bold tone="brand">
                  {branchTitle}
                </Text>
                <Text variant="caption" tone="secondary">
                  {branch.address}
                </Text>
                <Text variant="caption" tone="secondary">
                  {`${branch.phoneDisplay} · ${branch.email}`}
                </Text>
                <View style={styles.badgesRow}>
                  {branch.hasEmergency247 ? (
                    <Badge label={t('hospitals.emergency247')} tone="success" icon="time-outline" />
                  ) : null}
                  {branch.accreditation ? (
                    <Badge label={branch.accreditation} tone="accent" icon="ribbon-outline" />
                  ) : null}
                  <Badge
                    label={`${branch.areaLabel} · ${branch.bedsCount}`}
                    tone="info"
                    icon="bed-outline"
                  />
                  <Text variant="caption" tone="secondary">
                    {t('hospitals.clinicHours', { hours: branch.clinicHours })}
                  </Text>
                </View>
                <View style={styles.actionsRow}>
                  <Button
                    label={`${t('hospitals.callButton')} ${branch.phoneDisplay}`}
                    variant="outline"
                    icon="call-outline"
                    onPress={() => void Linking.openURL(branch.phoneTel)}
                  />
                  <Button
                    label={t('hospitals.mapButton')}
                    variant="outline"
                    icon="map-outline"
                    onPress={() => void Linking.openURL(buildHospitalMapsUrl(branch.code))}
                  />
                  <Button
                    label={branch.email}
                    variant="outline"
                    icon="mail-outline"
                    onPress={() => void Linking.openURL(`mailto:${branch.email}`)}
                  />
                  <Button
                    label="optimed.com.tr"
                    variant="outline"
                    icon="globe-outline"
                    onPress={() => void Linking.openURL(branch.websiteUrl)}
                  />
                </View>
              </Card>

              <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
                {t('hospitals.departmentsHeading')}
              </Text>
              <QueryState
                isLoading={departmentsQuery.isLoading}
                isError={departmentsQuery.isError}
                error={departmentsQuery.error}
                isEmpty={(departmentsQuery.data?.items.length ?? 0) === 0}
                onRetry={() => void departmentsQuery.refetch()}
                emptyTitle={t('hospitals.departmentsEmpty')}
              >
                <Card>
                  <View style={styles.departmentList}>
                    {departmentsQuery.data?.items.map((department) => (
                      <Text key={department.id}>{department.name}</Text>
                    ))}
                  </View>
                </Card>
              </QueryState>

              <Button
                label={t('doctors.branchDoctorsButton')}
                variant="outline"
                icon="people-outline"
                onPress={() =>
                  router.push({
                    pathname: '/doctors',
                    params: { hospitalCode: branch.code },
                  })
                }
              />
              <Button
                label={t('hospitals.bookAtBranchButton')}
                icon="calendar-outline"
                onPress={bookAtBranch}
              />
            </>
          ) : null}
        </QueryState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  branchImage: {
    width: '100%',
    height: 210,
    borderRadius: 16,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  departmentList: {
    gap: spacing.sm,
  },
});
