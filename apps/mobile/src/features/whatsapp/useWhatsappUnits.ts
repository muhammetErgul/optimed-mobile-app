import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { WhatsappUnitLink } from '@optimed/shared';
import { Linking } from 'react-native';
import { useMyConsents } from '@/features/consent/useConsents';
import { trackEventIfConsented } from '@/services/analyticsService';
import { buildFallbackWhatsappUnits, fetchWhatsappDirectory } from '@/services/whatsappService';
import { useSessionStore } from '@/store/sessionStore';

export function useWhatsappUnits(hospitalCode?: string | null) {
  const isSignedIn = useSessionStore((state) => state.isSignedIn);
  const consents = useMyConsents(isSignedIn);

  const query = useQuery({
    queryKey: ['whatsapp', 'units', hospitalCode ?? 'all'],
    queryFn: () => fetchWhatsappDirectory(hospitalCode),
    staleTime: 5 * 60 * 1000,
  });

  const units = useMemo<WhatsappUnitLink[]>(
    () => query.data?.units ?? buildFallbackWhatsappUnits(hospitalCode),
    [query.data?.units, hospitalCode],
  );

  const openUnit = async (item: WhatsappUnitLink): Promise<void> => {
    if (isSignedIn) {
      void trackEventIfConsented(consents.data, 'whatsapp_unit_open', {
        unit: item.unit,
        hospitalCode: hospitalCode ?? 'all',
      });
    }
    await Linking.openURL(item.waMeUrl);
  };

  return {
    units,
    isLoading: query.isLoading,
    openUnit,
  };
}
