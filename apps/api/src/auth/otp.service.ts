import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES, OTP_CODE_LENGTH } from '@optimed/shared';
import type { Env } from '../config/env';
import { hmacHex, randomOtp, safeEqualHex } from '../common/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SMS_PROVIDER, type SmsProvider } from '../sms/sms.provider';

const MS_PER_SECOND = 1000;
const REQUEST_WINDOW_MS = 10 * 60 * MS_PER_SECOND;
const PHONE_PURPOSE = 'otp-phone';
const CODE_PURPOSE = 'otp-code';

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}

  /** Creates and sends a code. Returns how long (seconds) it stays valid. */
  async request(phone: string): Promise<number> {
    const phoneHash = this.hashPhone(phone);
    const now = Date.now();

    const recent = await this.prisma.otpCode.count({
      where: { phoneHash, createdAt: { gte: new Date(now - REQUEST_WINDOW_MS) } },
    });
    if (recent >= this.config.get('OTP_MAX_REQUESTS_PER_10_MIN', { infer: true })) {
      throw new HttpException(
        {
          code: ERROR_CODES.TOO_MANY_REQUESTS,
          message: 'Çok fazla kod istediniz. Lütfen biraz bekleyin.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const ttlSeconds = this.config.get('OTP_TTL_SECONDS', { infer: true });
    const code = this.generateCode();

    // Only the newest code is valid.
    await this.prisma.otpCode.updateMany({
      where: { phoneHash, consumedAt: null },
      data: { consumedAt: new Date(now) },
    });
    const record = await this.prisma.otpCode.create({
      data: {
        phoneHash,
        codeHash: this.hashCode(phoneHash, code),
        expiresAt: new Date(now + ttlSeconds * MS_PER_SECOND),
      },
    });

    try {
      await this.sms.send(
        phone,
        `Optimed doğrulama kodunuz: ${code}. Bu kodu kimseyle paylaşmayın.`,
      );
    } catch {
      await this.prisma.otpCode.delete({ where: { id: record.id } });
      throw new ServiceUnavailableException({
        code: ERROR_CODES.SMS_UNAVAILABLE,
        message: 'Doğrulama kodu şu anda gönderilemiyor. Lütfen daha sonra tekrar deneyin.',
      });
    }
    return ttlSeconds;
  }

  /** Verifies and consumes a code. Throws a 401/429 on any failure. */
  async verify(phone: string, code: string): Promise<void> {
    const phoneHash = this.hashPhone(phone);
    const record = await this.prisma.otpCode.findFirst({
      where: { phoneHash, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) throw this.invalid();
    if (record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException({
        code: ERROR_CODES.OTP_EXPIRED,
        message: 'Doğrulama kodunun süresi doldu. Yeni kod isteyin.',
      });
    }

    const maxAttempts = this.config.get('OTP_MAX_ATTEMPTS', { infer: true });
    if (record.attempts >= maxAttempts) {
      throw new HttpException(
        {
          code: ERROR_CODES.OTP_ATTEMPTS_EXCEEDED,
          message: 'Çok fazla hatalı deneme yaptınız. Yeni kod isteyin.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Count the attempt first so parallel guesses cannot bypass the limit.
    await this.prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });

    if (!safeEqualHex(record.codeHash, this.hashCode(phoneHash, code))) throw this.invalid();

    const consumed = await this.prisma.otpCode.updateMany({
      where: { id: record.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) throw this.invalid();
  }

  private generateCode(): string {
    const nodeEnv = this.config.get('NODE_ENV', { infer: true });
    const driver = this.config.get('SMS_DRIVER', { infer: true });
    const useFixedCode = driver === 'mock' && nodeEnv !== 'production';
    const code = useFixedCode
      ? this.config.get('MOCK_SMS_FIXED_CODE', { infer: true })
      : randomOtp();
    return code.padStart(OTP_CODE_LENGTH, '0');
  }

  private invalid(): UnauthorizedException {
    return new UnauthorizedException({
      code: ERROR_CODES.OTP_INVALID,
      message: 'Doğrulama kodu hatalı.',
    });
  }

  private hashPhone(phone: string): string {
    return hmacHex(this.config.get('JWT_SECRET', { infer: true }), PHONE_PURPOSE, phone);
  }

  private hashCode(phoneHash: string, code: string): string {
    return hmacHex(
      this.config.get('JWT_SECRET', { infer: true }),
      CODE_PURPOSE,
      `${phoneHash}:${code}`,
    );
  }
}
