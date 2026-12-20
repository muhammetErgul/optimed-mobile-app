import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateAppointmentInput, UpsertPatientProfileInput } from '@optimed/shared';
import {
  cancelAppointment,
  createAppointment,
  fetchDoctorSlots,
  fetchMyAppointments,
} from '@/services/appointmentService';
import {
  fetchAllDoctors,
  fetchDepartments,
  fetchDoctors,
  fetchHospitals,
} from '@/services/catalogService';
import { fetchOwnProfile, saveOwnProfile } from '@/services/patientService';

export const APPOINTMENT_KEYS = {
  mine: (patientId: string | null) => ['appointments', 'mine', patientId ?? 'self'] as const,
  slots: (doctorId: string, date: string) => ['appointments', 'slots', doctorId, date] as const,
  hospitals: ['catalog', 'hospitals'] as const,
  departments: (hospitalId: string) => ['catalog', 'departments', hospitalId] as const,
  doctors: (hospitalId: string, departmentId: string) =>
    ['catalog', 'doctors', hospitalId, departmentId] as const,
  allDoctors: (hospitalId: string | null) =>
    ['catalog', 'doctors-directory', hospitalId ?? 'all'] as const,
  profile: ['patient', 'me'] as const,
};

export function useHospitals() {
  return useQuery({ queryKey: APPOINTMENT_KEYS.hospitals, queryFn: fetchHospitals });
}

export function useDepartments(hospitalId: string | null) {
  return useQuery({
    queryKey: APPOINTMENT_KEYS.departments(hospitalId ?? ''),
    queryFn: () => fetchDepartments(hospitalId!),
    enabled: Boolean(hospitalId),
  });
}

export function useDoctors(hospitalId: string | null, departmentId: string | null) {
  return useQuery({
    queryKey: APPOINTMENT_KEYS.doctors(hospitalId ?? '', departmentId ?? ''),
    queryFn: () => fetchDoctors(hospitalId!, departmentId!),
    enabled: Boolean(hospitalId && departmentId),
  });
}

export function useAllDoctors(hospitalId: string | null = null) {
  return useQuery({
    queryKey: APPOINTMENT_KEYS.allDoctors(hospitalId),
    queryFn: () => fetchAllDoctors(hospitalId, 200),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDoctorSlots(doctorId: string | null, date: string) {
  return useQuery({
    queryKey: APPOINTMENT_KEYS.slots(doctorId ?? '', date),
    queryFn: () => fetchDoctorSlots(doctorId!, date),
    enabled: Boolean(doctorId && date),
  });
}

export function useMyAppointments(patientId: string | null = null) {
  return useQuery({
    queryKey: APPOINTMENT_KEYS.mine(patientId),
    queryFn: () => fetchMyAppointments(patientId),
  });
}

export function useOwnProfile() {
  return useQuery({ queryKey: APPOINTMENT_KEYS.profile, queryFn: fetchOwnProfile, retry: false });
}

export function useBookAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      appointment: CreateAppointmentInput;
      newProfile?: UpsertPatientProfileInput;
    }) => {
      if (params.newProfile) {
        await saveOwnProfile(params.newProfile);
        await queryClient.invalidateQueries({ queryKey: APPOINTMENT_KEYS.profile });
      }
      return createAppointment(params.appointment);
    },
    onSuccess: (_item, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['appointments', 'mine'] });
      void queryClient.invalidateQueries({
        queryKey: ['appointments', 'slots', variables.appointment.doctorId],
      });
    },
  });
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointmentId: string) => cancelAppointment(appointmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['appointments', 'mine'] });
      void queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
}
