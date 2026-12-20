import {
  departmentSchema,
  doctorSchema,
  hospitalSchema,
  paginatedSchema,
  type DepartmentItem,
  type DoctorItem,
  type HospitalItem,
  type Paginated,
} from '@optimed/shared';
import { api } from './api';

const hospitalsPageSchema = paginatedSchema(hospitalSchema);
const departmentsPageSchema = paginatedSchema(departmentSchema);
const doctorsPageSchema = paginatedSchema(doctorSchema);

export function fetchHospitals(): Promise<Paginated<HospitalItem>> {
  return api.get('/v1/hospitals?page=1&pageSize=20', { auth: false, schema: hospitalsPageSchema });
}

export function fetchDepartments(hospitalId: string): Promise<Paginated<DepartmentItem>> {
  const qs = new URLSearchParams({ hospitalId, page: '1', pageSize: '100' }).toString();
  return api.get(`/v1/departments?${qs}`, { auth: false, schema: departmentsPageSchema });
}

export function fetchDoctors(
  hospitalId: string,
  departmentId: string,
): Promise<Paginated<DoctorItem>> {
  const qs = new URLSearchParams({
    hospitalId,
    departmentId,
    page: '1',
    pageSize: '50',
  }).toString();
  return api.get(`/v1/doctors?${qs}`, { auth: false, schema: doctorsPageSchema });
}

export function fetchAllDoctors(
  hospitalId?: string | null,
  pageSize: number = 200,
): Promise<Paginated<DoctorItem>> {
  const params: Record<string, string> = { page: '1', pageSize: String(pageSize) };
  if (hospitalId) params.hospitalId = hospitalId;
  const qs = new URLSearchParams(params).toString();
  return api.get(`/v1/doctors?${qs}`, { auth: false, schema: doctorsPageSchema });
}
