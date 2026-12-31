import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Shield } from 'lucide-react';
import { evidenceService } from '../../services/evidenceService';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface Props {
  caseId: string;
  defaultPartyType?: 'plaintiff' | 'defendant';
  onUploadComplete?: () => void;
}

export const EvidenceUploader: React.FC<Props> = ({
  caseId,
  defaultPartyType = 'plaintiff',
  onUploadComplete,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Documentary');
  const [partyType, setPartyType] = useState<'plaintiff' | 'defendant'>(defaultPartyType);
  const [status, setStatus] = useState<'formally_submitted' | 'draft'>('formally_submitted');
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categories = ['Documentary', 'Electronic', 'Testimonial', 'Physical'];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      if (!title) {
        setTitle(selected.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      // 1. Upload physical document file & extract text
      const doc = await evidenceService.uploadDocument(caseId, file, title);

      // 2. Submit formal evidence exhibit record
      await evidenceService.submitEvidence({
        case_id: caseId,
        document_id: doc.id,
        party_type: partyType,
        title: title || file.name,
        description,
        category,
        status,
      });

      setSuccess(
        `Evidence record "${title || file.name}" saved (${status === 'draft' ? 'private draft' : 'formally submitted'}).`
      );
      setFile(null);
      setTitle('');
      setDescription('');
      if (onUploadComplete) onUploadComplete();
    } catch (err: any) {
      setError(err.message || 'Failed to submit evidence.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-sky-600" />
          <h3 className="font-bold text-base text-slate-900">Secure Evidence Vault Ingest</h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
          <Shield className="w-3.5 h-3.5 text-teal-600" />
          <span>SHA-256 Hash Verification</span>
        </div>
      </div>

      {success && (
        <div className="my-4 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-lg flex items-center gap-2 text-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="my-4 bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-lg flex items-center gap-2 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {/* Drag/Drop File Zone */}
        <div className="border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-xl p-6 text-center transition bg-slate-50/50">
          <input
            type="file"
            id="evidence-file"
            onChange={handleFileChange}
            accept=".pdf,.docx,.png,.jpg,.jpeg,.txt"
            className="hidden"
          />
          <label htmlFor="evidence-file" className="cursor-pointer flex flex-col items-center">
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-sm font-semibold text-slate-700">
              {file ? file.name : 'Click to select or drag evidence document'}
            </span>
            <span className="text-xs text-slate-400 mt-1">
              Supports PDF, DOCX, JPG, PNG &bull; Max size 25MB &bull; Automatic SHA-256 checksum
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exhibit Title / Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Master Services Agreement Clause 4.2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Filing Party Standing
            </label>
            <select
              value={partyType}
              onChange={(e) => setPartyType(e.target.value as 'plaintiff' | 'defendant')}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white"
            >
              <option value="plaintiff">Plaintiff Submission (Exhibit P Series)</option>
              <option value="defendant">Defendant Submission (Exhibit D Series)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Evidence Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Submission Mode
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white"
            >
              <option value="formally_submitted">Formally Submitted (Dispatches Legal Notice)</option>
              <option value="draft">Internal Draft (Privileged Counsel Work Product)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Evidentiary Relevance & Description
            </label>
            <textarea
              rows={2}
              placeholder="State what this document proves and how it corroborates your claim..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={uploading || !file}
            className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition shadow-sm disabled:opacity-50 flex items-center gap-2"
          >
            {uploading ? (
              <LoadingSpinner size="sm" message="Ingesting & Hashing..." />
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" /> Ingest Evidence Item
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
