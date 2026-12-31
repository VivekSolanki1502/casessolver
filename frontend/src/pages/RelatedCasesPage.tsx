import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, GitBranch, Lock } from 'lucide-react';
import { caseService } from '../services/caseService';
import { legalResearchService, ConnectedCasesResponse } from '../services/legalResearchService';
import { Case } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const RelatedCasesPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [connections, setConnections] = useState<ConnectedCasesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const caseList = await caseService.getCases();
        setCases(caseList);
        if (caseList.length > 0) setSelectedCaseId(caseList[0].id);
        else setLoading(false);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Failed to fetch case records.');
        setLoading(false);
      }
    };
    void fetchCases();
  }, []);

  const fetchConnections = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      setConnections(await legalResearchService.getConnectedCases(caseId));
    } catch (reason) {
      setConnections(null);
      setError(reason instanceof Error ? reason.message : 'Failed to fetch related-case records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) void fetchConnections(selectedCaseId);
  }, [selectedCaseId]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><GitBranch className="h-4 w-4" /> Case connections</p>
          <h1 className="nf-page-title mt-2">Related matters</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Review possible relationships and duplicate-filing indicators among case records visible to this system. Matches are leads for human review, not findings.
          </p>
        </div>
        <label className="min-w-0 md:w-[360px]">
          <span className="mb-1 block text-xs font-semibold text-[#637178]">Compare from case</span>
          <select
            value={selectedCaseId}
            onChange={(event) => setSelectedCaseId(event.target.value)}
            className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm"
          >
            {cases.map((caseItem) => <option key={caseItem.id} value={caseItem.id}>{caseItem.case_number} · {caseItem.title}</option>)}
          </select>
        </label>
      </header>

      {error && <ErrorMessage message={error} onRetry={() => { void fetchConnections(selectedCaseId); }} />}

      {loading ? (
        <LoadingSpinner message="Loading related-case records…" size="lg" />
      ) : connections ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-y border-[#dedfd9] bg-[#fffefa] px-5 py-4">
            <div>
              <span className="nf-kicker">Selected case</span>
              <h2 className="mt-1 font-mono text-xl font-semibold text-[#19343d]">{connections.target_case_number}</h2>
              <p className="mt-1 text-sm text-[#637178]">{connections.total_connected_cases} possible related records</p>
            </div>
            <p className="text-sm text-[#637178]"><strong className="text-[#19343d]">{connections.duplicate_filings_flagged}</strong> potential duplicate flags</p>
          </div>

          <section aria-label="Related case records" className="divide-y divide-[#dedfd9] border-b border-[#dedfd9]">
            {connections.connected_cases.map((item) => (
              <article key={item.related_case_id} className="space-y-4 bg-[#fffefa] px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#718087]">{item.case_number}</p>
                    <h3 className="mt-1 font-semibold text-[#19343d]">{item.title}</h3>
                  </div>
                  {item.is_possible_duplicate && (
                    <span className="inline-flex items-center gap-1.5 border border-[#e7c8c5] bg-[#fcf3f2] px-2 py-1 text-xs font-semibold text-[#8e423e]">
                      <AlertTriangle className="h-3.5 w-3.5" /> Potential duplicate filing
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#718087]">Possible connection basis</h4>
                  {item.connection_reasons.map((reason, index) => <p key={`${item.related_case_id}-${index}`} className="text-sm text-[#52656c]">{reason}</p>)}
                </div>

                {item.access_restricted && (
                  <div className="flex items-start gap-2 border-l-2 border-[#aebbc0] bg-[#f5f6f3] p-3 text-xs leading-5 text-[#637178]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#718087]" />
                    <span>Access to this related matter is restricted. Its pleadings and confidential exhibits are not available in this view.</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e7e1] pt-3">
                  <p className="flex items-start gap-1.5 text-sm leading-5 text-[#76552b]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9a682b]" />
                    <span>{item.action_advisory}</span>
                  </p>
                  {!item.access_restricted && (
                    <Link to={`/cases/${item.related_case_id}`} className="shrink-0 text-xs font-semibold text-[#1d5c55] hover:underline">
                      Open permitted record →
                    </Link>
                  )}
                </div>
              </article>
            ))}
            {connections.connected_cases.length === 0 && (
              <p className="bg-[#fffefa] px-6 py-10 text-center text-sm text-[#718087]">No possible related records were returned for this case.</p>
            )}
          </section>

          <p className="border-l-2 border-[#c28a3a] bg-[#f7f0e5] px-4 py-3 text-xs leading-5 text-[#76552b]">
            <strong>Review note:</strong> {connections.disclaimer}
          </p>
        </div>
      ) : !error ? (
        <p className="border-y border-[#dedfd9] bg-[#fffefa] px-6 py-10 text-center text-sm text-[#718087]">No case records are available.</p>
      ) : null}
    </div>
  );
};
