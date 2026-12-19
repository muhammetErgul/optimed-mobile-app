import { api } from './api';
import { createAppointmentApi } from './appointmentServiceApi';

export const { fetchMyAppointments, fetchDoctorSlots, createAppointment, cancelAppointment } =
  createAppointmentApi(api);
