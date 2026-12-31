import React, { useState, useEffect } from 'react';
import { Mail, RefreshCw, Eye, X } from 'lucide-react';
import { emailService, EmailSettings } from '../services/emailService';
import { NotificationItem } from '../types';
import { EmailStatus } from '../components/notifications/EmailStatus';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [previewNotif, setPreviewNotif] = useState<NotificationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const canManageSettings = ['admin', 'court_staff'].includes(user?.role || '');

  const fetchEmailData = async () => {
    setLoading(true);
    setError(null);
    setSettingsError(null);
    const notificationResult = await emailService.getNotifications().then(
      (data) => ({ status: 'fulfilled' as const, data }),
      (reason: unknown) => ({ status: 'rejected' as const, reason }),
    );
    if (notificationResult.status === 'fulfilled') {
      setNotifications(notificationResult.data);
    } else {
      setNotifications([]);
      setError(notificationResult.reason instanceof Error ? notificationResult.reason.message : 'Failed to load notification records.');
    }

    if (canManageSettings) {
      try {
        setSettings(await emailService.getEmailSettings());
      } catch (reason) {
        setSettings(null);
        setSettingsError(reason instanceof Error ? reason.message : 'Failed to load email provider settings.');
      }
    } else {
      setSettings(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEmailData();
  }, []);

  const badgeClassForStatus = (status: string) => {
    if (status === 'delivered') return 'border border-[#c6d6cc] bg-[#f1f6f2] text-[#456c56]';
    if (status === 'test_mode') return 'border border-[#e7d2b4] bg-[#fbf5e9] text-[#875f28]';
    if (status === 'sent' || status === 'queued') return 'border border-[#cedbd4] bg-[#edf2f0] text-[#365b55]';
    return 'border border-[#e7c8c5] bg-[#fcf3f2] text-[#8e423e]';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><Mail className="h-4 w-4" /> Case communications</p>
          <h1 className="nf-page-title mt-2">Notifications</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Review notification records available to this account. Informational emails are not formal legal service.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { void fetchEmailData(); }}
          className="nf-button-secondary shrink-0"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </header>

      {error && <ErrorMessage message={error} onRetry={fetchEmailData} />}

      {settings && <EmailStatus settings={settings} onRefresh={fetchEmailData} />}
      {settingsError && <p role="alert" className="text-sm text-rose-700">Email provider settings could not be loaded: {settingsError}</p>}

      {/* Notifications Table */}
      <section aria-labelledby="notification-records-heading">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="notification-records-heading" className="font-editorial text-2xl text-[#19343d]">Notification history</h2>
          <span className="text-sm text-[#718087]">{notifications.length} records</span>
        </div>
        <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
          {loading ? (
            <div className="p-8"><LoadingSpinner message="Loading notification records…" size="md" /></div>
          ) : notifications.length > 0 ? (
            <ul className="divide-y divide-[#e7e7e1]">
            {notifications.map((n) => (
              <li key={n.id} className="flex flex-col justify-between gap-3 p-4 transition hover:bg-[#fafaf6] sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#19343d]">{n.subject}</h3>
                    <span className={`rounded px-2 py-1 text-[10px] font-bold uppercase ${badgeClassForStatus(n.delivery_status)}`}>
                      {n.delivery_status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#718087]">
                    <span>{n.recipient_email}</span>
                    <span className="capitalize">{n.event_type.replace(/_/g, ' ')}</span>
                    <time dateTime={n.sent_at || n.created_at}>{new Date(n.sent_at || n.created_at).toLocaleString()}</time>
                  </div>

                  {n.error_message && (
                    <div className="pt-1 text-xs text-[#875f28]">
                      Delivery note: {n.error_message}
                    </div>
                  )}
                </div>

                <div className="shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setPreviewNotif(n)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#dedfd9] px-3 text-xs font-semibold text-[#52656c] transition hover:bg-[#f1f2ed]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview email
                  </button>
                </div>
              </li>
            ))}
            </ul>
          ) : <p className="px-6 py-12 text-center text-sm text-[#718087]">No notification records are available.</p>}
        </div>
      </section>

      {/* Sandboxed Email Preview Modal (prevents XSS) */}
      {previewNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343d]/55 p-3 sm:p-5">
          <div role="dialog" aria-modal="true" aria-labelledby="email-preview-title" className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 id="email-preview-title" className="font-bold text-sm text-slate-900">{previewNotif.subject}</h3>
                <span className="text-xs text-slate-500">To: {previewNotif.recipient_email}</span>
              </div>
              <button
                onClick={() => setPreviewNotif(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
                aria-label="Close email preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100 p-3 sm:p-4">
              <iframe
                title="Sandboxed Email Preview"
                sandbox=""
                srcDoc={previewNotif.body_html}
                className="h-[min(60vh,460px)] w-full rounded-md border border-slate-200 bg-white"
              />
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setPreviewNotif(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
