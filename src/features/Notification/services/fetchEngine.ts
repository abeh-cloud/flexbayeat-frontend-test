import { api } from "@/lib/api";
import { API_ROUTES } from "@/lib/endpoints";
import type {
  NotificationItem,
  NotificationPreference,
  NotificationTestPayload,
} from "../types";

export const notificationFetchEngine = {
  sendTest: async (
    payload: NotificationTestPayload,
  ): Promise<NotificationItem> => {
    const response = await api.post<NotificationItem>(
      API_ROUTES.notification.test,
      payload,
    );
    return response.data;
  },

  sendTestAll: async (): Promise<NotificationItem[]> => {
    const response = await api.post<NotificationItem[]>(
      API_ROUTES.notification.testAll,
    );
    return Array.isArray(response.data) ? response.data : [];
  },

  getAll: async (limit = 20, offset = 0): Promise<NotificationItem[]> => {
    const response = await api.get<NotificationItem[]>(
      API_ROUTES.notification.list,
      {
        params: { limit, offset },
      },
    );
    return Array.isArray(response.data) ? response.data : [];
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await api.get<number | { count?: number }>(
      API_ROUTES.notification.unreadCount,
    );
    return typeof response.data === "number"
      ? response.data
      : Number(response.data?.count ?? 0);
  },

  markAsRead: async (id: string): Promise<NotificationItem> => {
    const response = await api.patch<NotificationItem>(
      API_ROUTES.notification.read(id),
    );
    return response.data;
  },

  markAllAsRead: async (): Promise<void> => {
    await api.patch(API_ROUTES.notification.readAll);
  },

  getPreferences: async (): Promise<NotificationPreference[]> => {
    const response = await api.get<NotificationPreference[]>(
      API_ROUTES.notification.preferences,
    );
    return Array.isArray(response.data) ? response.data : [];
  },

  updatePreference: async (
    payload: NotificationPreference,
  ): Promise<NotificationPreference> => {
    const response = await api.patch<NotificationPreference>(
      API_ROUTES.notification.preferences,
      payload,
    );
    return response.data;
  },
};
