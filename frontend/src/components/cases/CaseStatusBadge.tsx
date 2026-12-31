import React from 'react';
import { ProceduralStatus } from '../../types';

interface Props {
  status: ProceduralStatus;
}

export const CaseStatusBadge: React.FC<Props> = ({ status }) => {
  const statusStyles: Record<ProceduralStatus, string> = {
    'Draft': 'bg-slate-100 text-slate-700 border-slate-300',
    'Submitted': 'bg-[#edf2f0] text-[#365b55] border-[#cedbd4]',
    'Awaiting Review': 'bg-[#edf2f0] text-[#365b55] border-[#cedbd4]',
    'Awaiting Response': 'bg-[#fbf5e9] text-[#875f28] border-[#e7d2b4]',
    'Evidence Submission': 'bg-[#edf2f0] text-[#365b55] border-[#cedbd4]',
    'Under Judicial Review': 'bg-[#edf2f0] text-[#365b55] border-[#cedbd4]',
    'Order Recorded': 'bg-[#f1f6f2] text-[#456c56] border-[#c6d6cc]',
    'Closed': 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold border ${
        statusStyles[status] || 'bg-slate-100 text-slate-800 border-slate-200'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-70"></span>
      {status}
    </span>
  );
};
