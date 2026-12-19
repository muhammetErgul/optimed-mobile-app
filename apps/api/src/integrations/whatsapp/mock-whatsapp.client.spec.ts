import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { MockWhatsappClient } from './mock-whatsapp.client';

describe('MockWhatsappClient', () => {
  const config = new ConfigService<Env, true>({
    WHATSAPP_CONTACT_NUMBER: '908500000899',
  } as Env);

  it('builds wa.me routing links for all 6 hospital units with branch context', () => {
    const client = new MockWhatsappClient(config);
    const units = client.listUnitLinks('cerkezkoy');

    expect(units).toHaveLength(6);
    const appointment = units.find((u) => u.unit === 'appointment');
    expect(appointment).toBeDefined();
    expect(appointment?.waMeUrl).toContain('https://wa.me/908500000899?text=');
    expect(appointment?.defaultMessage).toContain('Optimed Çerkezköy Hastanesi');
  });

  it('simulates template dispatch without storing recipient phone numbers in history', async () => {
    const client = new MockWhatsappClient(config);
    const result = await client.sendTemplateMessage({
      recipientPhone: '+905001112233',
      templateName: 'campaign_announcement_v1',
      locale: 'tr',
      parameters: ['Check-Up Paketi'],
    });

    expect(result.status).toBe('sent');
    expect(result.messageId).toMatch(/^mock_wa_/);

    const serializedHistory = JSON.stringify(client.getRedactedHistory());
    expect(serializedHistory).not.toContain('5001112233');
    expect(serializedHistory).toContain('campaign_announcement_v1');
  });
});
