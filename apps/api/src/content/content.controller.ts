import {
  Controller,
  Delete,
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
  listContentPostsQuerySchema,
  type ContentCategoryName,
  type ContentPostItem,
  type ListContentPostsQuery,
  type Paginated,
  type SupportedLocale,
  type ToggleReactionResponse,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { RequestLocale } from '../common/request-locale.decorator';
import { Audited, type AuthUser } from '../common/request.types';
import { ContentService } from './content.service';

export class ListContentPostsQueryDto implements ListContentPostsQuery {
  static readonly schema = listContentPostsQuerySchema;
  page!: number;
  pageSize!: number;
  category?: ContentCategoryName;
  hospitalId?: string;
  savedOnly!: boolean;
  personalized!: boolean;
}

@ApiTags('content')
@ApiBearerAuth()
@Controller({ path: 'content/posts', version: '1' })
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @ApiOperation({
    summary: 'Yayınlanmış sağlık içerik akışını kategori, şube ve kaydedilen filtresiyle listeler',
  })
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListContentPostsQueryDto,
    @RequestLocale() locale: SupportedLocale,
  ): Promise<Paginated<ContentPostItem>> {
    return this.content.listPublished(user.id, query, locale);
  }

  @ApiOperation({ summary: 'Tekil yayınlanmış sağlık içeriğinin detayını döner' })
  @Get(':id')
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @RequestLocale() locale: SupportedLocale,
  ): Promise<ContentPostItem> {
    return this.content.getPublishedById(user.id, id, locale);
  }

  @Audited({ action: 'content_post.like', resourceType: 'content_post' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'İçeriği beğenir (idempotent)' })
  @Post(':id/like')
  like(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ToggleReactionResponse> {
    return this.content.setLike(user.id, id, true);
  }

  @Audited({ action: 'content_post.unlike', resourceType: 'content_post' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'İçerik beğenisini kaldırır (idempotent)' })
  @Delete(':id/like')
  unlike(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ToggleReactionResponse> {
    return this.content.setLike(user.id, id, false);
  }

  @Audited({ action: 'content_post.bookmark', resourceType: 'content_post' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'İçeriği kaydedilenlere ekler (idempotent)' })
  @Post(':id/bookmark')
  bookmark(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ToggleReactionResponse> {
    return this.content.setBookmark(user.id, id, true);
  }

  @Audited({ action: 'content_post.unbookmark', resourceType: 'content_post' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'İçeriği kaydedilenlerden çıkarır (idempotent)' })
  @Delete(':id/bookmark')
  unbookmark(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ToggleReactionResponse> {
    return this.content.setBookmark(user.id, id, false);
  }
}
