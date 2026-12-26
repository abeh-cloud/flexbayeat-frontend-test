// src/features/Rider/components/RiderTopbar.tsx
"use client";
import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  LogOut,
  Power,
  PowerOff,
  User,
  Settings,
  DollarSign,
  ChevronDown,
  Bike,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRiderProfileQuery } from "../hooks/useRiderProfileQuery";
import { useRiderMutation } from "../hooks/useRiderMutation";
import { useAuthMutation } from "@/features/Auth/hooks/useAuthMutation";
import { AvailabilityToggleModal } from "./AvailabilityToggleModal";
import { LogoutConfirmModal } from "./LogoutConfirmModal";
import { NotificationDropdown } from "@/features/Notification/components/NotificationDropdown";
import type { GpsStatus } from "../hooks/useRiderLocation";

interface TopbarProps {
  pageTitle: string;
  onMenuClick: () => void;
  gpsStatus: GpsStatus;
}

const GPS_DOT: Record<GpsStatus, { color: string; label: string }> = {
  tracking: { color: "bg-emerald-500", label: "GPS active" },
  idle: { color: "bg-zinc-300", label: "GPS idle" },
  error: { color: "bg-red-400", label: "GPS error" },
  denied: { color: "bg-red-400", label: "GPS denied" },
  unsupported: { color: "bg-zinc-300", label: "GPS unavailable" },
};

const DROPDOWN_LINKS = [
  { label: "Profile", href: "/rider/dashboard/profile", icon: User },
  { label: "Earnings", href: "/rider/dashboard/earnings", icon: DollarSign },
  { label: "Settings", href: "/rider/dashboard/settings", icon: Settings },
] as const;

export function RiderTopbar({
  pageTitle,
  onMenuClick,
  gpsStatus,
}: TopbarProps) {
  const router = useRouter();
  const { riderProfile } = useRiderProfileQuery();
  const { toggleAvailability, isTogglingAvailability } = useRiderMutation();
  const { logout, isLoggingOut } = useAuthMutation();

  const [showAvailModal, setShowAvailModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isActive = riderProfile?.status === "ACTIVE";

  // ── Profile helpers ──────────────────────────────────────────────────────────
  const user = riderProfile?.user;
  const firstName = user?.firstName || "";
  const lastName = user?.lastName || "";
  const email = user?.email || "";
  const avatarUrl = user?.avatarUrl || "";

  const gps = GPS_DOT[gpsStatus];

  const getInitials = () => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    if (firstName) return firstName[0].toUpperCase();
    if (email) return email[0].toUpperCase();
    return "?";
  };

  const displayName =
    firstName && lastName
      ? `${firstName} ${lastName}`
      : firstName || email?.split("@")[0] || "Rider";

  // ── Close dropdown on outside click ──────────────────────────────────────────
  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-zinc-100 flex items-center justify-between px-4 lg:px-5">
        {/* Left */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 transition-colors rounded-[3px]"
          >
            <Menu size={17} />
          </button>
          <h1 className="text-sm font-semibold text-zinc-800 truncate">
            {pageTitle}
          </h1>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2.5">
          {/* Availability toggle */}
          <button
            onClick={() => setShowAvailModal(true)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors border ${
              isActive
                ? "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100"
                : "bg-zinc-100 text-zinc-500 border-zinc-200 hover:bg-zinc-200"
            }`}
            title={
              isActive
                ? "Active — tap to go inactive"
                : "Inactive — tap to go active"
            }
          >
            {isActive ? <Power size={11} /> : <PowerOff size={11} />}
            <span className="hidden sm:inline">
              {isActive ? "Active" : "Inactive"}
            </span>
          </button>

          <NotificationDropdown href="/rider/dashboard/notifications" />

          {/* Profile Avatar / Dropdown Trigger */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-lg hover:bg-zinc-50 transition-colors group"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 bg-zinc-900 rounded-full flex items-center justify-center shrink-0">
                  <span className="text-[11px] font-bold text-white">
                    {getInitials()}
                  </span>
                </div>
              )}
              {/* <span className="hidden sm:block text-xs font-medium text-zinc-700 max-w-[100px] truncate">
                {displayName}
              </span> */}
              <ChevronDown
                size={12}
                className={`text-zinc-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {/* Dropdown */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.12 }}
                  className="absolute top-full right-0 mt-1.5 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg overflow-hidden z-50"
                >
                  {/* User info card */}
                  <div className="px-4 py-3 border-b border-zinc-100">
                    <div className="flex items-center gap-3">
                      {avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarUrl}
                          alt={displayName}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 bg-zinc-900 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-white">
                            {getInitials()}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-800 truncate">
                          {displayName}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {email || "Rider"}
                        </p>
                      </div>
                    </div>
                    {riderProfile?.vehiclePlate && (
                      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-zinc-400">
                        <Bike size={10} />
                        <span>{riderProfile.vehiclePlate}</span>
                        {riderProfile.vehicleModel && (
                          <span>· {riderProfile.vehicleModel}</span>
                        )}
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-zinc-400">
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full ${gps.color} shrink-0`}
                      />
                      <span>{gps.label}</span>
                    </div>
                  </div>

                  {/* Navigation links */}
                  <div className="py-1">
                    {DROPDOWN_LINKS.map((link) => (
                      <button
                        key={link.href}
                        onClick={() => {
                          setDropdownOpen(false);
                          router.push(link.href);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-zinc-800 transition-colors text-left"
                      >
                        <link.icon
                          size={14}
                          className="text-zinc-400 shrink-0"
                        />
                        {link.label}
                      </button>
                    ))}
                  </div>

                  {/* Divider */}
                  <div className="h-px bg-zinc-100 mx-2" />

                  {/* Logout */}
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        setShowLogoutModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-red-600 hover:bg-red-50 transition-colors text-left"
                    >
                      <LogOut size={14} className="text-red-400 shrink-0" />
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Modals */}
      <AvailabilityToggleModal
        open={showAvailModal}
        onClose={() => setShowAvailModal(false)}
        onConfirm={() => {
          toggleAvailability();
          setShowAvailModal(false);
        }}
        currentStatus={riderProfile?.status ?? "INACTIVE"}
        isPending={isTogglingAvailability}
      />

      <LogoutConfirmModal
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={() => logout()}
        isPending={isLoggingOut}
      />
    </>
  );
}
