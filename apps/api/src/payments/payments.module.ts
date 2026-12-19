import { Module } from '@nestjs/common';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PaymentProviderModule } from '../integrations/payment/payment-provider.module';
import { HbysPaymentQueueService } from './hbys-payment-queue.service';
import { OrdersController, PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [CampaignsModule, HbysModule, PaymentProviderModule],
  controllers: [OrdersController, PaymentsController],
  providers: [PaymentsService, HbysPaymentQueueService],
  exports: [PaymentsService, HbysPaymentQueueService],
})
export class PaymentsModule {}
