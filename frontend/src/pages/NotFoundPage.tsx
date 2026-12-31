import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 bg-slate-50 text-center">
      <div className="max-w-md w-full space-y-4">
        <div className="w-16 h-16 bg-slate-900 text-sky-400 rounded-2xl flex items-center justify-center mx-auto shadow-md">
          <Scale className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-black text-slate-900">404 - Docket Not Found</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          The requested judicial record, docket route, or document reference does not exist or has been restricted by access control policy.
        </p>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};
