import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateDependentPatientInput, CreateRelativeInvitationInput } from '@optimed/shared';
import {
  approveRelative,
  claimRelativeInvitation,
  createDependent,
  createRelativeInvitation,
  fetchRelativeRelations,
  rejectRelative,
  revokeRelative,
} from '@/services/patientService';

export const PATIENT_RELATION_KEYS = {
  list: ['patients', 'relatives'] as const,
};

async function invalidatePatientRelations(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: PATIENT_RELATION_KEYS.list }),
    queryClient.invalidateQueries({ queryKey: ['patients', 'accessible'] }),
  ]);
}

export function usePatientRelations() {
  return useQuery({
    queryKey: PATIENT_RELATION_KEYS.list,
    queryFn: fetchRelativeRelations,
  });
}

export function useCreateRelativeInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRelativeInvitationInput) => createRelativeInvitation(input),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}

export function useClaimRelativeInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => claimRelativeInvitation(code),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}

export function useApproveRelative() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (relationId: string) => approveRelative(relationId),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}

export function useRejectRelative() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (relationId: string) => rejectRelative(relationId),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}

export function useRevokeRelative() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (relationId: string) => revokeRelative(relationId),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}

export function useCreateDependent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDependentPatientInput) => createDependent(input),
    onSuccess: () => invalidatePatientRelations(queryClient),
  });
}
