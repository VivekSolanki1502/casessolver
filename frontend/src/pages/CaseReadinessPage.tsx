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
        else setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch cases.');
        setLoading(false);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load case readiness check.');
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
    <div className="space-y-8">
      
      {/* Header */}
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><FileCheck2 className="h-4 w-4" /> Registry checklist</p>
          <h1 className="nf-page-title mt-2">Case readiness</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Review the procedural checkpoints returned for a case. This assessment is advisory and does not replace registry scrutiny or a judicial decision.
          </p>
        </div>

        <label className="min-w-0 md:w-[360px]">
          <span className="mb-1 block text-xs font-semibold text-[#637178]">Select a case</span>
          <select value={selectedCaseId} onChange={(e) => setSelectedCaseId(e.target.value)} className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm">
            {cases.map((c) => <option key={c.id} value={c.id}>{c.case_number} · {c.title}</option>)}
          </select>
        </label>
      </header>

      {error && <ErrorMessage message={error} onRetry={() => fetchReadiness(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Evaluating procedural prerequisites..." size="lg" />
      ) : readiness ? (
        <div className="space-y-6">
          
          {/* Readiness Score Card */}
          <div className="flex flex-wrap items-end justify-between gap-5 border-y border-[#dedfd9] bg-[#fffefa] px-5 py-4">
            <div>
              <span className="nf-kicker">Procedural status</span>
              <h2 className="mt-1 font-editorial text-2xl text-[#19343d]">{readiness.procedural_status}</h2>
              <p className="mt-1 text-sm text-[#637178]">{readiness.passed_checks} of {readiness.total_checks} checkpoints passed</p>
            </div>
            <p className="text-sm text-[#637178]">Readiness score <strong className="ml-1 font-editorial text-3xl font-medium text-[#19343d]">{readiness.readiness_score}%</strong></p>
          </div>

          {/* Checklist */}
          <div>
            <h3 className="font-editorial text-2xl text-[#19343d]">Procedural checkpoints</h3>

            <div className="mt-2 divide-y divide-[#dedfd9] border-y border-[#dedfd9] bg-[#fffefa] px-4 sm:px-5">
              {readiness.checklist.map((chk) => (
                <div
                  key={chk.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-[#19343d]">{chk.title}</span>
                      <span className="font-mono text-xs text-[#718087]">{chk.id}</span>
                      <span className="text-xs text-[#718087]">{chk.category}</span>
                    </div>

                    <p className="text-sm leading-5 text-[#637178]">{chk.reason}</p>

                    {chk.action_required && (
                      <div className="pt-1 text-sm font-semibold text-[#934a45]">
                        Action required: {chk.action_required}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-xs font-semibold">
                    {chk.status === 'passed' ? (
                      <span className="flex items-center gap-1.5 text-[#456c56]">
                        <CheckCircle2 className="h-4 w-4" /> Passed
                      </span>
                    ) : chk.status === 'warning' ? (
                      <span className="flex items-center gap-1.5 text-[#9a682b]">
                        <AlertTriangle className="h-4 w-4" /> Review
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[#a14e49]">
                        <AlertOctagon className="h-4 w-4" /> Deficiency
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-l-2 border-[#aebbc0] bg-[#f5f6f3] px-4 py-3 text-xs leading-relaxed text-[#637178]">
            <strong>Platform Disclaimer:</strong> {readiness.disclaimer}
          </div>

        </div>
      ) : !loading && !error ? (
        <p className="border-y border-[#dedfd9] bg-[#fffefa] px-6 py-10 text-center text-sm text-[#718087]">No case records are available.</p>
      ) : null}

    </div>
  );
};
