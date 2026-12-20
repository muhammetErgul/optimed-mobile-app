import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  grantConsentSchema,
  type ConsentDocument,
  type ConsentRecord,
  type ConsentTypeName,
  type SupportedLocale,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { RequestLocale } from '../common/request-locale.decorator';
import { Audited, Public, type AuthUser } from '../common/request.types';
import { ConsentsService } from './consents.service';

export class GrantConsentDto {
  static readonly schema = grantConsentSchema;
  type!: ConsentTypeName;
  version!: string;
  granted!: boolean;
}

@ApiTags('consents')
@Controller({ path: 'consents', version: '1' })
export class ConsentsController {
  constructor(private readonly consents: ConsentsService) {}

  @Public()
  @ApiOperation({ summary: 'Güncel aydınlatma/rıza metinleri ve sürümleri' })
  @Get('documents')
  documents(@RequestLocale() locale: SupportedLocale): ConsentDocument[] {
    return this.consents.listDocuments(locale);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcının rıza durumu (tür başına son karar)' })
  @Get()
  list(@CurrentUser() user: AuthUser): Promise<ConsentRecord[]> {
    return this.consents.listForUser(user.id);
  }

  @ApiBearerAuth()
  @Audited({ action: 'consent.record', resourceType: 'consent' })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Rıza verir veya geri alır (sürümlü kayıt)' })
  @Post()
  record(@CurrentUser() user: AuthUser, @Body() body: GrantConsentDto): Promise<ConsentRecord> {
    return this.consents.record(user.id, body);
  }
}
