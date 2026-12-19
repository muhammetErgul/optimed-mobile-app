import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acquireAndRegisterPushToken,
  dispatchLocalResultAlertsIfNew,
  fetchMyNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/notificationService';

export function useMyNotifications(enabled = true) {
  const query = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => fetchMyNotifications(1, 30),
    enabled,
  });

  useEffect(() => {
    if (query.data?.items.length) {
      void dispatchLocalResultAlertsIfNew(query.data.items);
    }
  }, [query.data?.items]);

  return query;
}

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: fetchUnreadNotificationCount,
    enabled,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function usePushTokenRegistration(enabled: boolean): void {
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      attemptedRef.current = false;
      return;
    }
    if (attemptedRef.current) return;
    attemptedRef.current = true;
    void acquireAndRegisterPushToken();
  }, [enabled]);
}
