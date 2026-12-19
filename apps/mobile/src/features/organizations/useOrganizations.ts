import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VerifyOrganizationMemberInput } from '@optimed/shared';
import { fetchMyOrganizations, verifyOrganizationMember } from '@/services/organizationService';

export const ORGANIZATION_KEYS = {
  mine: ['organizations', 'mine'] as const,
};

export function useMyOrganizations() {
  return useQuery({
    queryKey: ORGANIZATION_KEYS.mine,
    queryFn: fetchMyOrganizations,
  });
}

export function useVerifyOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyOrganizationMemberInput) => verifyOrganizationMember(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORGANIZATION_KEYS.mine });
      // Refresh visible campaigns and live order quotes immediately so corporate discounts apply automatically.
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}
