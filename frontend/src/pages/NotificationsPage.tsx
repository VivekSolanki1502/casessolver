import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, Clock, AlertCircle, RefreshCw, Send, Eye, X } from 'lucide-react';
import { emailService, EmailSettings } from '../services/emailService';
import { NotificationItem } from '../types';
import { EmailStatus } from '../components/notifications/EmailStatus';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [previewNotif, setPreviewNotif] = useState<NotificationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmailData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [nList, sData] = await Promise.all([
        emailService.getNotifications(),
        emailService.getEmailSettings().catch(() => null),
      ]);
      setNotifications(nList);
      setSettings(sData);
    } catch (err: any) {
      setError(err.message || 'Failed to load email notification logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmailData();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold mb-2 border border-sky-200">
            <Mail className="w-3.5 h-3.5" />
            <span>Transactional Legal Notification Engine</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Email Notifications & Outbox Log
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Real transactional alerts dispatched upon filing, evidence submission, responses, and judicial orders with delivery status tracking and idempotency controls.
          </p>
        </div>

        <button
          onClick={fetchEmailData}
          className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Outbox
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchEmailData} />}

      {/* Provider Configuration Widget (Admin / Court Staff) */}
      {settings && <EmailStatus settings={settings} onRefresh={fetchEmailData} />}

      {/* Notifications Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900">
            Dispatched Judicial Notifications ({notifications.length})
          </h3>
          <span className="text-xs text-slate-400">
            Idempotency controlled &bull; Traceable delivery receipts
          </span>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading outbox records..." size="md" />
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="p-4 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{n.subject}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        n.delivery_status === 'delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : n.delivery_status === 'sent'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {n.delivery_status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-slate-500 text-[11px]">
                    <span>Recipient: <strong className="text-slate-700">{n.recipient_email}</strong></span>
                    <span>&bull;</span>
                    <span>Event: <strong className="capitalize">{n.event_type.replace('_', ' ')}</strong></span>
                    <span>&bull;</span>
                    <span>Dispatched: {new Date(n.sent_at || n.created_at).toLocaleString()}</span>
                  </div>

                  {n.error_message && (
                    <div className="text-[11px] text-amber-700 pt-0.5">
                      Delivery Note: {n.error_message}
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  <button
                    onClick={() => setPreviewNotif(n)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" /> Preview Rendered Email
                  </button>
                </div>
              </div>
            ))}

            {notifications.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-xs">
                No notification events recorded in the outbox.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rendered Email Preview Modal */}
      {previewNotif && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-sm text-slate-900">{previewNotif.subject}</h3>
                <span className="text-xs text-slate-500">To: {previewNotif.recipient_email}</span>
              </div>
              <button
                onClick={() => setPreviewNotif(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div
                dangerouslySetInnerHTML={{ __html: previewNotif.body_html }}
                className="border border-slate-200 rounded-lg overflow-hidden shadow-xs"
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
