import {
  accessiblePatientsResponseSchema,
  patientProfileSchema,
  type AccessiblePatientsResponse,
  type PatientProfile,
  type UpsertPatientProfileInput,
} from '@optimed/shared';
import { api } from './api';
import { createPatientRelationsApi } from './patientRelationsApi';

const relationsApi = createPatientRelationsApi(api);

export function fetchOwnProfile(): Promise<PatientProfile> {
  return api.get('/v1/patients/me', { schema: patientProfileSchema });
}

export function saveOwnProfile(input: UpsertPatientProfileInput): Promise<PatientProfile> {
  return api.put('/v1/patients/me', { body: input, schema: patientProfileSchema });
}

export function fetchAccessiblePatients(): Promise<AccessiblePatientsResponse> {
  return api.get('/v1/patients/accessible', { schema: accessiblePatientsResponseSchema });
}

export const fetchRelativeRelations = relationsApi.fetchRelativeRelations;
export const createRelativeInvitation = relationsApi.createRelativeInvitation;
export const claimRelativeInvitation = relationsApi.claimRelativeInvitation;
export const approveRelative = relationsApi.approveRelative;
export const rejectRelative = relationsApi.rejectRelative;
export const revokeRelative = relationsApi.revokeRelative;
export const createDependent = relationsApi.createDependent;
