import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { NotificationItem } from '../../types';

interface Props {
  notifications: NotificationItem[];
}

export const NotificationsPanel: React.FC<Props> = ({ notifications }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Email Outbox & Notifications</h3>
          <p className="text-xs text-slate-500">Real transactional notifications dispatched across cases</p>
        </div>
        <Link
          to="/notifications"
          className="text-xs font-semibold text-sky-600 hover:text-sky-700"
        >
          Outbox Logs
        </Link>
      </div>

      <div className="space-y-3">
        {notifications.slice(0, 5).map((n) => (
          <div key={n.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/70 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800 truncate">{n.subject}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase ${
                  n.delivery_status === 'delivered'
                    ? 'bg-emerald-100 text-emerald-800'
                    : n.delivery_status === 'sent'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {n.delivery_status}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span className="truncate">To: {n.recipient_email}</span>
              <span>{new Date(n.sent_at || n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
        ))}

        {notifications.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-400">
            No notification events queued in outbox.
          </div>
        )}
      </div>
    </div>
  );
};
