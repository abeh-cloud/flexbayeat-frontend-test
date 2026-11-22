"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  useNotificationMutations,
  useNotificationPreferencesQuery,
} from "../hooks/useNotificationQueries";
import { NOTIFICATION_CATALOG, type UserRole } from "../constants/notificationCatalog";
import type { NotificationChannel } from "../types";

interface NotificationPreferencesProps {
  role: UserRole;
}

const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  SOCKET: "In-app notifications",
  PUSH: "Push notifications",
  EMAIL: "Email notifications",
  SMS: "SMS notifications",
  WHATSAPP: "WhatsApp notifications",
};

export function NotificationPreferences({ role }: NotificationPreferencesProps) {
  const { data: preferences = [], isLoading } = useNotificationPreferencesQuery();
  const { updatePreference } = useNotificationMutations();
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const items = useMemo(
    () => NOTIFICATION_CATALOG.filter((item) => item.roles.includes(role)),
    [role],
  );

  const isEnabled = (eventType: string, channel: NotificationChannel) => {
    const match = preferences.find((p) => p.eventType === eventType && p.channel === channel);
    return match ? match.enabled : true;
  };

  const handleToggle = (eventType: string, channel: NotificationChannel) => {
    const key = `${eventType}:${channel}`;
    setPendingKey(key);
    updatePreference.mutate(
      { eventType, channel, enabled: !isEnabled(eventType, channel) },
      { onSettled: () => setPendingKey(null) },
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-400">
        <Loader2 size={16} className="animate-spin" />
        Loading preferences…
      </div>
    );
  }

  return (
    <div className="divide-y divide-zinc-100 bg-white border border-zinc-200/70">
      {items.map((item) => (
        <div key={item.eventType} className="px-5 py-4">
          <p className="text-sm font-semibold text-zinc-800">{item.label}</p>
          <p className="text-xs text-zinc-500 mt-0.5">{item.description}</p>

          <div className="mt-3 divide-y divide-zinc-50">
            {item.channels.map((channel) => {
              const key = `${item.eventType}:${channel}`;
              const enabled = isEnabled(item.eventType, channel);
              const pending = pendingKey === key;
              return (
                <div key={channel} className="flex items-center justify-between py-2">
                  <span className="text-xs text-zinc-600">{CHANNEL_LABEL[channel]}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={pending}
                    onClick={() => handleToggle(item.eventType, channel)}
                    className={`relative w-8 h-4 rounded-full transition-colors shrink-0 ${
                      enabled ? "bg-amber-500" : "bg-zinc-200"
                    } disabled:opacity-50`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-4" : ""
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}