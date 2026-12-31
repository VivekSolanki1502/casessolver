import React, { useState, useEffect } from 'react';
import { FileCheck2, CheckCircle2, AlertTriangle, AlertOctagon, ShieldCheck } from 'lucide-react';
import { caseService } from '../services/caseService';
import { aiService, ReadinessResponse } from '../services/aiService';
import { Case } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const CaseReadinessPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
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

  const fetchReadiness = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await aiService.getReadiness(caseId);
      setReadiness(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load case readiness check.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) {
      fetchReadiness(selectedCaseId);
    }
  }, [selectedCaseId]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-2 border border-emerald-200">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Automated Registry Scrutiny Guard</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Case Readiness & Scrutiny Checker
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Audit prerequisite procedural filings: certified Vakalatnama, Section 12A mediation compliance, and Section 65B electronic evidence certificates.
          </p>
        </div>

        {/* Case selector dropdown */}
        <select
          value={selectedCaseId}
          onChange={(e) => setSelectedCaseId(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.case_number} &bull; {c.title.slice(0, 35)}...
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchReadiness(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Evaluating procedural prerequisites..." size="lg" />
      ) : readiness ? (
        <div className="space-y-6">
          
          {/* Readiness Score Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Composite Scrutiny Compliance Index
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                Docket Status: <span className="text-emerald-700">{readiness.procedural_status}</span>
              </h2>
              <p className="text-xs text-slate-500">
                {readiness.passed_checks} of {readiness.total_checks} mandatory procedural checkpoints verified
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-4xl font-black text-emerald-600 bg-emerald-50 px-5 py-3 rounded-2xl border border-emerald-200">
                  {readiness.readiness_score}%
                </div>
                <span className="text-[11px] font-semibold text-slate-500 mt-1 block">
                  Readiness Score
                </span>
              </div>
            </div>
          </div>

          {/* Checklist */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
              Procedural Checkpoints & Deficiencies
            </h3>

            <div className="space-y-3">
              {readiness.checklist.map((chk) => (
                <div
                  key={chk.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
                    chk.status === 'passed'
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : chk.status === 'warning'
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-rose-50/40 border-rose-200'
                  }`}
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200">
                        {chk.id}
                      </span>
                      <span className="font-bold text-sm text-slate-900">{chk.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white text-slate-700 border font-semibold">
                        {chk.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">{chk.reason}</p>

                    {chk.action_required && (
                      <div className="text-rose-700 font-semibold pt-1">
                        Deficiency Action: {chk.action_required}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 font-bold uppercase text-[11px]">
                    {chk.status === 'passed' ? (
                      <span className="text-emerald-700 flex items-center gap-1 bg-emerald-100/60 px-3 py-1 rounded-full">
                        <CheckCircle2 className="w-4 h-4" /> Passed
                      </span>
                    ) : chk.status === 'warning' ? (
                      <span className="text-amber-700 flex items-center gap-1 bg-amber-100/60 px-3 py-1 rounded-full">
                        <AlertTriangle className="w-4 h-4" /> Scrutiny Flag
                      </span>
                    ) : (
                      <span className="text-rose-700 flex items-center gap-1 bg-rose-100/60 px-3 py-1 rounded-full">
                        <AlertOctagon className="w-4 h-4" /> Missing Filing
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed">
            <strong>Platform Disclaimer:</strong> {readiness.disclaimer}
          </div>

        </div>
      ) : null}

    </div>
  );
};
