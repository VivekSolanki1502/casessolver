import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, Users, ShieldCheck, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { apiRequest } from '../services/api';
import { caseService } from '../services/caseService';
import { Case, User } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const CourtStaffDashboardPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [lawyers, setLawyers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cList, uList] = await Promise.all([
        caseService.getCases(),
        apiRequest<User[]>('/users').catch(() => []),
      ]);
      setCases(cList);
      setLawyers(uList.filter((u) => ['plaintiff_lawyer', 'defendant_lawyer'].includes(u.role)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerifyLawyer = async (lawyerId: string, status: 'verified' | 'rejected') => {
    try {
      await apiRequest('/users/verify-lawyer', {
        method: 'POST',
        body: JSON.stringify({ lawyer_id: lawyerId, status }),
      });
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Verification update failed.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Registry Header */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900/60 text-emerald-300 text-xs font-bold mb-2 border border-emerald-800">
          <FileCheck className="w-3.5 h-3.5" />
          <span>Court Registry Wing &bull; Procedural Scrutiny & Administration</span>
        </div>
        <h1 className="text-2xl font-black">
          Registry Docket & Scrutiny Administration
        </h1>
        <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
          Manage filing scrutiny, verify advocate Bar Council standing, coordinate notifications, and monitor compliance with procedural deadlines.
        </p>
      </div>

      {/* Advocate Bar Council Verification Desk */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-base text-slate-900">Advocate Bar Council Verification Desk</h2>
            <p className="text-xs text-slate-500">
              Scrutinize Bar Council enrollment numbers before granting representation rights on active dockets.
            </p>
          </div>
          <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
            {lawyers.length} Enrolled Counsel
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {lawyers.map((l) => (
            <div key={l.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-900 text-sm">{l.full_name}</span>
                <span className="text-slate-500 ml-2">({l.email})</span>
                <div className="mt-1 flex items-center gap-3 text-slate-400">
                  <span>Bar Reg: <strong>{l.bar_registration_number || 'N/A'}</strong></span>
                  <span>&bull;</span>
                  <span>Role: <strong className="capitalize">{l.role.replace('_', ' ')}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    l.is_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {l.is_verified ? 'Verified' : 'Pending Verification'}
                </span>

                {!l.is_verified ? (
                  <button
                    onClick={() => handleVerifyLawyer(l.id, 'verified')}
                    className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                  >
                    Authorize
                  </button>
                ) : (
                  <button
                    onClick={() => handleVerifyLawyer(l.id, 'rejected')}
                    className="px-3 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-semibold text-xs transition"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Case Scrutiny Pipeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-base text-slate-900 pb-2 border-b border-slate-100">
          Matters Pending Registry Scrutiny ({cases.length})
        </h2>

        {loading ? (
          <LoadingSpinner message="Loading dockets..." size="md" />
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded mr-2 border border-slate-200">
                    {c.case_number}
                  </span>
                  <span className="font-bold text-slate-900">{c.title}</span>
                </div>
                <div className="flex items-center gap-3">
                  <CaseStatusBadge status={c.procedural_status} />
                  <Link to={`/cases/${c.id}`} className="text-sky-600 font-bold hover:underline">
                    Scrutinize
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
