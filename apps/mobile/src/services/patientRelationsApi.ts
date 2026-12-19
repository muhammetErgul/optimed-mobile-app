import {
  claimRelativeInvitationSchema,
  createDependentPatientSchema,
  createRelativeInvitationSchema,
  patientProfileSchema,
  patientRelativesResponseSchema,
  relationActionResponseSchema,
  relativeInvitationResponseSchema,
  type CreateDependentPatientInput,
  type CreateRelativeInvitationInput,
  type PatientProfile,
  type PatientRelativesResponse,
  type RelationActionResponse,
  type RelativeInvitationResponse,
} from '@optimed/shared';
import { z } from 'zod';
import type { ApiClient } from './apiClient';

export function createPatientRelationsApi(client: Pick<ApiClient, 'get' | 'post' | 'delete'>) {
  return {
    fetchRelativeRelations(): Promise<PatientRelativesResponse> {
      return client.get('/v1/patients/relatives', { schema: patientRelativesResponseSchema });
    },

    createRelativeInvitation(
      input: CreateRelativeInvitationInput,
    ): Promise<RelativeInvitationResponse> {
      const body = createRelativeInvitationSchema.parse(input);
      return client.post('/v1/patients/relatives/invitations', {
        body,
        schema: relativeInvitationResponseSchema,
      });
    },

    claimRelativeInvitation(code: string): Promise<RelationActionResponse> {
      const body = claimRelativeInvitationSchema.parse({ code });
      return client.post('/v1/patients/relatives/claim', {
        body,
        schema: relationActionResponseSchema,
      });
    },

    approveRelative(relationId: string): Promise<RelationActionResponse> {
      const id = z.string().uuid().parse(relationId);
      return client.post(`/v1/patients/relatives/${id}/approve`, {
        schema: relationActionResponseSchema,
      });
    },

    rejectRelative(relationId: string): Promise<RelationActionResponse> {
      const id = z.string().uuid().parse(relationId);
      return client.post(`/v1/patients/relatives/${id}/reject`, {
        schema: relationActionResponseSchema,
      });
    },

    revokeRelative(relationId: string): Promise<RelationActionResponse> {
      const id = z.string().uuid().parse(relationId);
      return client.delete(`/v1/patients/relatives/${id}`, {
        schema: relationActionResponseSchema,
      });
    },

    createDependent(input: CreateDependentPatientInput): Promise<PatientProfile> {
      const body = createDependentPatientSchema.parse(input);
      return client.post('/v1/patients/dependents', { body, schema: patientProfileSchema });
    },
  };
}
