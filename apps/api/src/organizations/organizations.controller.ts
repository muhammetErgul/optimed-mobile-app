import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  verifyOrganizationMemberSchema,
  type VerifiedOrganizationMembership,
  type VerifyOrganizationMemberInput,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthUser } from '../common/request.types';
import { OrganizationsService } from './organizations.service';

const ONE_MINUTE_MS = 60_000;
const VERIFY_ATTEMPTS_PER_MINUTE = 6;

export class VerifyOrganizationMemberDto implements VerifyOrganizationMemberInput {
  static readonly schema = verifyOrganizationMemberSchema;
  organizationCode!: string;
  employeeRef!: string;
  verificationCode!: string;
}

@ApiTags('organizations')
@ApiBearerAuth()
@Controller({ path: 'organizations', version: '1' })
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @ApiOperation({
    summary:
      'Oturum sahibinin doğrulanmış anlaşmalı kurum üyeliklerini ve kuruma özel kampanyalarını getirir',
  })
  @Get('mine')
  listMine(@CurrentUser() user: AuthUser): Promise<VerifiedOrganizationMembership[]> {
    return this.organizations.listMine(user.id);
  }

  @Audited({ action: 'organization.member.verify', resourceType: 'organization_member' })
  @Throttle({ default: { limit: VERIFY_ATTEMPTS_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Tek kullanımlık kurum doğrulama kodu ile çalışan üyeliğini doğrular' })
  @Post('verify')
  verify(
    @CurrentUser() user: AuthUser,
    @Body() body: VerifyOrganizationMemberDto,
  ): Promise<VerifiedOrganizationMembership> {
    return this.organizations.verifyMembership(user.id, body);
  }
}
