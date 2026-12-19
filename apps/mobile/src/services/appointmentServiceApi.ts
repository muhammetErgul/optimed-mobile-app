import {
  appointmentSchema,
  paginatedSchema,
  slotsResponseSchema,
  type AppointmentItem,
  type CreateAppointmentInput,
  type Paginated,
  type SlotsResponse,
} from '@optimed/shared';
import type { ApiClient } from './apiClient';

const appointmentsPageSchema = paginatedSchema(appointmentSchema);

export function createAppointmentApi(client: Pick<ApiClient, 'get' | 'post' | 'delete'>) {
  return {
    fetchMyAppointments(patientId?: string | null): Promise<Paginated<AppointmentItem>> {
      const query = new URLSearchParams({ page: '1', pageSize: '50' });
      if (patientId) query.set('patientId', patientId);
      return client.get(`/v1/appointments?${query.toString()}`, { schema: appointmentsPageSchema });
    },

    fetchDoctorSlots(doctorId: string, date: string): Promise<SlotsResponse> {
      const qs = new URLSearchParams({ doctorId, date }).toString();
      return client.get(`/v1/appointments/slots?${qs}`, { schema: slotsResponseSchema });
    },

    createAppointment(input: CreateAppointmentInput): Promise<AppointmentItem> {
      return client.post('/v1/appointments', { body: input, schema: appointmentSchema });
    },

    cancelAppointment(appointmentId: string): Promise<AppointmentItem> {
      return client.delete(`/v1/appointments/${encodeURIComponent(appointmentId)}`, {
        schema: appointmentSchema,
      });
    },
  };
}
