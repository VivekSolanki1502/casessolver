import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Scale } from 'lucide-react';
import { CaseForm } from '../components/cases/CaseForm';

export const CreateCasePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Dashboard
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
          <span>Filing Registry Protocol Active</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-xl font-black text-slate-900">Institute New Judicial Matter</h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete the required procedural disclosures to obtain a certified Case ID and initiate the service of process workflow.
        </p>
      </div>

      <CaseForm />
    </div>
  );
};
