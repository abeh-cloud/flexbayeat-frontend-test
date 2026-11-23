'use client';

import React, { useState } from 'react';
import { Bell, Activity } from 'lucide-react';
import { NotificationPage } from '@/features/Notification/components/NotificationPage';
import { ChannelDiagnosticsCard } from '@/features/Notification/components/ChannelDiagnosticsCard';

export default function AdminNotificationsPage() {
  const [activeTab, setActiveTab] = useState<'inbox' | 'diagnostics'>('inbox');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Notifications & Gateways</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Monitor real-time alerts and test live WhatsApp and SES Email delivery gateways
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors ${
              activeTab === 'inbox'
                ? 'bg-zinc-900 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Bell size={13} />
            Inbox & Log
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors ${
              activeTab === 'diagnostics'
                ? 'bg-amber-500 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Activity size={13} />
            Channel Diagnostics
          </button>
        </div>
      </div>

      {activeTab === 'inbox' ? (
        <NotificationPage preferencesHref="/admin/dashboard/notifications/preference" />
      ) : (
        <ChannelDiagnosticsCard />
      )}
    </div>
  );
}
