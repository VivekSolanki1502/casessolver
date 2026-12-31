import React, { useState, useEffect } from 'react';
import { ShieldAlert, Search, RefreshCw, Filter, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { AuditLogItem } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const query = actionFilter ? `?action=${actionFilter}` : '';
      const data = await apiRequest<AuditLogItem[]>(`/audit-logs${query}`);
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-bold mb-2 border border-slate-200">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-600" />
            <span>Immutable Compliance Trail</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            System Audit & Compliance Log
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Forensic audit record capturing case views, evidence submissions, Bar Council authorizations, and judicial order pronouncements.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Trail
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            <option value="">All Forensic Actions</option>
            <option value="VIEW_CASE">VIEW_CASE</option>
            <option value="CREATE_CASE">CREATE_CASE</option>
            <option value="UPLOAD_DOCUMENT">UPLOAD_DOCUMENT</option>
            <option value="SUBMIT_EVIDENCE">SUBMIT_EVIDENCE</option>
            <option value="RECORD_JUDICIAL_ORDER">RECORD_JUDICIAL_ORDER</option>
            <option value="VERIFY_LAWYER_BAR">VERIFY_LAWYER_BAR</option>
          </select>
        </div>

        <span className="text-xs text-slate-400 font-medium">
          Total {logs.length} logged events
        </span>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner message="Querying forensic security ledger..." size="md" />
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-50/70 transition flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {log.action}
                    </span>
                    <span className="font-semibold text-slate-800">
                      by {log.user_email || 'System Daemon'}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-500 px-1.5 py-0.5 rounded bg-slate-100">
                      {log.role || 'system'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Target: <strong className="text-slate-700">{log.resource_type}</strong> (ID: {log.resource_id?.slice(0, 8)}...)
                    {log.details_json && (
                      <span className="ml-2 font-mono text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        {log.details_json}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right text-[11px] text-slate-400 shrink-0">
                  <div>{new Date(log.timestamp).toLocaleString()}</div>
                  <div className="font-mono text-[10px]">IP: {log.ip_address}</div>
                </div>
              </div>
            ))}

            {logs.length === 0 && (
              <div className="p-12 text-center text-slate-400">
                No audit log events recorded for this query.
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};
