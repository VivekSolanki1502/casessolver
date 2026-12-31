import React from 'react';
import { Calendar, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react';
import { TimelineEvent } from '../../types';

interface Props {
  events: TimelineEvent[];
}

export const CaseTimeline: React.FC<Props> = ({ events }) => {
  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400 text-sm">
        No chronological timeline events established yet.
      </div>
    );
  }

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {events.map((evt, idx) => (
        <div key={evt.id || idx} className="relative group">
          {/* Node Icon */}
          <div
            className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white ${
              evt.has_conflict
                ? 'border-amber-500 text-amber-600'
                : 'border-sky-500 text-sky-600'
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                evt.has_conflict ? 'bg-amber-500' : 'bg-sky-500'
              }`}
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 group-hover:border-slate-300 transition shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="font-bold text-sm text-slate-900">{evt.title}</span>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{evt.date}</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 text-slate-700">
                  {evt.party}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mt-1">
              {evt.description}
            </p>

            {/* Source Reference Link */}
            {evt.source_ref && (
              <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  <span>
                    Source: <strong className="text-slate-700">{evt.source_ref}</strong>
                  </span>
                </div>
                <span className="text-[10px] text-teal-700 font-medium bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                  Confidence: {Math.round((evt.confidence || 0.9) * 100)}%
                </span>
              </div>
            )}

            {/* Conflict Warning */}
            {evt.has_conflict && (
              <div className="mt-2.5 bg-amber-50 border border-amber-200 rounded p-2 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Conflicting Date / Statement Flagged:</strong>
                  <p className="mt-0.5 text-amber-700">{evt.conflict_note}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
