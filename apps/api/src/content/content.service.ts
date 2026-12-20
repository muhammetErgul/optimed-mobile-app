import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  contentCategorySchema,
  resolveLocalizedField,
  type AdminListContentPostsQuery,
  type ContentCategoryName,
  type ContentPostItem,
  type CreateContentPostInput,
  type ListContentPostsQuery,
  type Paginated,
  type SupportedLocale,
  type ToggleReactionResponse,
  type UpdateContentPostInput,
} from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';

function buildPostInclude(viewerUserId?: string) {
  return {
    hospital: { select: { id: true, code: true, name: true } },
    _count: { select: { likes: true, bookmarks: true } },
    likes: viewerUserId ? { where: { userId: viewerUserId }, select: { id: true } } : false,
    bookmarks: viewerUserId ? { where: { userId: viewerUserId }, select: { id: true } } : false,
  } as const;
}

type PostRowWithMeta = Prisma.ContentPostGetPayload<{
  include: {
    hospital: { select: { id: true; code: true; name: true } };
    _count: { select: { likes: true; bookmarks: true } };
    likes: { select: { id: true } };
    bookmarks: { select: { id: true } };
  };
}>;

const DEPARTMENT_SLUG_TO_CATEGORY: Partial<Record<string, ContentCategoryName>> = {
  kardiyoloji: 'kardiyoloji',
  'cocuk-sagligi': 'cocuk_sagligi',
  'kadin-dogum': 'kadin_sagligi',
  ortopedi: 'ortopedi',
  dahiliye: 'genel_saglik',
};

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublished(
    userId: string,
    query: ListContentPostsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<Paginated<ContentPostItem>> {
    const where: Prisma.ContentPostWhereInput = {
      deletedAt: null,
      status: 'published',
      ...(query.category ? { category: query.category } : {}),
      ...(query.hospitalId ? { OR: [{ hospitalId: null }, { hospitalId: query.hospitalId }] } : {}),
      ...(query.savedOnly ? { bookmarks: { some: { userId } } } : {}),
    };

    const shouldPersonalize =
      query.personalized !== false && !query.category && !query.savedOnly;
    const interestCategories = shouldPersonalize
      ? await this.resolveInterestCategories(userId)
      : new Set<ContentCategoryName>();

    const [total, rows] = await Promise.all([
      this.prisma.contentPost.count({ where }),
      this.prisma.contentPost.findMany({
        where,
        include: buildPostInclude(userId),
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: interestCategories.size > 0 ? 0 : (query.page - 1) * query.pageSize,
        take: interestCategories.size > 0 ? Math.min(Math.max(query.page * query.pageSize, 50), 100) : query.pageSize,
      }),
    ]);

    const mapped = (rows as unknown as PostRowWithMeta[]).map((row) => {
      const item = this.toItem(row, locale);
      return interestCategories.has(item.category) ? { ...item, personalized: true } : item;
    });

    if (interestCategories.size > 0) {
      mapped.sort((left, right) => Number(right.personalized) - Number(left.personalized));
      const start = (query.page - 1) * query.pageSize;
      return {
        items: mapped.slice(start, start + query.pageSize),
        page: query.page,
        pageSize: query.pageSize,
        total,
      };
    }

    return {
      items: mapped,
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  private async resolveInterestCategories(userId: string): Promise<Set<ContentCategoryName>> {
    const interests = new Set<ContentCategoryName>();
    const [likes, bookmarks, appointments] = await Promise.all([
      this.prisma.contentPostLike.findMany({
        where: { userId },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { post: { select: { category: true } } },
      }),
      this.prisma.contentPostBookmark.findMany({
        where: { userId },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { post: { select: { category: true } } },
      }),
      this.prisma.appointment.findMany({
        where: { patient: { userId }, deletedAt: null },
        take: 5,
        orderBy: { startsAt: 'desc' },
        select: { department: { select: { slug: true } } },
      }),
    ]);

    for (const row of [...likes, ...bookmarks]) {
      const parsed = contentCategorySchema.safeParse(row.post.category);
      if (parsed.success) interests.add(parsed.data);
    }
    for (const appt of appointments) {
      const mapped = DEPARTMENT_SLUG_TO_CATEGORY[appt.department.slug];
      if (mapped) interests.add(mapped);
    }
    return interests;
  }

  async getPublishedById(
    userId: string,
    postId: string,
    locale: SupportedLocale = 'tr',
  ): Promise<ContentPostItem> {
    const row = await this.prisma.contentPost.findFirst({
      where: { id: postId, deletedAt: null, status: 'published' },
      include: buildPostInclude(userId),
    });
    if (!row) {
      throw new NotFoundException({
        code: ERROR_CODES.CONTENT_POST_NOT_FOUND,
        message: 'İçerik bulunamadı.',
      });
    }
    return this.toItem(row as unknown as PostRowWithMeta, locale);
  }

  async setLike(userId: string, postId: string, active: boolean): Promise<ToggleReactionResponse> {
    await this.ensurePublishedExists(postId);

    if (active) {
      await this.prisma.contentPostLike.upsert({
        where: { postId_userId: { postId, userId } },
        update: {},
        create: { postId, userId },
      });
    } else {
      await this.prisma.contentPostLike.deleteMany({
        where: { postId, userId },
      });
    }

    const count = await this.prisma.contentPostLike.count({ where: { postId } });
    return { postId, active, count };
  }

  async setBookmark(
    userId: string,
    postId: string,
    active: boolean,
  ): Promise<ToggleReactionResponse> {
    await this.ensurePublishedExists(postId);

    if (active) {
      await this.prisma.contentPostBookmark.upsert({
        where: { postId_userId: { postId, userId } },
        update: {},
        create: { postId, userId },
      });
    } else {
      await this.prisma.contentPostBookmark.deleteMany({
        where: { postId, userId },
      });
    }

    const count = await this.prisma.contentPostBookmark.count({ where: { postId } });
    return { postId, active, count };
  }

  async listAdmin(
    actorUserId: string,
    query: AdminListContentPostsQuery,
  ): Promise<Paginated<ContentPostItem>> {
    const where: Prisma.ContentPostWhereInput = {
      deletedAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.hospitalId ? { hospitalId: query.hospitalId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.contentPost.count({ where }),
      this.prisma.contentPost.findMany({
        where,
        include: buildPostInclude(actorUserId),
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: (rows as unknown as PostRowWithMeta[]).map((row) => this.toItem(row)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async createAdmin(actorUserId: string, input: CreateContentPostInput): Promise<ContentPostItem> {
    if (input.hospitalId) {
      await this.ensureHospitalExists(input.hospitalId);
    }

    const created = await this.prisma.contentPost.create({
      data: {
        hospitalId: input.hospitalId ?? null,
        category: input.category,
        title: input.title,
        body: input.body ?? null,
        ...(input.translations !== undefined
          ? {
              translations:
                input.translations === null
                  ? Prisma.DbNull
                  : (input.translations as Prisma.InputJsonObject),
            }
          : {}),
        imageUrl: input.imageUrl ?? null,
        status: input.status,
        publishedAt: input.status === 'published' ? new Date() : null,
      },
      include: buildPostInclude(actorUserId),
    });

    return this.toItem(created as unknown as PostRowWithMeta);
  }

  async updateAdmin(
    actorUserId: string,
    postId: string,
    input: UpdateContentPostInput,
  ): Promise<ContentPostItem> {
    const existing = await this.prisma.contentPost.findFirst({
      where: { id: postId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.CONTENT_POST_NOT_FOUND,
        message: 'Güncellenecek içerik bulunamadı.',
      });
    }

    if (input.hospitalId) {
      await this.ensureHospitalExists(input.hospitalId);
    }

    const transitioningToPublished = input.status === 'published' && existing.publishedAt === null;

    const updated = await this.prisma.contentPost.update({
      where: { id: existing.id },
      data: {
        ...(input.hospitalId !== undefined ? { hospitalId: input.hospitalId } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.translations !== undefined
          ? {
              translations:
                input.translations === null
                  ? Prisma.DbNull
                  : (input.translations as Prisma.InputJsonObject),
            }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(transitioningToPublished ? { publishedAt: new Date() } : {}),
      },
      include: buildPostInclude(actorUserId),
    });

    return this.toItem(updated as unknown as PostRowWithMeta);
  }

  async removeAdmin(postId: string): Promise<void> {
    const existing = await this.prisma.contentPost.findFirst({
      where: { id: postId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.CONTENT_POST_NOT_FOUND,
        message: 'Silinecek içerik bulunamadı.',
      });
    }

    await this.prisma.contentPost.update({
      where: { id: existing.id },
      data: {
        status: 'archived',
        deletedAt: new Date(),
      },
    });
  }

  private async ensurePublishedExists(postId: string): Promise<void> {
    const post = await this.prisma.contentPost.findFirst({
      where: { id: postId, deletedAt: null, status: 'published' },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException({
        code: ERROR_CODES.CONTENT_POST_NOT_FOUND,
        message: 'İçerik bulunamadı.',
      });
    }
  }

  private async ensureHospitalExists(hospitalId: string): Promise<void> {
    const hospital = await this.prisma.hospital.findFirst({
      where: { id: hospitalId, deletedAt: null },
      select: { id: true },
    });
    if (!hospital) {
      throw new BadRequestException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Seçilen hastane bulunamadı.',
      });
    }
  }

  private toItem(row: PostRowWithMeta, locale: SupportedLocale = 'tr'): ContentPostItem {
    const parsedCat = contentCategorySchema.safeParse(row.category);
    const category = parsedCat.success ? parsedCat.data : 'genel_saglik';

    return {
      id: row.id,
      hospitalId: row.hospitalId,
      hospitalCode: row.hospital?.code ?? null,
      hospitalName: row.hospital?.name ?? null,
      category,
      title: resolveLocalizedField(row.translations, locale, 'title', row.title),
      body:
        row.body !== null
          ? resolveLocalizedField(row.translations, locale, 'body', row.body)
          : null,
      imageUrl: row.imageUrl,
      status: row.status,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      likesCount: row._count.likes,
      bookmarksCount: row._count.bookmarks,
      likedByMe: Array.isArray(row.likes) && row.likes.length > 0,
      bookmarkedByMe: Array.isArray(row.bookmarks) && row.bookmarks.length > 0,
      personalized: false,
    };
  }
}
