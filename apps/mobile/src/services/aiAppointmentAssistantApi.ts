import {
  appointmentAssistantResponseSchema,
  type AppointmentAssistantRequest,
  type AppointmentAssistantResponse,
} from '@optimed/shared';
import type { ApiClient } from './apiClient';

export function createAppointmentAssistantApi(client: Pick<ApiClient, 'post'>) {
  return {
    sendMessage(request: AppointmentAssistantRequest): Promise<AppointmentAssistantResponse> {
      return client.post('/v1/ai/appointments/chat', {
        body: request,
        schema: appointmentAssistantResponseSchema,
      });
    },
  };
}
