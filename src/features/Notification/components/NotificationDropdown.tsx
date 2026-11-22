"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import {
  useNotificationMutations,
  useNotificationsQuery,
  useNotificationUnreadCount,
} from "../hooks/useNotificationQueries";
import { getNotificationHref } from "../utils/notificationRouting";

interface NotificationDropdownProps {
  href: string;
  className?: string;
}

export function NotificationDropdown({ href, className = "" }: NotificationDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { data: notifications = [], isLoading } = useNotificationsQuery();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const { markAsRead, markAllAsRead } = useNotificationMutations();
  const recentNotifications = notifications.slice(0, 5);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const handleNotificationClick = (notification: (typeof notifications)[number]) => {
    if (notification.readAt == null) {
      markAsRead.mutate(notification.id);
    }
    const target = getNotificationHref(notification);
    setOpen(false);
    if (target) router.push(target);
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        onFocus={() => setOpen(true)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full mt-2 w-[min(22rem,calc(100vw-2rem))] bg-white border border-zinc-200 shadow-xl z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
              <div>
                <p className="text-sm font-semibold text-zinc-900">Notifications</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllAsRead.mutate()}
                  disabled={markAllAsRead.isPending}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 hover:text-amber-700 disabled:opacity-50"
                >
                  <CheckCheck size={12} />
                  Mark all read
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-zinc-400">
                <Loader2 size={14} className="animate-spin" />
                Loading…
              </div>
            ) : recentNotifications.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-zinc-400">No notifications yet</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {recentNotifications.map((notification) => {
                  const isUnread = notification.readAt == null;
                  const clickable = getNotificationHref(notification) !== null;
                  const createdAt = new Date(notification.createdAt);
                  const timeLabel = Number.isNaN(createdAt.getTime())
                    ? ""
                    : formatDistanceToNow(createdAt, { addSuffix: true });

                  return (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      className={`w-full text-left px-4 py-3 flex gap-2.5 transition-colors ${
                        isUnread ? "bg-amber-50/50" : "bg-white"
                      } ${clickable ? "hover:bg-zinc-50 cursor-pointer" : "cursor-default"}`}
                    >
                      <span
                        className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                          isUnread ? "bg-amber-500" : "bg-zinc-200"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-800 truncate">{notification.title}</p>
                        <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{notification.body}</p>
                        <span className="block text-[10px] text-zinc-400 mt-1.5">{timeLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <Link
              href={href}
              onClick={() => setOpen(false)}
              className="block px-4 py-3 border-t border-zinc-100 text-center text-xs font-semibold text-amber-600 hover:bg-amber-50 transition-colors"
            >
              View all notifications
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}