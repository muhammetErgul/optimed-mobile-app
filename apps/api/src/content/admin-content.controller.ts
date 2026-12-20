import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminListContentPostsQuerySchema,
  createContentPostSchema,
  updateContentPostSchema,
  type AdminListContentPostsQuery,
  type ContentCategoryName,
  type ContentPostItem,
  type ContentStatusName,
  type CreateContentPostInput,
  type Paginated,
  type TranslationsMap,
  type UpdateContentPostInput,
} from '@optimed/shared';
import { Roles } from '../auth/roles.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthUser } from '../common/request.types';
import { ContentService } from './content.service';

export class AdminListContentPostsQueryDto implements AdminListContentPostsQuery {
  static readonly schema = adminListContentPostsQuerySchema;
  page!: number;
  pageSize!: number;
  category?: ContentCategoryName;
  hospitalId?: string;
  status?: ContentStatusName;
}

export class CreateContentPostDto implements CreateContentPostInput {
  static readonly schema = createContentPostSchema;
  hospitalId?: string | null;
  category!: ContentCategoryName;
  title!: string;
  body?: string | null;
  translations?: TranslationsMap | null;
  imageUrl?: string | null;
  status!: ContentStatusName;
}

export class UpdateContentPostDto implements UpdateContentPostInput {
  static readonly schema = updateContentPostSchema;
  hospitalId?: string | null;
  category?: ContentCategoryName;
  title?: string;
  body?: string | null;
  translations?: TranslationsMap | null;
  imageUrl?: string | null;
  status?: ContentStatusName;
}

@ApiTags('admin/content')
@ApiBearerAuth()
@Roles('admin')
@Controller({ path: 'admin/content/posts', version: '1' })
export class AdminContentController {
  constructor(private readonly content: ContentService) {}

  @ApiOperation({ summary: 'Tüm içerik gönderilerini (taslak/yayında/arşiv) listeler (Admin)' })
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: AdminListContentPostsQueryDto,
  ): Promise<Paginated<ContentPostItem>> {
    return this.content.listAdmin(user.id, query);
  }

  @Audited({ action: 'admin.content_post.create', resourceType: 'content_post' })
  @ApiOperation({ summary: 'Yeni sağlık içeriği oluşturur (Admin)' })
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateContentPostDto,
  ): Promise<ContentPostItem> {
    return this.content.createAdmin(user.id, body);
  }

  @Audited({ action: 'admin.content_post.update', resourceType: 'content_post' })
  @ApiOperation({ summary: 'İçerik gönderisini günceller veya yayınlar (Admin)' })
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateContentPostDto,
  ): Promise<ContentPostItem> {
    return this.content.updateAdmin(user.id, id, body);
  }

  @Audited({ action: 'admin.content_post.delete', resourceType: 'content_post' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'İçerik gönderisini arşivler / soft-delete uygular (Admin)' })
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.content.removeAdmin(id);
  }
}
