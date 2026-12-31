import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { caseService } from '../services/caseService';
import { Case, User } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const CourtStaffDashboardPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [lawyers, setLawyers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [caseList, userList] = await Promise.all([
        caseService.getCases(),
        apiRequest<User[]>('/users'),
      ]);
      setCases(caseList);
      setLawyers(userList.filter((item) => ['plaintiff_lawyer', 'defendant_lawyer'].includes(item.role)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registry records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const handleVerifyLawyer = async (lawyerId: string, status: 'verified' | 'rejected') => {
    setActionError(null);
    try {
      await apiRequest('/users/verify-lawyer', {
        method: 'POST',
        body: JSON.stringify({ lawyer_id: lawyerId, status }),
      });
      await fetchData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Verification update failed.');
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#dedfd9] pb-6">
        <p className="nf-kicker">Court registry · Staff workspace</p>
        <h1 className="nf-page-title mt-2">Registry desk</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
          Review lawyer registration status and open case records available to this registry account.
        </p>
      </header>

      {error && <ErrorMessage message={error} onRetry={() => { void fetchData(); }} />}
      {actionError && <ErrorMessage message={actionError} />}

      <section aria-labelledby="lawyer-verification-heading">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="nf-kicker">Registration review</p>
            <h2 id="lawyer-verification-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Counsel verification</h2>
          </div>
          <p className="text-sm text-[#637178]">{lawyers.length} lawyer accounts</p>
        </div>
        <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
          {loading ? (
            <div className="p-8"><LoadingSpinner message="Loading registration records…" size="md" /></div>
          ) : lawyers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="nf-table min-w-[700px]">
                <thead>
                  <tr><th scope="col">Counsel</th><th scope="col">Registration</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Verification action</span></th></tr>
                </thead>
                <tbody>
                  {lawyers.map((lawyer) => (
                    <tr key={lawyer.id}>
                      <td><span className="block font-semibold text-[#19343d]">{lawyer.full_name}</span><span className="mt-1 block text-xs text-[#718087]">{lawyer.email}</span></td>
                      <td><span className="block">{lawyer.bar_registration_number || 'Not provided'}</span><span className="mt-1 block text-xs capitalize text-[#718087]">{lawyer.role.replaceAll('_', ' ')}</span></td>
                      <td>
                        <span className={`inline-flex items-center gap-2 text-xs font-semibold ${lawyer.is_verified ? 'text-[#456c56]' : 'text-[#9a682b]'}`}>
                          <span className={`h-2 w-2 rounded-full ${lawyer.is_verified ? 'bg-[#4d7259]' : 'bg-[#c28a3a]'}`} />
                          {lawyer.is_verified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td>
                        {lawyer.is_verified ? (
                          <button type="button" onClick={() => { void handleVerifyLawyer(lawyer.id, 'rejected'); }} className="min-h-9 rounded-md border border-[#e5cdca] px-3 text-xs font-semibold text-[#934a45] hover:bg-[#fcf3f2]">
                            Revoke verification
                          </button>
                        ) : (
                          <button type="button" onClick={() => { void handleVerifyLawyer(lawyer.id, 'verified'); }} className="min-h-9 rounded-md border border-[#c6d6cc] px-3 text-xs font-semibold text-[#456c56] hover:bg-[#f1f6f2]">
                            Verify registration
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="px-6 py-9 text-center text-sm text-[#718087]">No lawyer registration records are available.</p>}
        </div>
      </section>

      <section aria-labelledby="registry-cases-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div>
            <p className="nf-kicker">Case records</p>
            <h2 id="registry-cases-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Registry matters</h2>
          </div>
          <span className="text-sm text-[#637178]">{cases.length} records</span>
        </div>
        <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
          {loading ? (
            <div className="p-8"><LoadingSpinner message="Loading registry matters…" size="md" /></div>
          ) : cases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="nf-table min-w-[680px]">
                <thead><tr><th scope="col">Matter</th><th scope="col">Court</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
                <tbody>
                  {cases.map((caseItem) => (
                    <tr key={caseItem.id}>
                      <td><span className="font-mono text-xs text-[#718087]">{caseItem.case_number}</span><span className="mt-1 block font-semibold text-[#19343d]">{caseItem.title}</span></td>
                      <td>{caseItem.court_name}</td>
                      <td><CaseStatusBadge status={caseItem.procedural_status} /></td>
                      <td><Link to={`/cases/${caseItem.id}`} className="text-xs font-semibold text-[#1d5c55] hover:underline">Open record →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="px-6 py-9 text-center text-sm text-[#718087]">No case records are available.</p>}
        </div>
      </section>
    </div>
  );
};
