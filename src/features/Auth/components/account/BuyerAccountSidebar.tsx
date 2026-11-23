"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useProfileQuery } from "@/features/Auth/hooks/useProfileQuery";
import { useAuthMutation } from "@/features/Auth/hooks/useAuthMutation";
import { useNotificationUnreadCount } from "@/features/Notification/hooks/useNotificationQueries";
import { LogoutConfirmModal } from "./LogoutConfirmModal";
import { ACCOUNT_NAV_ITEMS } from "./accountNav";

function getInitials(firstName?: string, lastName?: string): string {
  const f = firstName?.[0]?.toUpperCase() ?? "";
  const l = lastName?.[0]?.toUpperCase() ?? "";
  return `${f}${l}` || "??";
}

export function BuyerAccountSidebar() {
  const pathname = usePathname();
  const { user } = useProfileQuery();
  const { logout, isLoggingOut, logoutAllDevices, isLoggingOutAll } = useAuthMutation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const [showLogout, setShowLogout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  // close the drawer automatically on navigation
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  // lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const currentLabel =
    ACCOUNT_NAV_ITEMS.find((item) => isActive(item.href))?.label ?? "Account";

  const navBody = (
    <>
      {/* Identity block — was dead code before, now actually used */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-zinc-100">
        <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center shrink-0">
          {getInitials(user?.firstName, user?.lastName)}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-zinc-900 truncate">
            {user?.firstName ? `${user.firstName} ${user?.lastName ?? ""}` : "My Account"}
          </p>
          {user?.email && (
            <p className="text-xs text-zinc-400 truncate">{user.email}</p>
          )}
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {ACCOUNT_NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                active
                  ? "bg-amber-50 text-amber-600"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              <Icon size={16} className={active ? "text-amber-500" : "text-zinc-400"} />
              <span className="flex-1">{label}</span>
              {label === "Notifications" && unreadCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-zinc-100">
        <button
          onClick={() => setShowLogout(true)}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-sm font-semibold text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-colors duration-150"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile trigger bar */}
      {/* Mobile trigger bar */}
<div className="lg:hidden sticky top-0 z-20 bg-white border-b border-zinc-200 flex items-center justify-end px-4 py-3">
  <button
    onClick={() => setMobileOpen(true)}
    aria-label="Open account menu"
    className="flex items-center gap-2.5 text-zinc-800"
  >
    <span className="text-sm font-bold">{currentLabel}</span>
    <Menu size={20} />
  </button>
</div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-[240px] shrink-0 h-[calc(100vh-64px)] sticky top-16 border-r border-zinc-200 bg-white flex-col">
        {navBody}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.aside
              className="fixed top-0 left-0 bottom-0 w-[280px] max-w-[80vw] bg-white z-50 flex flex-col lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
                <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                  Menu
                </span>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1 text-zinc-500 hover:text-zinc-800"
                >
                  <X size={20} />
                </button>
              </div>
              {navBody}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <LogoutConfirmModal
        open={showLogout}
        onCancel={() => setShowLogout(false)}
        onConfirm={() => logout()}
        onConfirmAll={() => logoutAllDevices()}
        isLoading={isLoggingOut}
        isLoadingAll={isLoggingOutAll}
      />
    </>
  );
}