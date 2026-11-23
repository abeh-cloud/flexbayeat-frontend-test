export interface NotificationItem {
  id: string;
  userId: string;
  eventType: string;
  title: string;
  body: string;
  channel?: string;
  data?: Record<string, unknown>;
  status?: string;
  readAt: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export type NotificationChannel = "SOCKET" | "PUSH" | "EMAIL" | "SMS" | "WHATSAPP";

export interface NotificationTestPayload {
  eventType: string;
  title: string;
  body: string;
  channels: NotificationChannel[];
  data?: Record<string, unknown>;
}

export interface TestWhatsAppPayload {
  phone: string;
  message?: string;
}

export interface TestEmailPayload {
  email: string;
  subject?: string;
  message?: string;
}

export interface NotificationPreference {
  id?: string;
  userId?: string;
  eventType: string;
  channel: NotificationChannel;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}
