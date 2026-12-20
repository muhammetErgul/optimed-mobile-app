import {
  telehealthMessageSchema,
  telehealthMessagesResponseSchema,
  telehealthSessionSchema,
  type CreateTelehealthSessionInput,
  type SendTelehealthMessageInput,
  type TelehealthMessage,
  type TelehealthMessagesResponse,
  type TelehealthSession,
} from '@optimed/shared';
import { api } from './api';

export function createTelehealthSession(
  input: CreateTelehealthSessionInput,
): Promise<TelehealthSession> {
  return api.post('/v1/telehealth/sessions', {
    body: input,
    schema: telehealthSessionSchema,
  });
}

export function fetchTelehealthSession(appointmentId: string): Promise<TelehealthSession> {
  return api.get(`/v1/telehealth/sessions/${encodeURIComponent(appointmentId)}`, {
    schema: telehealthSessionSchema,
  });
}

export function fetchTelehealthMessages(
  appointmentId: string,
): Promise<TelehealthMessagesResponse> {
  return api.get(`/v1/telehealth/sessions/${encodeURIComponent(appointmentId)}/messages`, {
    schema: telehealthMessagesResponseSchema,
  });
}

export function sendTelehealthMessage(
  appointmentId: string,
  input: SendTelehealthMessageInput,
): Promise<TelehealthMessage> {
  return api.post(`/v1/telehealth/sessions/${encodeURIComponent(appointmentId)}/messages`, {
    body: input,
    schema: telehealthMessageSchema,
  });
}
