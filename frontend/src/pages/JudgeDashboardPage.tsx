import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Gavel, ShieldCheck, FileText, ArrowRight, Clock, Award, BookOpen } from 'lucide-react';
import { caseService } from '../services/caseService';
import { aiService } from '../services/aiService';
import { Case } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const JudgeDashboardPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const data = await caseService.getCases();
        setCases(data);
      } finally {
        setLoading(false);
      }
    };
    fetchCases();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Judicial Bench Header */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-900/60 text-purple-300 text-xs font-bold mb-2 border border-purple-800">
          <Gavel className="w-3.5 h-3.5" />
          <span>Judicial Bench Workspace &bull; Hon'ble Presiding Judge</span>
        </div>
        <h1 className="text-2xl font-black">
          Commercial Division Judicial Docket
        </h1>
        <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
          Authorized workspace for examining documentary records, reviewing balanced advisory briefs, recording directions, and pronouncing certified orders.
        </p>
      </div>

      {/* Bench Cases Docket */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-base text-slate-900">Cases Scheduled for Determination</h2>
            <p className="text-xs text-slate-500">Matters pending judicial directions or final decree</p>
          </div>
          <span className="text-xs font-bold bg-purple-50 text-purple-700 px-3 py-1 rounded-full border border-purple-200">
            {cases.length} Matters on Cause List
          </span>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading judicial cause list..." size="md" />
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((c) => (
              <div key={c.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-purple-900 border border-slate-200">
                      {c.case_number}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900">{c.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">{c.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                    <span>{c.court_name}</span>
                    <span>&bull;</span>
                    <span>Filed: {new Date(c.filing_date).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <CaseStatusBadge status={c.procedural_status} />
                  <Link
                    to={`/cases/${c.id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-semibold text-xs transition flex items-center gap-1 shadow-xs"
                  >
                    Open Docket <ArrowRight className="w-3.5 h-3.5" />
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
