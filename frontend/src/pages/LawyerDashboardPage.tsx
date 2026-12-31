import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Award, Briefcase, PlusCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { caseService } from '../services/caseService';
import { Case } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const LawyerDashboardPage: React.FC = () => {
  const { user } = useAuth();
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
      
      {/* Advocate Workspace Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-900/60 text-indigo-300 text-xs font-bold mb-2 border border-indigo-800">
          <Award className="w-3.5 h-3.5" />
          <span>Advocate Practice Portal &bull; Bar Enrolled Counsel</span>
        </div>
        <h1 className="text-2xl font-black">
          Legal Counsel Workspace
        </h1>
        <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
          Counsel: <strong>{user?.full_name}</strong> &bull; Bar Council Enrollment: <strong>{user?.bar_registration_number || 'D/1482/2012'}</strong> &bull; Standing: <span className="text-emerald-400 font-semibold">Verified</span>
        </p>
      </div>

      {/* Assigned Matters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-base text-slate-900">Assigned Representation Dockets</h2>
            <p className="text-xs text-slate-500">Matters with authorized Vakalatnama on record</p>
          </div>
          <Link
            to="/create-case"
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg transition shadow-xs flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" /> File New Plaint
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading counsel briefs..." size="md" />
        ) : (
          <div className="divide-y divide-slate-100">
            {cases.map((c) => (
              <div key={c.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-indigo-900 border border-slate-200">
                      {c.case_number}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900">{c.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">{c.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <CaseStatusBadge status={c.procedural_status} />
                  <Link
                    to={`/cases/${c.id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold text-xs transition flex items-center gap-1"
                  >
                    View Brief <ArrowRight className="w-3.5 h-3.5" />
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
