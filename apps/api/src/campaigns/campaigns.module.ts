import { Module } from '@nestjs/common';
import { AdminCampaignsController } from './admin-campaigns.controller';
import { CampaignNotificationService } from './campaign-notification.service';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';

@Module({
  controllers: [CampaignsController, AdminCampaignsController],
  providers: [CampaignsService, CampaignNotificationService],
  exports: [CampaignsService, CampaignNotificationService],
})
export class CampaignsModule {}
