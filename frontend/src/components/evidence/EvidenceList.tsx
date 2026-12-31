import React, { useState } from 'react';
import { FileText, ShieldCheck, Download, Eye, CheckCircle2, XCircle } from 'lucide-react';
import { EvidenceItem } from '../../types';
import { evidenceService } from '../../services/evidenceService';

interface Props {
  evidenceItems: EvidenceItem[];
  userRole?: string;
  onRefresh?: () => void;
  onSelectDocument?: (docId: string) => void;
}

export const EvidenceList: React.FC<Props> = ({
  evidenceItems,
  userRole,
  onRefresh,
  onSelectDocument,
}) => {
  const [filterParty, setFilterParty] = useState<'all' | 'plaintiff' | 'defendant'>('all');

  const filtered = evidenceItems.filter((e) => {
    if (filterParty === 'all') return true;
    return e.party_type === filterParty;
  });

  const handleVerify = async (evId: string, action: 'admit' | 'reject') => {
    await evidenceService.verifyEvidence(evId, action);
    if (onRefresh) onRefresh();
  };

  if (!evidenceItems || evidenceItems.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
        No documentary or electronic evidence exhibits recorded yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header and Filter */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Submitted Evidence Exhibits</h3>
          <p className="text-xs text-slate-500">
            Total {evidenceItems.length} exhibits submitted with cryptographically verifiable audit trails
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-200 p-1 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setFilterParty('all')}
            className={`px-3 py-1 rounded-md transition ${filterParty === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            All Exhibits ({evidenceItems.length})
          </button>
          <button
            onClick={() => setFilterParty('plaintiff')}
            className={`px-3 py-1 rounded-md transition ${filterParty === 'plaintiff' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Plaintiff (P)
          </button>
          <button
            onClick={() => setFilterParty('defendant')}
            className={`px-3 py-1 rounded-md transition ${filterParty === 'defendant' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Defendant (D)
          </button>
        </div>
      </div>

      {/* List Table */}
      <div className="divide-y divide-slate-100">
        {filtered.map((ev) => (
          <div key={ev.id} className="p-4 hover:bg-slate-50/70 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div
                className={`p-2.5 rounded-lg shrink-0 ${
                  ev.party_type === 'plaintiff'
                    ? 'bg-sky-50 text-sky-700 border border-sky-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                <FileText className="w-5 h-5" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                    {ev.evidence_tag || 'EXHIBIT'}
                  </span>
                  <span className="font-bold text-sm text-slate-900">{ev.title}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                      ev.status === 'admitted'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ev.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-1">{ev.description || 'No descriptive statement recorded.'}</p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="capitalize font-medium text-slate-600">Category: {ev.category}</span>
                  <span>&bull;</span>
                  <span>Submitted: {new Date(ev.submitted_at || ev.created_at).toLocaleDateString()}</span>
                  <span>&bull;</span>
                  {ev.hash_verified && (
                    <span className="inline-flex items-center gap-1 text-teal-600 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      <ShieldCheck className="w-3.5 h-3.5" /> SHA-256 Verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 self-end md:self-center shrink-0">
              {ev.document_id && onSelectDocument && (
                <button
                  onClick={() => onSelectDocument(ev.document_id!)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-500" /> View Extracted Text
                </button>
              )}

              {/* Judicial Admission Action for Judge & Staff */}
              {['judge', 'court_staff', 'admin'].includes(userRole || '') && ev.status !== 'admitted' && (
                <button
                  onClick={() => handleVerify(ev.id, 'admit')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1 transition"
                  title="Mark exhibit as Admitted into Judicial Record"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Admit
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
