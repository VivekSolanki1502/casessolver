import React, { useState, useEffect } from 'react';
import { GitBranch, ShieldCheck, AlertTriangle, Building2, User, Lock } from 'lucide-react';
import { caseService } from '../services/caseService';
import { legalResearchService, ConnectedCasesResponse } from '../services/legalResearchService';
import { Case } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const RelatedCasesPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [connections, setConnections] = useState<ConnectedCasesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const cList = await caseService.getCases();
        setCases(cList);
        if (cList.length > 0) {
          setSelectedCaseId(cList[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch cases.');
      }
    };
    fetchCases();
  }, []);

  const fetchConnections = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await legalResearchService.getConnectedCases(caseId);
      setConnections(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch connected cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) {
      fetchConnections(selectedCaseId);
    }
  }, [selectedCaseId]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold mb-2 border border-amber-200">
            <GitBranch className="w-3.5 h-3.5" />
            <span>Registry Intelligence Network</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Case Connection Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Detects common litigants, corporate entities, and potential duplicate filings across court divisions while strictly enforcing cross-case privacy.
          </p>
        </div>

        {/* Case selector dropdown */}
        <select
          value={selectedCaseId}
          onChange={(e) => setSelectedCaseId(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.case_number} &bull; {c.title.slice(0, 35)}...
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchConnections(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Scanning court registry indices..." size="lg" />
      ) : connections ? (
        <div className="space-y-6">
          
          {/* Summary Metric */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Target Reference Docket
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                {connections.target_case_number}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Discovered {connections.total_connected_cases} related matters across system records
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
                Duplicate Filings Flagged: {connections.duplicate_filings_flagged}
              </span>
            </div>
          </div>

          {/* Connected Cases List */}
          <div className="space-y-4">
            {connections.connected_cases.map((cc) => (
              <div
                key={cc.related_case_id}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                      {cc.case_number}
                    </span>
                    <h3 className="font-bold text-base text-slate-900">{cc.title}</h3>
                  </div>

                  {cc.is_possible_duplicate && (
                    <span className="text-xs font-bold bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full uppercase flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> High Duplicate Probability
                    </span>
                  )}
                </div>

                {/* Connection Reasons */}
                <div className="space-y-2 text-xs">
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                    Basis of Relatedness Discovery:
                  </h4>
                  {cc.connection_reasons.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                      <span>{r}</span>
                    </div>
                  ))}
                </div>

                {/* Privacy Badge */}
                {cc.access_restricted && (
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Pleadings and confidential exhibits in this related matter are protected by role-based access control.
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{cc.action_advisory}</span>
                </div>
              </div>
            ))}

            {connections.connected_cases.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-sm">
                No connected matters or duplicate filings detected in court registry.
              </div>
            )}
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed">
            <strong>Advisory Guardrail:</strong> {connections.disclaimer}
          </div>

        </div>
      ) : null}

    </div>
  );
};
