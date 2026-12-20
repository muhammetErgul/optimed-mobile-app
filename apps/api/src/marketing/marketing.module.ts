import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditModule } from '../audit/audit.module';
import type { Env } from '../config/env';
import { PrismaModule } from '../prisma/prisma.module';
import {
  AD_ATTRIBUTION_PROVIDER,
  CapiPlaceholderAttributionProvider,
  MockAdAttributionProvider,
  type AdAttributionProvider,
} from './ad-attribution.provider';
import {
  CMS_CONTENT_ADAPTER,
  MockCmsContentAdapter,
  OptimedWebCmsAdapter,
  type CmsContentAdapter,
} from './cms-content.adapter';
import { AdminMarketingController, MarketingController } from './marketing.controller';
import { MarketingService } from './marketing.service';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [MarketingController, AdminMarketingController],
  providers: [
    MockAdAttributionProvider,
    CapiPlaceholderAttributionProvider,
    MockCmsContentAdapter,
    OptimedWebCmsAdapter,
    {
      provide: AD_ATTRIBUTION_PROVIDER,
      inject: [ConfigService, MockAdAttributionProvider, CapiPlaceholderAttributionProvider],
      useFactory: (
        config: ConfigService<Env, true>,
        mock: MockAdAttributionProvider,
        capi: CapiPlaceholderAttributionProvider,
      ): AdAttributionProvider =>
        config.get('AD_ATTRIBUTION_DRIVER', { infer: true }) === 'capi' ? capi : mock,
    },
    {
      provide: CMS_CONTENT_ADAPTER,
      inject: [ConfigService, MockCmsContentAdapter, OptimedWebCmsAdapter],
      useFactory: (
        config: ConfigService<Env, true>,
        mock: MockCmsContentAdapter,
        wp: OptimedWebCmsAdapter,
      ): CmsContentAdapter =>
        config.get('CMS_DRIVER', { infer: true }) === 'wordpress_rest' ? wp : mock,
    },
    MarketingService,
  ],
  exports: [MarketingService],
})
export class MarketingModule {}
