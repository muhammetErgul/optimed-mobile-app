import { Body, Controller, Delete, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { DeleteAccountResponse, OtpRequestResponse, TokenResponse } from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, Public, type AuthedRequest, type AuthUser } from '../common/request.types';
import { DeleteAccountDto, OtpRequestDto, OtpVerifyDto, RefreshTokenDto } from './auth.dto';
import { AuthService } from './auth.service';

const ONE_MINUTE_MS = 60_000;
const OTP_REQUEST_LIMIT_PER_MINUTE = 3;
const OTP_VERIFY_LIMIT_PER_MINUTE = 10;
const REFRESH_LIMIT_PER_MINUTE = 20;
const DELETE_ACCOUNT_LIMIT_PER_MINUTE = 3;

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: OTP_REQUEST_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Telefon numarasına SMS doğrulama kodu gönderir' })
  @Post('otp/request')
  requestOtp(@Body() body: OtpRequestDto): Promise<OtpRequestResponse> {
    return this.auth.requestOtp(body.phone);
  }

  @Public()
  @Throttle({ default: { limit: OTP_VERIFY_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kodu doğrular, access + refresh token döner' })
  @Post('otp/verify')
  verifyOtp(@Body() body: OtpVerifyDto): Promise<TokenResponse> {
    return this.auth.verifyOtp(body.phone, body.code);
  }

  @Public()
  @Throttle({ default: { limit: REFRESH_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh token rotasyonu ile oturumu yeniler' })
  @Post('refresh')
  refresh(@Body() body: RefreshTokenDto): Promise<TokenResponse> {
    return this.auth.refresh(body.refreshToken);
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Oturumu (refresh token ailesini) sonlandırır' })
  @Post('logout')
  logout(@Body() body: RefreshTokenDto): Promise<void> {
    return this.auth.logout(body.refreshToken);
  }

  @ApiBearerAuth()
  @Throttle({ default: { limit: DELETE_ACCOUNT_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'auth.account.delete', resourceType: 'user', strict: true })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hesabı siler, oturumları iptal eder ve kişisel verileri temizler' })
  @Delete('account')
  async deleteAccount(
    @CurrentUser() user: AuthUser,
    @Body() body: DeleteAccountDto,
    @Req() req: AuthedRequest,
  ): Promise<DeleteAccountResponse> {
    const result = await this.auth.deleteAccount(user.id, body?.reason);
    if (result.patientId) req.auditPatientId = result.patientId;
    return result.response;
  }
}
