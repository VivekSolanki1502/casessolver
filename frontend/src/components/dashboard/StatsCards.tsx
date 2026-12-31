import React from 'react';
import { Briefcase, Clock, FileCheck, ShieldAlert, Award } from 'lucide-react';

interface Props {
  totalCases: number;
  underReviewCount: number;
  totalEvidence: number;
  avgReadiness: number;
}

export const StatsCards: React.FC<Props> = ({
  totalCases,
  underReviewCount,
  totalEvidence,
  avgReadiness,
}) => {
  const cards = [
    {
      title: 'Active Case Dockets',
      value: totalCases,
      change: 'Registered matters',
      icon: Briefcase,
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: 'Under Judicial Review',
      value: underReviewCount,
      change: 'Active bench scrutiny',
      icon: Clock,
      color: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      title: 'Submitted Exhibits',
      value: totalEvidence,
      change: 'SHA-256 verified items',
      icon: FileCheck,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      title: 'Procedural Readiness Index',
      value: `${avgReadiness}%`,
      change: 'Scrutiny compliance avg',
      icon: Award,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                {c.title}
              </span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {c.value}
              </span>
              <span className="text-xs text-slate-400 mt-0.5 block">{c.change}</span>
            </div>
            <div className={`p-3 rounded-xl border ${c.color} shrink-0`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
