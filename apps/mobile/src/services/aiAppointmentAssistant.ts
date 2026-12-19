import { api } from './api';
import { createAppointmentAssistantApi } from './aiAppointmentAssistantApi';

export const { sendMessage: sendAppointmentAssistantMessage } = createAppointmentAssistantApi(api);
