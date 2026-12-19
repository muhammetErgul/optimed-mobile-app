import { Module, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES } from '@optimed/shared';
import type { Env } from '../../config/env';
import { MockWhatsappClient } from './mock-whatsapp.client';
import { WHATSAPP_CLIENT, type WhatsappClient } from './whatsapp.client';

function createUnimplementedWhatsappClient(driverName: string): WhatsappClient {
  const fail = (): never => {
    throw new ServiceUnavailableException({
      code: ERROR_CODES.WHATSAPP_UNAVAILABLE,
      message: `${driverName} WhatsApp Business entegrasyonu henüz yapılandırılmadı.`,
    });
  };

  return {
    name: driverName,
    listUnitLinks: () => fail(),
    sendTemplateMessage: () => Promise.reject(fail()),
  };
}

@Module({
  providers: [
    MockWhatsappClient,
    {
      provide: WHATSAPP_CLIENT,
      inject: [ConfigService, MockWhatsappClient],
      useFactory: (
        config: ConfigService<Env, true>,
        mockClient: MockWhatsappClient,
      ): WhatsappClient => {
        const driver = config.get('WHATSAPP_DRIVER', { infer: true });
        switch (driver) {
          case 'mock':
            return mockClient;
          case 'cloud_api':
            // TODO(whatsapp): Implement Meta WhatsApp Business Cloud API adapter once credentials arrive.
            return createUnimplementedWhatsappClient(driver);
        }
      },
    },
  ],
  exports: [WHATSAPP_CLIENT, MockWhatsappClient],
})
export class WhatsappClientModule {}
