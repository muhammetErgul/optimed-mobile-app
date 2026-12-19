import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  WHATSAPP_UNITS,
  buildWaMeUrl,
  sanitizeWhatsappPhoneDigits,
  type WhatsappUnitLink,
  type WhatsappUnitName,
} from '@optimed/shared';
import { randomUUID } from 'node:crypto';
import type { Env } from '../../config/env';
import type {
  WhatsappClient,
  WhatsappTemplateMessageInput,
  WhatsappTemplateMessageResult,
} from './whatsapp.client';

const BRANCH_LABELS: Record<string, string> = {
  cerkezkoy: 'Optimed Çerkezköy Hastanesi',
  corlu: 'Optimed Çorlu Tıp Merkezi',
  kapakli: 'Optimed Kapaklı Hastanesi',
};

const UNIT_MESSAGE_TEMPLATES: Record<WhatsappUnitName, string> = {
  appointment: 'Merhaba, {{branch}} poliklinik randevu birimi hakkında bilgi almak istiyorum.',
  results: 'Merhaba, {{branch}} tetkik ve rapor sonuç süreci hakkında bilgi almak istiyorum.',
  checkup: 'Merhaba, {{branch}} Check-Up paketleri ve kampanyalar hakkında bilgi almak istiyorum.',
  corporate:
    'Merhaba, {{branch}} anlaşmalı kurumlar ve özel sağlık sigortası işlemleri hakkında danışmak istiyorum.',
  international: 'Merhaba, {{branch}} uluslararası hasta birimi ile iletişime geçmek istiyorum.',
  patient_rights:
    'Merhaba, {{branch}} hasta iletişimi ve görüş/öneri birimi ile görüşmek istiyorum.',
};

export interface RedactedMockWhatsappRecord {
  messageId: string;
  templateName: string;
  locale: string;
  parameterCount: number;
  sentAt: string;
}

/**
 * Mock WhatsApp Business adapter.
 * Generates official `wa.me` unit links and simulates template message dispatch without
 * ever logging or storing recipient phone numbers (KVKK compliance).
 */
@Injectable()
export class MockWhatsappClient implements WhatsappClient {
  readonly name = 'mock';

  private readonly sentHistory: RedactedMockWhatsappRecord[] = [];

  constructor(private readonly config: ConfigService<Env, true>) {}

  listUnitLinks(hospitalCode?: string | null): WhatsappUnitLink[] {
    const rawContact = this.config.get('WHATSAPP_CONTACT_NUMBER', { infer: true });
    const phoneDigits = sanitizeWhatsappPhoneDigits(rawContact);
    const normalizedCode = hospitalCode?.trim().toLowerCase() ?? null;
    const branchLabel = (normalizedCode && BRANCH_LABELS[normalizedCode]) ?? 'Optimed Sağlık Grubu';

    return WHATSAPP_UNITS.map((unit) => {
      const defaultMessage = UNIT_MESSAGE_TEMPLATES[unit].replace('{{branch}}', branchLabel);
      return {
        unit,
        phoneDigits,
        defaultMessage,
        waMeUrl: buildWaMeUrl(phoneDigits, defaultMessage),
      };
    });
  }

  sendTemplateMessage(input: WhatsappTemplateMessageInput): Promise<WhatsappTemplateMessageResult> {
    // Validate format without storing or logging the recipient's phone number.
    sanitizeWhatsappPhoneDigits(input.recipientPhone);

    const messageId = `mock_wa_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const sentAt = new Date().toISOString();

    this.sentHistory.push({
      messageId,
      templateName: input.templateName,
      locale: input.locale,
      parameterCount: input.parameters?.length ?? 0,
      sentAt,
    });
    if (this.sentHistory.length > 200) {
      this.sentHistory.shift();
    }

    return Promise.resolve({
      provider: this.name,
      messageId,
      status: 'sent',
      sentAt,
    });
  }

  getRedactedHistory(): readonly RedactedMockWhatsappRecord[] {
    return this.sentHistory;
  }
}
