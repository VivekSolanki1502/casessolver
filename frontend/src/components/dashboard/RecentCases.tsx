import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Calendar } from 'lucide-react';
import { Case } from '../../types';
import { CaseStatusBadge } from '../cases/CaseStatusBadge';

interface Props {
  cases: Case[];
}

export const RecentCases: React.FC<Props> = ({ cases }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Recent Matters & Dockets</h3>
          <p className="text-xs text-slate-500">Active judicial proceedings assigned to your profile</p>
        </div>
        <Link
          to="/dashboard"
          className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
        >
          View All <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100">
        {cases.slice(0, 5).map((c) => (
          <div key={c.id} className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 transition px-2 rounded-lg">
            <div className="truncate flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                  {c.case_number}
                </span>
                <span className="font-bold text-sm text-slate-900 truncate hover:text-sky-600 transition">
                  <Link to={`/cases/${c.id}`}>{c.title}</Link>
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                <span>{c.category}</span>
                <span>&bull;</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {new Date(c.filing_date).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <CaseStatusBadge status={c.procedural_status} />
              <Link
                to={`/cases/${c.id}`}
                className="text-xs font-semibold text-sky-600 hover:text-sky-800"
              >
                Inspect
              </Link>
            </div>
          </div>
        ))}

        {cases.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-400">
            No judicial cases registered under this account standing.
          </div>
        )}
      </div>
    </div>
  );
};
