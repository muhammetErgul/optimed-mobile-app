import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { DoctorItem } from '@optimed/shared';
import { Text } from '@/components/ui';
import { formatDoctorDisplayName } from '@/features/appointments/dateSlots';
import { useAllDoctors, useDepartments } from '@/features/appointments/useAppointments';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const CARD_WIDTH = 148;

function PreviewDoctorTile({
  doctor,
  departmentName,
  onPress,
}: {
  doctor: DoctorItem;
  departmentName: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const display = formatDoctorDisplayName(doctor.title, doctor.fullName);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={display}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={[styles.photoWrap, { backgroundColor: colors.background }]}>
        {doctor.photoUrl && !failed ? (
          <Image
            source={{ uri: doctor.photoUrl }}
            resizeMode="contain"
            onError={() => setFailed(true)}
            style={styles.photo}
          />
        ) : (
          <Ionicons name="person" size={38} color={colors.textSecondary} />
        )}
      </View>
      <View style={styles.body}>
        <Text variant="caption" bold tone="brand" numberOfLines={2}>
          {display}
        </Text>
        {departmentName ? (
          <Text
            variant="caption"
            tone="secondary"
            numberOfLines={1}
            style={{ fontSize: 10.5, lineHeight: 14 }}
          >
            {departmentName}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function DoctorsPreviewStrip() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const selectedHospitalId = useHospitalStore((state) => state.selectedId);
  const doctorsQuery = useAllDoctors(selectedHospitalId);
  const departmentsQuery = useDepartments(selectedHospitalId);

  const deptById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of departmentsQuery.data?.items ?? []) {
      map.set(d.id, d.name);
    }
    return map;
  }, [departmentsQuery.data?.items]);

  const items = (doctorsQuery.data?.items ?? []).slice(0, 8);
  if (items.length === 0) return null;

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.sectionHeader}>
        <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
          {t('doctors.homeHeading')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('doctors.viewAll')}
          onPress={() => router.push('/doctors')}
          style={styles.linkHit}
        >
          <Text variant="caption" bold style={{ color: colors.info }}>
            {t('doctors.viewAll')}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {items.map((doc) => (
          <PreviewDoctorTile
            key={doc.id}
            doctor={doc}
            departmentName={deptById.get(doc.departmentId) ?? ''}
            onPress={() =>
              router.push({
                pathname: '/appointments/new',
                params: {
                  hospitalId: doc.hospitalId,
                  departmentId: doc.departmentId,
                  doctorId: doc.id,
                },
              })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkHit: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  row: {
    gap: spacing.sm,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoWrap: {
    height: 140,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  body: {
    padding: spacing.sm,
    gap: 2,
  },
});
