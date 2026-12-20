import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTelehealthSession,
  fetchTelehealthMessages,
  sendTelehealthMessage,
} from '@/services/telehealthService';

export const TELEHEALTH_KEYS = {
  session: (appointmentId: string) => ['telehealth', 'session', appointmentId] as const,
  messages: (appointmentId: string) => ['telehealth', 'messages', appointmentId] as const,
};

export function useTelehealthSession(appointmentId: string) {
  return useQuery({
    queryKey: TELEHEALTH_KEYS.session(appointmentId),
    queryFn: () => createTelehealthSession({ appointmentId }),
    enabled: Boolean(appointmentId),
  });
}

export function useTelehealthMessages(appointmentId: string) {
  return useQuery({
    queryKey: TELEHEALTH_KEYS.messages(appointmentId),
    queryFn: () => fetchTelehealthMessages(appointmentId),
    enabled: Boolean(appointmentId),
  });
}

export function useSendTelehealthMessage(appointmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => sendTelehealthMessage(appointmentId, { message }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TELEHEALTH_KEYS.messages(appointmentId) });
    },
  });
}
