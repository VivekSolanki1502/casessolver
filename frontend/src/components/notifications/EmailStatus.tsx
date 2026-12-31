import React, { useState } from 'react';
import { Mail, CheckCircle2, AlertTriangle, Send, ShieldCheck } from 'lucide-react';
import { emailService, EmailSettings } from '../../services/emailService';

interface Props {
  settings: EmailSettings | null;
  onRefresh?: () => void;
}

export const EmailStatus: React.FC<Props> = ({ settings, onRefresh }) => {
  const [testEmail, setTestEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ text: string; tone: 'success' | 'warning' | 'error' } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail) return;

    setSending(true);
    setResult(null);
    setError(null);

    try {
      const resp = await emailService.sendTestEmail(testEmail);
      if (resp.delivery_status === 'delivered') {
        setResult({
          tone: 'success',
          text: `Test email delivered via SMTP (ID: ${resp.notification_id}).`,
        });
      } else if (resp.delivery_status === 'test_mode') {
        setResult({
          tone: 'warning',
          text: `Recorded in local test inbox ONLY — NOT sent externally (status: test_mode, ID: ${resp.notification_id}).`,
        });
      } else {
        setResult({
          tone: 'error',
          text: `Test email failed (status: ${resp.delivery_status}). ${resp.error_message || ''}`,
        });
      }
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to process test notification.');
    } finally {
      setSending(false);
    }
  };

  if (!settings) return null;

  const isLiveConfigured = settings.status === 'SMTP Configured';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-sky-600" />
          <h3 className="font-bold text-base text-slate-900">Email Provider Configuration &amp; Status</h3>
        </div>
        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isLiveConfigured
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {isLiveConfigured ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span>{settings.status}</span>
        </div>
      </div>

      {/* Provider Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">Active Backend Provider</span>
          <span className="font-bold text-slate-800 text-sm capitalize">{settings.provider}</span>
          <span className="text-[11px] text-slate-400 block mt-1">Configured via backend env</span>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">SMTP Relay</span>
          <span className="font-bold text-slate-800 text-sm">
            {settings.smtp_host ? `${settings.smtp_host}:${settings.smtp_port}` : 'Not configured'}
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">
            User: {settings.smtp_user_masked || '(Not set)'}
          </span>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">Sender Identity</span>
          <span className="font-bold text-slate-800 text-sm truncate block">{settings.from_email}</span>
          <span className="text-[11px] text-slate-400 block mt-1">{settings.from_name}</span>
        </div>
      </div>

      {/* Dispatch Test Notification Form */}
      <div className="p-4 bg-sky-50/60 rounded-xl border border-sky-100">
        <h4 className="font-bold text-xs text-sky-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-sky-600" /> Dispatch Test Email
        </h4>
        <p className="text-xs text-sky-800/80 mb-3">
          Trigger a test notification to verify provider status, template formatting, and honest delivery reporting.
        </p>

        {result && (
          <div
            className={`mb-3 p-2.5 rounded-lg text-xs font-medium ${
              result.tone === 'success'
                ? 'bg-emerald-100 text-emerald-800'
                : result.tone === 'warning'
                ? 'bg-amber-100 text-amber-900'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {result.text}
          </div>
        )}
        {error && (
          <div className="mb-3 bg-rose-100 text-rose-800 p-2.5 rounded-lg text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSendTest} className="flex gap-2">
          <input
            type="email"
            required
            placeholder="Enter test recipient email address"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs rounded-lg transition disabled:opacity-50 flex items-center gap-1.5 shrink-0"
          >
            {sending ? 'Sending...' : 'Send Test'}
          </button>
        </form>
      </div>

      <div className="text-[11px] text-slate-500 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
        <span>
          SMTP passwords and API credentials reside only in backend environment variables and are never sent to the browser.
        </span>
      </div>
    </div>
  );
};
