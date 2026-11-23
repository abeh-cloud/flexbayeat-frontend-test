// src/features/Notification/components/ChannelDiagnosticsCard.tsx
"use client";

import React, { useState } from "react";
import { MessageSquare, Mail, Radio, Loader2, Send, CheckCircle2 } from "lucide-react";
import { useNotificationMutations } from "../hooks/useNotificationQueries";

export function ChannelDiagnosticsCard() {
  const { sendTestWhatsApp, sendTestEmail, sendTestAll } = useNotificationMutations();

  // WhatsApp form state
  const [waPhone, setWaPhone] = useState("");
  const [waMessage, setWaMessage] = useState("");

  // Email form state
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waPhone.trim()) return;
    sendTestWhatsApp.mutate(
      {
        phone: waPhone.trim(),
        message: waMessage.trim() || undefined,
      },
      {
        onSuccess: () => {
          setWaMessage("");
        },
      },
    );
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo.trim()) return;
    sendTestEmail.mutate(
      {
        email: emailTo.trim(),
        subject: emailSubject.trim() || undefined,
        message: emailMessage.trim() || undefined,
      },
      {
        onSuccess: () => {
          setEmailMessage("");
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <h2 className="text-base font-bold text-zinc-900">Channel Delivery Diagnostics</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Send live test payloads through the production notification gateways (WhatsApp, AWS SES, and Socket.io).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. WhatsApp Direct Test */}
        <div className="bg-white border border-zinc-200 rounded-[2px] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="w-8 h-8 rounded-[2px] bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <MessageSquare size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">WhatsApp Gateway</h3>
                <p className="text-[11px] text-zinc-400">Automatic SMS fallback enabled</p>
              </div>
            </div>

            <form onSubmit={handleWhatsAppSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Recipient Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="+237690000000 or 690000000"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-[2px] focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Test Message (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Hello! This is a test message from Flexbay Eat."
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-[2px] focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendTestWhatsApp.isPending || !waPhone.trim()}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-xs font-bold uppercase tracking-widest rounded-[2px] transition-colors"
              >
                {sendTestWhatsApp.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Dispathing WhatsApp...
                  </>
                ) : (
                  <>
                    <Send size={13} /> Send WhatsApp Test
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
            <span>Route: POST /notification/test-whatsapp</span>
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 size={12} /> Live
            </span>
          </div>
        </div>

        {/* 2. AWS SES Email Direct Test */}
        <div className="bg-white border border-zinc-200 rounded-[2px] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="w-8 h-8 rounded-[2px] bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
                <Mail size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">AWS SES Email Gateway</h3>
                <p className="text-[11px] text-zinc-400">Direct SMTP transactional dispatch</p>
              </div>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Recipient Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@example.com"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-[2px] focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Subject Line (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Flexbay Eat - Test Email Notification"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-[2px] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Message Body (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Hello! This is a test email notification from Flexbay Eat."
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-[2px] focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendTestEmail.isPending || !emailTo.trim()}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold uppercase tracking-widest rounded-[2px] transition-colors"
              >
                {sendTestEmail.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Dispatching SES Email...
                  </>
                ) : (
                  <>
                    <Send size={13} /> Send SES Email Test
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
            <span>Route: POST /notification/test-email</span>
            <span className="text-blue-600 font-semibold flex items-center gap-1">
              <CheckCircle2 size={12} /> Live
            </span>
          </div>
        </div>
      </div>

      {/* 3. In-App Broadcast Gateway */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-[2px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[2px] bg-amber-100 text-amber-700 flex items-center justify-center border border-amber-200">
            <Radio size={16} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
              Real-time In-App Socket Test
            </h4>
            <p className="text-xs text-zinc-500">
              Broadcasts a system diagnostic ping to all active web and mobile client sessions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => sendTestAll.mutate()}
          disabled={sendTestAll.isPending}
          className="shrink-0 flex items-center justify-center gap-1.5 px-4 py-2 border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-bold uppercase tracking-widest rounded-[2px] transition-colors disabled:opacity-40"
        >
          {sendTestAll.isPending ? (
            <>
              <Loader2 size={12} className="animate-spin" /> Broadcasting...
            </>
          ) : (
            <>
              <Radio size={12} /> Dispatch Broadcast
            </>
          )}
        </button>
      </div>
    </div>
  );
}
