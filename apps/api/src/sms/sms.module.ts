import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { MockSmsProvider } from './mock-sms.provider';
import { SMS_PROVIDER, type SmsProvider } from './sms.provider';

@Module({
  providers: [
    MockSmsProvider,
    {
      provide: SMS_PROVIDER,
      inject: [ConfigService, MockSmsProvider],
      useFactory: (config: ConfigService<Env, true>, mock: MockSmsProvider): SmsProvider => {
        const driver = config.get('SMS_DRIVER', { infer: true });
        switch (driver) {
          case 'mock':
            return mock;
        }
      },
    },
  ],
  exports: [SMS_PROVIDER],
})
export class SmsModule {}
