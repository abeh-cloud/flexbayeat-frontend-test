"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, MailOpen, Settings } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  useNotificationMutations,
  useNotificationsQuery,
} from "../hooks/useNotificationQueries";
import { getNotificationHref } from "../utils/notificationRouting";

interface NotificationPageProps {
  preferencesHref: string;
}

export function NotificationPage({ preferencesHref }: NotificationPageProps) {
  const router = useRouter();
  const { data: notifications = [], isLoading, isError } = useNotificationsQuery();
  const { markAsRead, markAllAsRead } = useNotificationMutations();
  const unreadCount = notifications.filter((n) => n.readAt == null).length;

  const handleClick = (notification: (typeof notifications)[number]) => {
    if (notification.readAt == null) {
      markAsRead.mutate(notification.id);
    }
    const target = getNotificationHref(notification);
    if (target) router.push(target);
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex  justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Notifications</h1>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead.mutate()}
              disabled={markAllAsRead.isPending}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 disabled:opacity-50"
            >
              <CheckCheck size={14} />
              Mark all as read
            </button>
          )}
          <Link
            href={preferencesHref}
            aria-label="Notification settings"
            className="inline-flex items-center gap-1.5 text-xs underline font-semibold text-zinc-500 hover:text-zinc-700"
          >
            <Settings size={14} />
            <span className="hidden md:block">Preferences</span>
          </Link>
        </div>
      </div>

      <div className="bg-white border border-zinc-200/70">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-zinc-400">
            <Loader2 size={16} className="animate-spin" />
            Loading notifications…
          </div>
        ) : isError ? (
          <div className="px-5 py-12 text-center text-sm text-red-500">
            Notifications could not be loaded.
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Bell size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-3">No notifications yet</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {notifications.map((notification) => {
              const isUnread = notification.readAt == null;
              const clickable = getNotificationHref(notification) !== null;
              const createdAt = new Date(notification.createdAt);
              const timeLabel = Number.isNaN(createdAt.getTime())
                ? ""
                : formatDistanceToNow(createdAt, { addSuffix: true });

              return (
                <article
                  key={notification.id}
                  onClick={() => handleClick(notification)}
                  className={`px-5 py-4 flex gap-3 transition-colors ${
                    isUnread ? "bg-amber-50/40" : "bg-white"
                  } ${clickable ? "hover:bg-zinc-50 cursor-pointer" : ""}`}
                >
                  <div
                    className={`mt-0.5 w-8 h-8 shrink-0 flex items-center justify-center ${
                      isUnread ? "bg-amber-100" : "bg-zinc-100"
                    }`}
                  >
                    {isUnread ? (
                      <Bell size={14} className="text-amber-600" />
                    ) : (
                      <MailOpen size={14} className="text-zinc-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className={`text-sm ${isUnread ? "font-bold text-zinc-900" : "font-semibold text-zinc-700"}`}>
                      {notification.title}
                    </h2>
                    <p className="text-sm text-zinc-500 mt-1 leading-relaxed">{notification.body}</p>
                    <p className="text-[11px] text-zinc-400 mt-2">{timeLabel}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}