import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ContentCategoryName, ContentPostItem, Paginated } from '@optimed/shared';
import { useMyConsents } from '@/features/consent/useConsents';
import { trackEventIfConsented } from '@/services/analyticsService';
import {
  fetchContentPosts,
  setContentPostBookmark,
  setContentPostLike,
  type FetchContentPostsParams,
} from '@/services/contentService';

export const CONTENT_FEED_KEY = ['content', 'posts'] as const;

export function useContentPosts(params: FetchContentPostsParams = {}, enabled = true) {
  return useQuery({
    queryKey: [
      ...CONTENT_FEED_KEY,
      params.category ?? 'all',
      params.hospitalId ?? 'all',
      Boolean(params.savedOnly),
      params.page ?? 1,
      params.pageSize ?? 20,
    ],
    queryFn: () => fetchContentPosts(params),
    enabled,
  });
}

interface ReactionVariables {
  postId: string;
  nextActive: boolean;
  category: ContentCategoryName;
}

function patchCachedLists(
  old: Paginated<ContentPostItem> | undefined,
  postId: string,
  updater: (item: ContentPostItem) => ContentPostItem,
): Paginated<ContentPostItem> | undefined {
  if (!old) return old;
  return {
    ...old,
    items: old.items.map((item) => (item.id === postId ? updater(item) : item)),
  };
}

export function useToggleContentLike() {
  const queryClient = useQueryClient();
  const consents = useMyConsents();

  return useMutation({
    mutationFn: ({ postId, nextActive }: ReactionVariables) =>
      setContentPostLike(postId, nextActive),
    onMutate: async ({ postId, nextActive }) => {
      await queryClient.cancelQueries({ queryKey: CONTENT_FEED_KEY });
      queryClient.setQueriesData<Paginated<ContentPostItem>>(
        { queryKey: CONTENT_FEED_KEY },
        (old) =>
          patchCachedLists(old, postId, (item) => ({
            ...item,
            likedByMe: nextActive,
            likesCount: Math.max(0, item.likesCount + (nextActive ? 1 : -1)),
          })),
      );
    },
    onSuccess: (_res, vars) => {
      if (vars.nextActive) {
        void trackEventIfConsented(consents.data, 'content_like', {
          category: vars.category,
        });
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: CONTENT_FEED_KEY });
    },
  });
}

export function useToggleContentBookmark() {
  const queryClient = useQueryClient();
  const consents = useMyConsents();

  return useMutation({
    mutationFn: ({ postId, nextActive }: ReactionVariables) =>
      setContentPostBookmark(postId, nextActive),
    onMutate: async ({ postId, nextActive }) => {
      await queryClient.cancelQueries({ queryKey: CONTENT_FEED_KEY });
      queryClient.setQueriesData<Paginated<ContentPostItem>>(
        { queryKey: CONTENT_FEED_KEY },
        (old) =>
          patchCachedLists(old, postId, (item) => ({
            ...item,
            bookmarkedByMe: nextActive,
            bookmarksCount: Math.max(0, item.bookmarksCount + (nextActive ? 1 : -1)),
          })),
      );
    },
    onSuccess: (_res, vars) => {
      if (vars.nextActive) {
        void trackEventIfConsented(consents.data, 'content_bookmark', {
          category: vars.category,
        });
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: CONTENT_FEED_KEY });
    },
  });
}
