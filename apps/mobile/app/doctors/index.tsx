import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { DoctorItem } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Card, Input, Screen, Text } from '@/components/ui';
import { HOSPITALS, type HospitalBranchCode } from '@/constants/hospitals';
import { formatDoctorDisplayName } from '@/features/appointments/dateSlots';
import { useAllDoctors, useHospitals } from '@/features/appointments/useAppointments';
import { fetchDepartments } from '@/services/catalogService';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

type BranchFilter = 'all' | HospitalBranchCode;

function DoctorPortrait({ doctor }: { doctor: DoctorItem }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);

  if (!doctor.photoUrl || failed) {
    return (
      <View style={[styles.portraitBox, { backgroundColor: colors.background }]}>
        <Ionicons name="person" size={40} color={colors.textSecondary} />
      </View>
    );
  }

  return (
    <View style={[styles.portraitBox, { backgroundColor: colors.background }]}>
      <Image
        source={{ uri: doctor.photoUrl }}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel={formatDoctorDisplayName(doctor.title, doctor.fullName)}
        onError={() => setFailed(true)}
        style={styles.portraitImage}
      />
    </View>
  );
}

export default function DoctorsDirectoryScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ hospitalCode?: string }>();
  const initialBranch: BranchFilter =
    params.hospitalCode === 'cerkezkoy' ||
    params.hospitalCode === 'corlu' ||
    params.hospitalCode === 'kapakli'
      ? params.hospitalCode
      : 'all';

  const [branchFilter, setBranchFilter] = useState<BranchFilter>(initialBranch);
  const [search, setSearch] = useState('');
  const selectGlobalHospital = useHospitalStore((state) => state.select);

  const hospitalsQuery = useHospitals();
  const hospitals = hospitalsQuery.data?.items ?? [];

  const activeHospitalId =
    branchFilter === 'all'
      ? null
      : (hospitals.find((h) => h.code === branchFilter)?.id ?? null);

  const doctorsQuery = useAllDoctors(activeHospitalId);

  const departmentQueries = useQueries({
    queries: hospitals.map((hospital) => ({
      queryKey: ['catalog', 'departments', hospital.id] as const,
      queryFn: () => fetchDepartments(hospital.id),
      staleTime: 10 * 60 * 1000,
    })),
  });

  const departmentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const q of departmentQueries) {
      for (const dept of q.data?.items ?? []) {
        map.set(dept.id, dept.name);
      }
    }
    return map;
  }, [departmentQueries]);

  const hospitalById = useMemo(() => {
    const map = new Map<string, { code: string; name: string; district: string | null }>();
    for (const h of hospitals) {
      map.set(h.id, { code: h.code, name: h.name, district: h.district });
    }
    return map;
  }, [hospitals]);

  const filteredDoctors = useMemo(() => {
    const items = doctorsQuery.data?.items ?? [];
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return items;
    return items.filter((doc) => {
      const display = formatDoctorDisplayName(doc.title, doc.fullName).toLocaleLowerCase('tr-TR');
      const deptName = (departmentNameById.get(doc.departmentId) ?? '').toLocaleLowerCase('tr-TR');
      return display.includes(q) || deptName.includes(q);
    });
  }, [doctorsQuery.data?.items, departmentNameById, search]);

  const filterChips: readonly { key: BranchFilter; label: string }[] = [
    { key: 'all', label: t('doctors.allBranches') },
    ...HOSPITALS.map((h) => ({ key: h.code, label: h.name })),
  ];

  const bookWithDoctor = (doc: DoctorItem): void => {
    const hosp = hospitalById.get(doc.hospitalId);
    if (hosp) {
      selectGlobalHospital(hosp.code, doc.hospitalId);
    }
    router.push({
      pathname: '/appointments/new',
      params: {
        hospitalId: doc.hospitalId,
        departmentId: doc.departmentId,
        doctorId: doc.id,
      },
    });
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('doctors.title')}
        subtitle={t('doctors.subtitle')}
        onBack={() => router.back()}
      />

      <Input
        leadingIcon="search"
        placeholder={t('doctors.searchPlaceholder')}
        value={search}
        onChangeText={setSearch}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {filterChips.map((chip) => {
          const active = branchFilter === chip.key;
          return (
            <Pressable
              key={chip.key}
              accessibilityRole="tab"
              accessibilityLabel={chip.label}
              accessibilityState={{ selected: active }}
              onPress={() => setBranchFilter(chip.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                variant="caption"
                bold
                style={{ color: active ? colors.textOnPrimary : colors.textBrand }}
              >
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {doctorsQuery.isSuccess ? (
        <View style={styles.countRow}>
          <Badge
            label={t('doctors.countBadge', { count: filteredDoctors.length })}
            tone="info"
            icon="people-outline"
          />
        </View>
      ) : null}

      <QueryState
        isLoading={hospitalsQuery.isLoading || doctorsQuery.isLoading}
        isError={hospitalsQuery.isError || doctorsQuery.isError}
        error={doctorsQuery.error ?? hospitalsQuery.error}
        isEmpty={filteredDoctors.length === 0}
        onRetry={() => {
          void hospitalsQuery.refetch();
          void doctorsQuery.refetch();
        }}
        emptyTitle={t('doctors.emptyTitle')}
        emptyDescription={t('doctors.emptyText')}
      >
        {filteredDoctors.map((doc) => {
          const display = formatDoctorDisplayName(doc.title, doc.fullName);
          const deptName = departmentNameById.get(doc.departmentId) ?? '';
          const hosp = hospitalById.get(doc.hospitalId);
          return (
            <Card key={doc.id} style={styles.doctorCard}>
              <View style={styles.cardTop}>
                <DoctorPortrait doctor={doc} />
                <View style={styles.infoCol}>
                  {hosp ? (
                    <Badge
                      label={hosp.district ?? hosp.name}
                      tone="neutral"
                      icon="location-outline"
                    />
                  ) : null}
                  <Text variant="subtitle" bold tone="brand" numberOfLines={2}>
                    {display}
                  </Text>
                  {deptName ? (
                    <Text variant="caption" bold style={{ color: colors.info }} numberOfLines={2}>
                      {deptName}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('doctors.bookNow')} - ${display}`}
                  onPress={() => bookWithDoctor(doc)}
                  style={({ pressed }) => [
                    styles.bookBtn,
                    { backgroundColor: colors.accent, opacity: pressed ? 0.86 : 1 },
                  ]}
                >
                  <Ionicons name="calendar-outline" size={16} color={colors.textOnAccent} />
                  <Text variant="caption" bold style={{ color: colors.textOnAccent }}>
                    {t('doctors.bookNow')}
                  </Text>
                </Pressable>

                {doc.profileUrl ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`${t('doctors.viewProfile')} - ${display}`}
                    onPress={() => void Linking.openURL(doc.profileUrl!)}
                    style={({ pressed }) => [
                      styles.profileBtn,
                      {
                        borderColor: colors.primary,
                        backgroundColor: colors.surface,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Ionicons name="open-outline" size={15} color={colors.primary} />
                    <Text variant="caption" bold tone="brand">
                      {t('doctors.viewProfile')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>
          );
        })}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    gap: spacing.sm,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorCard: {
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  portraitBox: {
    width: 82,
    height: 102,
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  portraitImage: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
  },
  bookBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
  profileBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
});
