import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Building2, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { Case } from '../../types';
import { CaseStatusBadge } from './CaseStatusBadge';

interface Props {
  caseItem: Case;
}

export const CaseCard: React.FC<Props> = ({ caseItem }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 hover:border-sky-300 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-sky-800 border border-slate-200">
              {caseItem.case_number}
            </span>
            {caseItem.is_demo && (
              <span className="text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
                DEMO CASE
              </span>
            )}
          </div>
          <CaseStatusBadge status={caseItem.procedural_status} />
        </div>

        <h3 className="font-bold text-base text-slate-900 line-clamp-1 hover:text-sky-600 transition">
          <Link to={`/cases/${caseItem.id}`}>{caseItem.title}</Link>
        </h3>

        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
          {caseItem.description || 'No detailed matter summary recorded.'}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate max-w-[150px]">{caseItem.category}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{new Date(caseItem.filing_date).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="text-[11px] text-slate-400">
          {caseItem.court_name}
        </div>
        <Link
          to={`/cases/${caseItem.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 transition"
        >
          View Case Docket <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
