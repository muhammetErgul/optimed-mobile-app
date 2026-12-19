export const SMS_PROVIDER = Symbol('SMS_PROVIDER');

export interface SmsProvider {
  /** Sends a text message. Implementations must never log the phone number or the message body unmasked. */
  send(phone: string, message: string): Promise<void>;
}
