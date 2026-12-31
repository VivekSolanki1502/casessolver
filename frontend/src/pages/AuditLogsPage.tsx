import React, { useState, useEffect } from 'react';
import { ShieldAlert, RefreshCw, Filter } from 'lucide-react';
import { apiRequest } from '../services/api';
import { AuditLogItem } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const query = actionFilter ? `?action=${actionFilter}` : '';
      const data = await apiRequest<AuditLogItem[]>(`/audit-logs${query}`);
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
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
      <header className="flex flex-col gap-4 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Operational records</p>
          <h1 className="nf-page-title mt-2">Audit history</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Review application records for case activity, evidence submissions, lawyer verification, and judicial orders. These records are not represented as tamper-proof evidence.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { void fetchLogs(); }}
          className="nf-button-secondary shrink-0"
        >
          <RefreshCw className="h-4 w-4" /> Refresh records
        </button>
      </header>

      {error && <ErrorMessage message={error} onRetry={fetchLogs} />}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dedfd9] py-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <label htmlFor="audit-action-filter" className="sr-only">Filter audit records by action</label>
          <select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="min-h-10 rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm"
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
          {logs.length} records in this view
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
                      {log.user_email || 'No user account recorded'}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-500 px-1.5 py-0.5 rounded bg-slate-100">
                      {log.role || 'system'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Target: <strong className="text-slate-700">{log.resource_type}</strong>
                    {log.resource_id && <> (ID: {log.resource_id.slice(0, 8)}…)</>}
                    {log.details_json && (
                      <span className="ml-2 font-mono text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        {log.details_json}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right text-[11px] text-slate-400 shrink-0">
                  <div>{new Date(log.timestamp).toLocaleString()}</div>
                  {log.ip_address && <div className="font-mono text-[10px]">IP: {log.ip_address}</div>}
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
