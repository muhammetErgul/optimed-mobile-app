import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  whatsappDirectoryQuerySchema,
  type SupportedLocale,
  type WhatsappDirectoryQuery,
  type WhatsappDirectoryResponse,
} from '@optimed/shared';
import { RequestLocale } from '../common/request-locale.decorator';
import { Public } from '../common/request.types';
import { WHATSAPP_CLIENT, type WhatsappClient } from '../integrations/whatsapp/whatsapp.client';

export class WhatsappDirectoryQueryDto implements WhatsappDirectoryQuery {
  static readonly schema = whatsappDirectoryQuerySchema;
  hospitalCode?: string;
}

@ApiTags('whatsapp')
@Controller({ path: 'whatsapp', version: '1' })
export class WhatsappController {
  constructor(@Inject(WHATSAPP_CLIENT) private readonly whatsapp: WhatsappClient) {}

  @Public()
  @ApiOperation({
    summary: 'İlgili hastane birimine yönlendiren resmi wa.me WhatsApp bağlantılarını listeler',
  })
  @Get('units')
  listUnits(
    @Query() query: WhatsappDirectoryQueryDto,
    @RequestLocale() locale: SupportedLocale,
  ): WhatsappDirectoryResponse {
    const hospitalCode = query.hospitalCode?.trim().toLowerCase() ?? null;
    return {
      hospitalCode,
      units: this.whatsapp.listUnitLinks(hospitalCode, locale),
    };
  }
}
