import React, { useState } from 'react';
import { Mail, CheckCircle2, AlertTriangle, Send, ShieldCheck, Key } from 'lucide-react';
import { emailService, EmailSettings } from '../../services/emailService';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface Props {
  settings: EmailSettings | null;
  onRefresh?: () => void;
}

export const EmailStatus: React.FC<Props> = ({ settings, onRefresh }) => {
  const [testEmail, setTestEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail) return;

    setSending(true);
    setResult(null);
    setError(null);

    try {
      const resp = await emailService.sendTestEmail(testEmail);
      setResult(`Test email dispatched successfully! Status: ${resp.delivery_status} (ID: ${resp.notification_id})`);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch test notification.');
    } finally {
      setSending(false);
    }
  };

  if (!settings) return null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-sky-600" />
          <h3 className="font-bold text-base text-slate-900">Email Provider Configuration & Status</h3>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Provider Mode: {settings.status}</span>
        </div>
      </div>

      {/* Provider Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">Active Backend Service</span>
          <span className="font-bold text-slate-800 text-sm capitalize">{settings.provider}</span>
          <span className="text-[11px] text-slate-400 block mt-1">Configured in environment</span>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">Authenticated Relay</span>
          <span className="font-bold text-slate-800 text-sm">
            {settings.smtp_host || 'N/A'}:{settings.smtp_port}
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">
            User: {settings.smtp_user_masked || '(Test Mode Mock)'}
          </span>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <span className="text-slate-500 block mb-1">Verified Sender Identity</span>
          <span className="font-bold text-slate-800 text-sm truncate block">{settings.from_email}</span>
          <span className="text-[11px] text-slate-400 block mt-1">{settings.from_name}</span>
        </div>
      </div>

      {/* Dispatch Test Notification Form */}
      <div className="p-4 bg-sky-50/60 rounded-xl border border-sky-100">
        <h4 className="font-bold text-xs text-sky-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-sky-600" /> Dispatch Test Email Transmission
        </h4>
        <p className="text-xs text-sky-800/80 mb-3">
          Trigger a real email to verify deliverability, idempotency keys, and HTML template formatting.
        </p>

        {result && (
          <div className="mb-3 bg-emerald-100 text-emerald-800 p-2.5 rounded-lg text-xs font-medium">
            {result}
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
            placeholder="Enter test recipient email address (e.g. advocate@domain.com)"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs rounded-lg transition disabled:opacity-50 flex items-center gap-1.5 shrink-0"
          >
            {sending ? <LoadingSpinner size="sm" message="Sending..." /> : <>Send Test</>}
          </button>
        </form>
      </div>

      <div className="text-[11px] text-slate-500 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
        <span>
          <strong>Security Guarantee:</strong> Passwords and API credentials are kept in encrypted backend environment variables and never exposed to browser memory.
        </span>
      </div>
    </div>
  );
};
