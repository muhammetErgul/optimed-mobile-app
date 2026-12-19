import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui';
import { BookingWizard } from '@/features/appointments/BookingWizard';

export default function NewAppointmentScreen() {
  const { hospitalId, departmentId, doctorId, date } = useLocalSearchParams<{
    hospitalId?: string;
    departmentId?: string;
    doctorId?: string;
    date?: string;
  }>();
  const prefill =
    hospitalId && departmentId && doctorId && date
      ? { hospitalId, departmentId, doctorId, date }
      : undefined;

  return (
    <Screen showBrandHeader={false}>
      <BookingWizard prefill={prefill} />
    </Screen>
  );
}
