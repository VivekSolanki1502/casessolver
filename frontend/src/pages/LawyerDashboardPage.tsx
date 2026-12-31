import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FilePlus2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { caseService } from '../services/caseService';
import { Case } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const LawyerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCases = async () => {
    setLoading(true);
    setError(null);
    try {
      setCases(await caseService.getCases());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assigned matters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCases();
  }, []);

  return (
    <div className="space-y-8">
      <header className="border-b border-[#dedfd9] pb-6">
        <p className="nf-kicker">Counsel workspace</p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="nf-page-title">Practice matters</h1>
            <p className="mt-2 text-sm text-[#637178]">
              {user?.full_name} · {user?.bar_registration_number || 'Bar registration not provided'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`inline-flex items-center gap-2 text-xs font-semibold ${user?.is_verified ? 'text-[#456c56]' : 'text-[#9a682b]'}`}>
              <span className={`h-2 w-2 rounded-full ${user?.is_verified ? 'bg-[#4d7259]' : 'bg-[#c28a3a]'}`} />
              {user?.is_verified ? 'Registry verified' : 'Verification pending'}
            </span>
            {user?.role === 'plaintiff_lawyer' && (
              <Link to="/create-case" className="nf-button-primary">
                <FilePlus2 className="h-4 w-4" /> Start a filing
              </Link>
            )}
          </div>
        </div>
      </header>

      <section aria-labelledby="assigned-matters-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div>
            <p className="nf-kicker">Representation</p>
            <h2 id="assigned-matters-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Assigned matters</h2>
          </div>
          <span className="text-sm text-[#637178]">{cases.length} matters</span>
        </div>
        {error && <ErrorMessage message={error} onRetry={() => { void fetchCases(); }} />}
        <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
          {loading ? (
            <div className="p-10"><LoadingSpinner message="Loading counsel matters…" size="md" /></div>
          ) : cases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="nf-table min-w-[700px]">
                <thead>
                  <tr><th scope="col">Matter</th><th scope="col">Court / category</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Open</span></th></tr>
                </thead>
                <tbody>
                  {cases.map((caseItem) => (
                    <tr key={caseItem.id}>
                      <td>
                        <span className="font-mono text-xs text-[#718087]">{caseItem.case_number}</span>
                        <Link to={`/cases/${caseItem.id}`} className="mt-1 block font-semibold text-[#19343d] hover:text-[#1d5c55]">{caseItem.title}</Link>
                      </td>
                      <td><span className="block">{caseItem.court_name}</span><span className="mt-1 block text-xs text-[#718087]">{caseItem.category}</span></td>
                      <td><CaseStatusBadge status={caseItem.procedural_status} /></td>
                      <td><Link to={`/cases/${caseItem.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#cfd5d0] px-3 text-xs font-semibold text-[#1d5c55] hover:bg-[#e8efeb]">Open matter <ArrowRight className="h-3.5 w-3.5" /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <h3 className="font-editorial text-xl text-[#19343d]">No matters assigned</h3>
              <p className="mt-1 text-sm text-[#637178]">This account has no case records available for representation.</p>
            </div>
          )}
        </div>
      </section>
      <p className="max-w-3xl text-xs leading-5 text-[#718087]">
        Case access follows the account’s verified role and assignment. Advisory analysis does not replace independent legal research or professional judgment.
      </p>
    </div>
  );
};
