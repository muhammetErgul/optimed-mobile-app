import { useMutation } from '@tanstack/react-query';
import { sendAppointmentAssistantMessage } from '@/services/aiAppointmentAssistant';

export function useAppointmentAssistant() {
  return useMutation({ mutationFn: sendAppointmentAssistantMessage });
}
