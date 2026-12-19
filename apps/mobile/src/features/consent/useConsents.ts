import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ConsentTypeName } from '@optimed/shared';
import { fetchConsentDocuments, fetchConsents, recordConsent } from '@/services/consentService';
import { hasRequiredConsents } from './consentStatus';

export const CONSENT_QUERY_KEYS = {
  documents: ['consents', 'documents'] as const,
  mine: ['consents', 'mine'] as const,
};

export type ConsentGateStatus = 'loading' | 'error' | 'incomplete' | 'complete';

export function useConsentGate(enabled: boolean): {
  status: ConsentGateStatus;
  refetch: () => void;
} {
  const documents = useQuery({
    queryKey: CONSENT_QUERY_KEYS.documents,
    queryFn: fetchConsentDocuments,
    enabled,
  });
  const mine = useQuery({ queryKey: CONSENT_QUERY_KEYS.mine, queryFn: fetchConsents, enabled });

  const refetch = (): void => {
    void documents.refetch();
    void mine.refetch();
  };

  if (!enabled) return { status: 'loading', refetch };
  if (documents.isError || mine.isError) return { status: 'error', refetch };
  if (!documents.data || !mine.data) return { status: 'loading', refetch };
  return {
    status: hasRequiredConsents(documents.data, mine.data) ? 'complete' : 'incomplete',
    refetch,
  };
}

export function useSubmitConsents() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (decisions: { type: ConsentTypeName; version: string }[]) => {
      for (const decision of decisions) {
        await recordConsent({ type: decision.type, version: decision.version, granted: true });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONSENT_QUERY_KEYS.mine }),
  });
}

export function useMyConsents(enabled = true) {
  return useQuery({
    queryKey: CONSENT_QUERY_KEYS.mine,
    queryFn: fetchConsents,
    enabled,
  });
}

export function useSetConsentDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { type: ConsentTypeName; version: string; granted: boolean }) =>
      recordConsent(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONSENT_QUERY_KEYS.mine }),
  });
}
