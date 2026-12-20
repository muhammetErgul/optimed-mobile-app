import type { SupportedLocale, WhatsappUnitLink } from '@optimed/shared';

export const WHATSAPP_CLIENT = Symbol('WHATSAPP_CLIENT');

export interface WhatsappTemplateMessageInput {
  /** Recipient E.164 phone. Implementations MUST NEVER log or echo this value. */
  recipientPhone: string;
  templateName: string;
  locale: string;
  parameters?: readonly string[];
}

export interface WhatsappTemplateMessageResult {
  provider: string;
  messageId: string;
  status: 'queued' | 'sent';
  sentAt: string;
}

export interface WhatsappClient {
  readonly name: string;
  listUnitLinks(hospitalCode?: string | null, locale?: SupportedLocale): WhatsappUnitLink[];
  sendTemplateMessage(input: WhatsappTemplateMessageInput): Promise<WhatsappTemplateMessageResult>;
}
