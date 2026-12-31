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
    <ol className="relative space-y-0 pl-6 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-px before:bg-[#dedfd9]">
      {events.map((evt, idx) => (
        <li key={evt.id || idx} className="group relative border-b border-[#e7e7e1] py-4 last:border-b-0">
          <div
            className={`absolute -left-[1.55rem] top-5 flex h-3 w-3 items-center justify-center rounded-full border bg-[#fffefa] ${
              evt.has_conflict
                ? 'border-[#c28a3a] text-[#9a682b]'
                : 'border-[#28766d] text-[#28766d]'
            }`}
          >
            <div
              className={`h-1.5 w-1.5 rounded-full ${
                evt.has_conflict ? 'bg-[#c28a3a]' : 'bg-[#28766d]'
              }`}
            />
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="text-sm font-bold text-[#19343d]">{evt.title}</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#637178]">
                <Calendar className="h-3.5 w-3.5 text-[#879198]" /> {evt.date}
              </span>
            </div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#718087]">
              <span>{evt.party}</span><span aria-hidden="true">·</span><span>{evt.source_type}</span>
            </div>
            <p className="text-sm leading-6 text-[#52656c]">
              {evt.description}
            </p>

            {(evt.source_ref || typeof evt.confidence === 'number') && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e7e7e1] pt-2 text-xs">
                {evt.source_ref ? <div className="flex items-center gap-1.5 text-[#637178]">
                  <FileText className="h-3.5 w-3.5 text-[#28766d]" />
                  <span>
                    Source: <strong className="text-[#354c54]">{evt.source_ref}</strong>
                  </span>
                </div> : <span />}
                <span className="text-xs text-[#637178]">
                  {typeof evt.confidence === 'number' ? `Analysis confidence: ${Math.round(evt.confidence * 100)}%` : 'Confidence not available'}
                </span>
              </div>
            )}

            {evt.has_conflict && (
              <div className="mt-3 flex items-start gap-2 border-l-2 border-[#c28a3a] bg-[#fbf5e9] p-3 text-xs text-[#76552b]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9a682b]" />
                <div>
                  <strong className="font-semibold">Potential conflict flagged</strong>
                  {evt.conflict_note && <p className="mt-0.5">{evt.conflict_note}</p>}
                </div>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
};
