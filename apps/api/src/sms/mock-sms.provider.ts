import { Injectable, Logger } from '@nestjs/common';
import { maskPhone } from '../common/crypto.util';
import type { SmsProvider } from './sms.provider';

/** Development/test only. Pretends to send; the OTP is the fixed MOCK_SMS_FIXED_CODE. */
@Injectable()
export class MockSmsProvider implements SmsProvider {
  private readonly logger = new Logger(MockSmsProvider.name);

  send(phone: string): Promise<void> {
    this.logger.debug(`Mock SMS "sent" to ${maskPhone(phone)}`);
    return Promise.resolve();
  }
}
