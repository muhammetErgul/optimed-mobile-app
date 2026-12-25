import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { AppointmentSlot, DepartmentItem, DoctorItem, HospitalItem } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, PressableScale, Text } from '@/components/ui';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import {
  formatAppointmentDateTimeTr,
  formatDoctorDisplayName,
  formatSlotTimeTr,
  type ClinicDayOption,
} from './dateSlots';
import { useDoctorSlots } from './useAppointments';

interface Props {
  hospital: HospitalItem;
  department: DepartmentItem;
  doctor: DoctorItem;
  days: ClinicDayOption[];
  selectedDate: string;
  selectedSlot: AppointmentSlot | null;
  onSelectDate: (isoDate: string) => void;
  onSelectSlot: (slot: AppointmentSlot) => void;
  onProceedConfirm: () => void;
}

export function SlotPickerStep({
  hospital,
  department,
  doctor,
  days,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
  onProceedConfirm,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const slotsQuery = useDoctorSlots(doctor.id, selectedDate);
  const slots = slotsQuery.data?.slots ?? [];
  const hasAnyAvailable = slots.some((slot) => slot.available);

  const activeDay = days.find((d) => d.isoDate === selectedDate) ?? days[0];
  const doctorDisplay = formatDoctorDisplayName(doctor.title, doctor.fullName);

  return (
    <View style={{ gap: spacing.md }}>
      {/* Soft tonal clinical header strip instead of heavy box */}
      <View
        style={[
          styles.docStrip,
          {
            backgroundColor: colors.surfaceSubtle,
            borderLeftColor: colors.primary,
          },
        ]}
      >
        <AvatarCircle
          name={doctorDisplay}
          photoUrl={doctor.photoUrl}
          size={56}
          variant="primary"
        />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.docNameRow}>
            <Text variant="subtitle" bold tone="brand" style={{ flexShrink: 1 }}>
              {doctorDisplay}
            </Text>
            <Badge label={department.name.toLocaleUpperCase('tr-TR')} tone="info" />
          </View>
          {doctor.title ? (
            <Text variant="caption" tone="secondary">
              {doctor.title}
            </Text>
          ) : null}
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={14} color={colors.info} />
            <Text variant="caption" tone="secondary">
              {hospital.name}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionTitleRow}>
        <Text variant="subtitle" bold tone="brand">
          {t('appointments.selectDateLabel')}
        </Text>
        {activeDay ? (
          <Text variant="caption" bold tone="secondary">
            {activeDay.monthYearUpper}
          </Text>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dateRow}
      >
        {days.map((day) => {
          const selected = day.isoDate === selectedDate;
          return (
            <PressableScale
              key={day.isoDate}
              accessibilityRole="radio"
              accessibilityLabel={day.label}
              accessibilityState={{ selected }}
              haptic="selection"
              scaleTo={0.94}
              onPress={() => onSelectDate(day.isoDate)}
              style={[
                styles.dayCard,
                {
                  backgroundColor: selected ? colors.primary : colors.surfaceElevated,
                  borderColor: selected ? colors.primary : colors.hairline,
                },
              ]}
            >
              <Text
                variant="caption"
                semibold
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ color: selected ? colors.textOnHeaderMuted : colors.textSecondary }}
              >
                {day.weekdayUpper}
              </Text>
              <Text
                variant="subtitle"
                bold
                style={{ color: selected ? colors.textOnPrimary : colors.textBrand }}
              >
                {String(day.dayNumber)}
              </Text>
              <View
                style={[
                  styles.dayDot,
                  { backgroundColor: selected ? colors.accent : 'transparent' },
                ]}
              />
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={styles.sectionTitleRow}>
        <Text variant="subtitle" bold tone="brand">
          {t('appointments.selectTimeLabel')}
        </Text>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.border }]} />
            <Text variant="caption" tone="secondary">
              {t('appointments.legendBusy')}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.info }]} />
            <Text variant="caption" tone="secondary">
              {t('appointments.legendSelected')}
            </Text>
          </View>
        </View>
      </View>

      <QueryState
        isLoading={slotsQuery.isLoading}
        isError={slotsQuery.isError}
        error={slotsQuery.error}
        isEmpty={!hasAnyAvailable}
        onRetry={() => void slotsQuery.refetch()}
        emptyTitle={t('appointments.noSlots')}
      >
        <View style={styles.slotGrid}>
          {slots.map((slot) => {
            const label = formatSlotTimeTr(slot.startsAt);
            const isSelected = selectedSlot?.startsAt === slot.startsAt;
            return (
              <PressableScale
                key={slot.startsAt}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled: !slot.available, selected: isSelected }}
                disabled={!slot.available}
                haptic="selection"
                scaleTo={0.93}
                onPress={() => onSelectSlot(slot)}
                containerStyle={styles.slotContainer}
                style={[
                  styles.slotButton,
                  {
                    backgroundColor: !slot.available
                      ? colors.surfaceSubtle
                      : isSelected
                        ? colors.info
                        : colors.surfaceElevated,
                    borderColor: !slot.available
                      ? 'transparent'
                      : isSelected
                        ? colors.info
                        : colors.hairline,
                  },
                ]}
              >
                <Text
                  semibold={slot.available}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  style={{
                    color: !slot.available
                      ? colors.textSecondary
                      : isSelected
                        ? colors.textOnPrimary
                        : colors.textBrand,
                  }}
                >
                  {label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </QueryState>

      {selectedSlot ? (
        <Animated.View
          entering={reducedMotion ? undefined : FadeInDown.duration(220).springify()}
        >
          <Card variant="layered" style={styles.bottomBar}>
            <View style={styles.selectedSummaryRow}>
              <Ionicons name="calendar-outline" size={18} color={colors.info} />
              <Text variant="caption" bold tone="brand">
                {formatAppointmentDateTimeTr(selectedSlot.startsAt)}
              </Text>
            </View>
            <Button label={t('appointments.confirmButton')} onPress={onProceedConfirm} />
          </Card>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  docStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    borderLeftWidth: 4,
    padding: spacing.md,
  },
  docNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dateRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  dayCard: {
    minWidth: 60,
    minHeight: 78,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  slotContainer: {
    width: '23%',
    minWidth: 74,
  },
  slotButton: {
    width: '100%',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  selectedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
