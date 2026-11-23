"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notificationFetchEngine } from "../services/fetchEngine";
import type {
  NotificationPreference,
  NotificationTestPayload,
  TestWhatsAppPayload,
  TestEmailPayload,
} from "../types";

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationFetchEngine.getAll(),
    refetchInterval: 30_000,
  });
}

export function useNotificationUnreadCount() {
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: notificationFetchEngine.getUnreadCount,
    refetchInterval: 30_000,
  });
}

export function useNotificationMutations() {
  const queryClient = useQueryClient();
  const invalidateNotifications = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markAsRead = useMutation({
    mutationFn: notificationFetchEngine.markAsRead,
    onSuccess: invalidateNotifications,
  });

  const markAllAsRead = useMutation({
    mutationFn: notificationFetchEngine.markAllAsRead,
    onSuccess: () => {
      invalidateNotifications();
      toast.success("All notifications marked as read", { duration: 3000 });
    },
    onError: (error: Error) => {
      toast.error("Failed to mark notifications as read", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  const sendTest = useMutation({
    mutationFn: (payload: NotificationTestPayload) =>
      notificationFetchEngine.sendTest(payload),
    onSuccess: () => {
      invalidateNotifications();
      toast.success("Test notification dispatched", { duration: 3000 });
    },
    onError: (error: Error) => {
      toast.error("Failed to send test notification", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  const sendTestAll = useMutation({
    mutationFn: notificationFetchEngine.sendTestAll,
    onSuccess: () => {
      invalidateNotifications();
      toast.success("Broadcast test dispatched", { duration: 3000 });
    },
    onError: (error: Error) => {
      toast.error("Failed to send broadcast test", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  const sendTestWhatsApp = useMutation({
    mutationFn: (payload: TestWhatsAppPayload) =>
      notificationFetchEngine.sendTestWhatsApp(payload),
    onSuccess: () => {
      toast.success("WhatsApp test dispatched", {
        description: "Message sent directly to the destination number.",
        duration: 4000,
      });
    },
    onError: (error: Error) => {
      toast.error("Failed to dispatch WhatsApp test", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  const sendTestEmail = useMutation({
    mutationFn: (payload: TestEmailPayload) =>
      notificationFetchEngine.sendTestEmail(payload),
    onSuccess: () => {
      toast.success("Email test dispatched", {
        description: "Test email dispatched via AWS SES.",
        duration: 4000,
      });
    },
    onError: (error: Error) => {
      toast.error("Failed to dispatch test email", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  const updatePreference = useMutation({
    mutationFn: (payload: NotificationPreference) =>
      notificationFetchEngine.updatePreference(payload),
    onSuccess: (updated) => {
      toast.success("Preference saved", { duration: 2500 });
      queryClient.setQueryData<NotificationPreference[]>(
        ["notifications", "preferences"],
        (old) => {
          if (!old) return old;
          const exists = old.some(
            (p) => p.eventType === updated.eventType && p.channel === updated.channel,
          );
          return exists
            ? old.map((p) =>
                p.eventType === updated.eventType && p.channel === updated.channel
                  ? { ...p, ...updated }
                  : p,
              )
            : [...old, updated];
        },
      );
    },
    onError: (error: Error) => {
      toast.error("Failed to update preference", {
        description: error.message,
        duration: 5000,
      });
    },
  });

  return {
    markAsRead,
    markAllAsRead,
    sendTest,
    sendTestAll,
    sendTestWhatsApp,
    sendTestEmail,
    updatePreference,
  };
}

export function useNotificationPreferencesQuery() {
  return useQuery({
    queryKey: ["notifications", "preferences"],
    queryFn: notificationFetchEngine.getPreferences,
  });
}
