import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { AI_PROVIDER, type AiProvider } from './ai.provider';
import { MockAiProvider } from './mock-ai.provider';

@Module({
  providers: [
    MockAiProvider,
    {
      provide: AI_PROVIDER,
      inject: [ConfigService, MockAiProvider],
      useFactory: (config: ConfigService<Env, true>, mockProvider: MockAiProvider): AiProvider => {
        switch (config.get('AI_DRIVER', { infer: true })) {
          case 'mock':
            return mockProvider;
        }
      },
    },
  ],
  exports: [AI_PROVIDER, MockAiProvider],
})
export class AiProviderModule {}
