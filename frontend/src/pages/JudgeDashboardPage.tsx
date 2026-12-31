import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gavel } from 'lucide-react';
import { caseService } from '../services/caseService';
import { Case } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const JudgeDashboardPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCases = async () => {
    setLoading(true);
    setError(null);
    try {
      setCases(await caseService.getCases());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the judicial docket.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCases();
  }, []);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><Gavel className="h-4 w-4" /> Judicial workspace</p>
          <h1 className="nf-page-title mt-2">Cause list</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Examine each docket, both parties’ submissions, and the evidence record. Advisory analysis is separate from the judge-authored order.
          </p>
        </div>
        <p className="text-sm text-[#637178]"><strong className="text-xl text-[#19343d]">{cases.length}</strong> matters available</p>
      </header>

      {error && <ErrorMessage message={error} onRetry={() => { void fetchCases(); }} />}

      <section aria-labelledby="cause-list-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="cause-list-heading" className="font-editorial text-2xl text-[#19343d]">Matters for review</h2>
          <span className="text-xs text-[#718087]">Records visible to this judicial account</span>
        </div>
        <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
          {loading ? (
            <div className="p-10"><LoadingSpinner message="Loading judicial docket…" size="md" /></div>
          ) : cases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="nf-table min-w-[720px]">
                <thead>
                  <tr><th scope="col">Matter</th><th scope="col">Court / filed</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Open docket</span></th></tr>
                </thead>
                <tbody>
                  {cases.map((caseItem) => (
                    <tr key={caseItem.id}>
                      <td>
                        <span className="font-mono text-xs text-[#718087]">{caseItem.case_number}</span>
                        <Link to={`/cases/${caseItem.id}`} className="mt-1 block font-semibold text-[#19343d] hover:text-[#1d5c55]">{caseItem.title}</Link>
                        <p className="mt-1 max-w-xl text-xs leading-5 text-[#718087]">{caseItem.description}</p>
                      </td>
                      <td>
                        <span className="block">{caseItem.court_name}</span>
                        <span className="mt-1 block text-xs text-[#718087]">Filed {new Date(caseItem.filing_date).toLocaleDateString()}</span>
                      </td>
                      <td><CaseStatusBadge status={caseItem.procedural_status} /></td>
                      <td>
                        <Link to={`/cases/${caseItem.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#cfd5d0] px-3 text-xs font-semibold text-[#1d5c55] hover:bg-[#e8efeb]">
                          Review docket <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-6 py-12 text-center text-sm text-[#718087]">No matters are currently available to this account.</p>
          )}
        </div>
      </section>
    </div>
  );
};
