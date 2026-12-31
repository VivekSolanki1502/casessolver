import React from 'react';
import { ProceduralStatus } from '../../types';

interface Props {
  status: ProceduralStatus;
}

export const CaseStatusBadge: React.FC<Props> = ({ status }) => {
  const statusStyles: Record<ProceduralStatus, string> = {
    'Draft': 'bg-slate-100 text-slate-700 border-slate-300',
    'Submitted': 'bg-sky-100 text-sky-800 border-sky-300',
    'Awaiting Review': 'bg-indigo-100 text-indigo-800 border-indigo-300',
    'Awaiting Response': 'bg-amber-100 text-amber-800 border-amber-300',
    'Evidence Submission': 'bg-teal-100 text-teal-800 border-teal-300',
    'Under Judicial Review': 'bg-purple-100 text-purple-800 border-purple-300',
    'Order Recorded': 'bg-emerald-100 text-emerald-800 border-emerald-300',
    'Closed': 'bg-gray-200 text-gray-800 border-gray-400',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        statusStyles[status] || 'bg-slate-100 text-slate-800 border-slate-200'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-70"></span>
      {status}
    </span>
  );
};
