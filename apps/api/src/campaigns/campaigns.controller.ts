import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  calculateQuoteSchema,
  listCampaignsQuerySchema,
  type AppChannelName,
  type CalculateQuoteInput,
  type CampaignItem,
  type ListCampaignsQuery,
  type Paginated,
  type QuoteCartItem,
  type QuoteResponse,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthUser } from '../common/request.types';
import { CampaignsService } from './campaigns.service';

export class ListCampaignsQueryDto implements ListCampaignsQuery {
  static readonly schema = listCampaignsQuerySchema;
  hospitalId?: string;
  page!: number;
  pageSize!: number;
}

export class CalculateQuoteDto implements CalculateQuoteInput {
  static readonly schema = calculateQuoteSchema;
  hospitalId?: string;
  hospitalCode?: string;
  channel!: AppChannelName;
  items!: QuoteCartItem[];
}

@ApiTags('campaigns')
@ApiBearerAuth()
@Controller({ path: 'campaigns', version: '1' })
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @ApiOperation({ summary: 'Kullanıcıya uygun aktif kampanyaları sayfalı listeler' })
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListCampaignsQueryDto,
  ): Promise<Paginated<CampaignItem>> {
    return this.campaigns.listVisibleForUser(user.id, query);
  }

  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verilen hizmet/sepet için uygulanabilir kampanya indirimlerini hesaplar',
  })
  @Post('quote')
  quote(@CurrentUser() user: AuthUser, @Body() body: CalculateQuoteDto): Promise<QuoteResponse> {
    return this.campaigns.calculateQuote(user.id, body);
  }

  @ApiOperation({ summary: 'Tekil kampanya detayını getirir' })
  @Get(':id')
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<CampaignItem> {
    return this.campaigns.getVisibleById(user.id, id);
  }
}
