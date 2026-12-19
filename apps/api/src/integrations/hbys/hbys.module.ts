import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { BizmedHbysClient } from './bizmed-hbys.client';
import { HBYS_CLIENT, type HbysClient } from './hbys.client';
import { MockHbysClient } from './mock-hbys.client';

@Module({
  providers: [
    MockHbysClient,
    BizmedHbysClient,
    {
      provide: HBYS_CLIENT,
      inject: [ConfigService, MockHbysClient, BizmedHbysClient],
      useFactory: (
        config: ConfigService<Env, true>,
        mock: MockHbysClient,
        bizmed: BizmedHbysClient,
      ): HbysClient => {
        const driver = config.get('HBYS_DRIVER', { infer: true });
        switch (driver) {
          case 'mock':
            return mock;
          case 'bizmed':
            return bizmed;
        }
      },
    },
  ],
  exports: [HBYS_CLIENT],
})
export class HbysModule {}
