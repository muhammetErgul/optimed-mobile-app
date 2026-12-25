import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { DoctorItem } from '@optimed/shared';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { SmartImage } from '@/components/SmartImage';
import { PressableScale, Text } from '@/components/ui';
import { formatDoctorDisplayName } from '@/features/appointments/dateSlots';
import { useAllDoctors, useDepartments } from '@/features/appointments/useAppointments';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';

const ITEM_WIDTH = 104;
const AVATAR_SIZE = 76;

function PreviewDoctorAvatar({
  doctor,
  departmentName,
  onPress,
}: {
  doctor: DoctorItem;
  departmentName: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const display = formatDoctorDisplayName(doctor.title, doctor.fullName);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${display}${departmentName ? `, ${departmentName}` : ''}`}
      haptic="selection"
      onPress={onPress}
      containerStyle={styles.itemContainer}
      style={styles.item}
    >
      <View style={[styles.photoWrap, { backgroundColor: colors.surfaceSubtle }]}>
        {doctor.photoUrl ? (
          <SmartImage
            source={{ uri: doctor.photoUrl }}
            resizeMode="cover"
            fallbackIcon="person"
            style={styles.photo}
          />
        ) : (
          <Ionicons name="person" size={32} color={colors.textSecondary} />
        )}
      </View>

      <Text
        variant="caption"
        semibold
        tone="brand"
        numberOfLines={2}
        style={styles.doctorName}
      >
        {display}
      </Text>

      {departmentName ? (
        <Text
          variant="caption"
          tone="secondary"
          numberOfLines={1}
          style={styles.department}
        >
          {departmentName}
        </Text>
      ) : null}
    </PressableScale>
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

  const items = (doctorsQuery.data?.items ?? []).slice(0, 6);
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

      <HorizontalCarousel snapInterval={ITEM_WIDTH + spacing.sm} gap={spacing.sm}>
        {items.map((doc) => (
          <PreviewDoctorAvatar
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
      </HorizontalCarousel>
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
  itemContainer: {
    width: ITEM_WIDTH,
  },
  item: {
    width: '100%',
    alignItems: 'center',
    gap: 5,
  },
  photoWrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  doctorName: {
    fontSize: 12,
    lineHeight: 15.5,
    textAlign: 'center',
  },
  department: {
    fontSize: 10.5,
    lineHeight: 13.5,
    textAlign: 'center',
  },
});
