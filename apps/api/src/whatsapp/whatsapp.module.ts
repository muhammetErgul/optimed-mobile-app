import { Module } from '@nestjs/common';
import { WhatsappClientModule } from '../integrations/whatsapp/whatsapp-client.module';
import { WhatsappController } from './whatsapp.controller';

@Module({
  imports: [WhatsappClientModule],
  controllers: [WhatsappController],
})
export class WhatsappModule {}
