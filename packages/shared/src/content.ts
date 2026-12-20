import { z } from 'zod';
import { translationsMapSchema } from './i18n';
import { paginationQuerySchema } from './pagination';

export const CONTENT_CATEGORIES = [
  'kardiyoloji',
  'beslenme',
  'cocuk_sagligi',
  'kadin_sagligi',
  'ortopedi',
  'duyuru',
  'genel_saglik',
] as const;
export const contentCategorySchema = z.enum(CONTENT_CATEGORIES);
export type ContentCategoryName = z.infer<typeof contentCategorySchema>;

export const CONTENT_STATUSES = ['draft', 'published', 'archived'] as const;
export const contentStatusSchema = z.enum(CONTENT_STATUSES);
export type ContentStatusName = z.infer<typeof contentStatusSchema>;

export const contentPostItemSchema = z.object({
  id: z.string().uuid(),
  hospitalId: z.string().uuid().nullable(),
  hospitalCode: z.string().nullable(),
  hospitalName: z.string().nullable(),
  category: contentCategorySchema,
  title: z.string().min(1),
  body: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  status: contentStatusSchema,
  publishedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  likesCount: z.number().int().nonnegative(),
  bookmarksCount: z.number().int().nonnegative(),
  likedByMe: z.boolean(),
  bookmarkedByMe: z.boolean(),
  personalized: z.boolean().default(false),
});
export type ContentPostItem = z.infer<typeof contentPostItemSchema>;

export const listContentPostsQuerySchema = paginationQuerySchema.extend({
  category: contentCategorySchema.optional(),
  hospitalId: z.string().uuid().optional(),
  savedOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  personalized: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val !== 'false'),
});
export type ListContentPostsQuery = z.infer<typeof listContentPostsQuerySchema>;

export const adminListContentPostsQuerySchema = paginationQuerySchema.extend({
  category: contentCategorySchema.optional(),
  hospitalId: z.string().uuid().optional(),
  status: contentStatusSchema.optional(),
});
export type AdminListContentPostsQuery = z.infer<typeof adminListContentPostsQuerySchema>;

export const createContentPostSchema = z.object({
  hospitalId: z.string().uuid().nullable().optional(),
  category: contentCategorySchema,
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().max(4000).nullable().optional(),
  translations: translationsMapSchema.nullable().optional(),
  imageUrl: z.string().url().max(1024).nullable().optional(),
  status: contentStatusSchema.default('draft'),
});
export type CreateContentPostInput = z.infer<typeof createContentPostSchema>;

export const updateContentPostSchema = z
  .object({
    hospitalId: z.string().uuid().nullable().optional(),
    category: contentCategorySchema.optional(),
    title: z.string().trim().min(3).max(160).optional(),
    body: z.string().trim().max(4000).nullable().optional(),
    translations: translationsMapSchema.nullable().optional(),
    imageUrl: z.string().url().max(1024).nullable().optional(),
    status: contentStatusSchema.optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Güncellenecek en az bir alan gönderilmelidir.',
  });
export type UpdateContentPostInput = z.infer<typeof updateContentPostSchema>;

export const toggleReactionResponseSchema = z.object({
  postId: z.string().uuid(),
  active: z.boolean(),
  count: z.number().int().nonnegative(),
});
export type ToggleReactionResponse = z.infer<typeof toggleReactionResponseSchema>;
