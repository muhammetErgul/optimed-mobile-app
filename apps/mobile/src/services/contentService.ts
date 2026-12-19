import {
  contentPostItemSchema,
  paginatedSchema,
  toggleReactionResponseSchema,
  type ContentCategoryName,
  type ContentPostItem,
  type Paginated,
  type ToggleReactionResponse,
} from '@optimed/shared';
import { api } from './api';

const paginatedContentPostsSchema = paginatedSchema(contentPostItemSchema);

export interface FetchContentPostsParams {
  page?: number;
  pageSize?: number;
  category?: ContentCategoryName | null;
  hospitalId?: string | null;
  savedOnly?: boolean;
}

export function fetchContentPosts(
  params: FetchContentPostsParams = {},
): Promise<Paginated<ContentPostItem>> {
  const search = new URLSearchParams();
  search.set('page', String(params.page ?? 1));
  search.set('pageSize', String(params.pageSize ?? 20));
  if (params.category) {
    search.set('category', params.category);
  }
  if (params.hospitalId) {
    search.set('hospitalId', params.hospitalId);
  }
  if (params.savedOnly) {
    search.set('savedOnly', 'true');
  }

  return api.get(`/v1/content/posts?${search.toString()}`, {
    schema: paginatedContentPostsSchema,
  });
}

export function setContentPostLike(
  postId: string,
  active: boolean,
): Promise<ToggleReactionResponse> {
  const path = `/v1/content/posts/${encodeURIComponent(postId)}/like`;
  return active
    ? api.post(path, { schema: toggleReactionResponseSchema })
    : api.delete(path, { schema: toggleReactionResponseSchema });
}

export function setContentPostBookmark(
  postId: string,
  active: boolean,
): Promise<ToggleReactionResponse> {
  const path = `/v1/content/posts/${encodeURIComponent(postId)}/bookmark`;
  return active
    ? api.post(path, { schema: toggleReactionResponseSchema })
    : api.delete(path, { schema: toggleReactionResponseSchema });
}
