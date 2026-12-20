import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { PrismaModule } from '../prisma/prisma.module';
import { LivekitTelehealthProvider } from './livekit-telehealth.provider';
import { MockTelehealthProvider } from './mock-telehealth.provider';
import { TelehealthController } from './telehealth.controller';
import { TELEHEALTH_PROVIDER, type TelehealthProvider } from './telehealth.provider';
import { TelehealthService } from './telehealth.service';

@Module({
  imports: [PrismaModule],
  controllers: [TelehealthController],
  providers: [
    MockTelehealthProvider,
    LivekitTelehealthProvider,
    {
      provide: TELEHEALTH_PROVIDER,
      inject: [ConfigService, MockTelehealthProvider, LivekitTelehealthProvider],
      useFactory: (
        config: ConfigService<Env, true>,
        mockProvider: MockTelehealthProvider,
        livekitProvider: LivekitTelehealthProvider,
      ): TelehealthProvider => {
        switch (config.get('TELEHEALTH_DRIVER', { infer: true })) {
          case 'livekit':
            return livekitProvider;
          case 'mock':
            return mockProvider;
        }
      },
    },
    TelehealthService,
  ],
  exports: [TelehealthService],
})
export class TelehealthModule {}
