import {
  verifiedOrganizationMembershipSchema,
  type VerifiedOrganizationMembership,
  type VerifyOrganizationMemberInput,
} from '@optimed/shared';
import { z } from 'zod';
import { api } from './api';

const membershipsListSchema = z.array(verifiedOrganizationMembershipSchema);

export function fetchMyOrganizations(): Promise<VerifiedOrganizationMembership[]> {
  return api.get('/v1/organizations/mine', { schema: membershipsListSchema });
}

export function verifyOrganizationMember(
  input: VerifyOrganizationMemberInput,
): Promise<VerifiedOrganizationMembership> {
  return api.post('/v1/organizations/verify', {
    body: input,
    schema: verifiedOrganizationMembershipSchema,
  });
}
