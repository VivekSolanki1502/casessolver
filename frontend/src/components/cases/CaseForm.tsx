import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, FileText, UserPlus, Scale, AlertCircle } from 'lucide-react';
import { caseService, CreateCasePayload } from '../../services/caseService';
import { LoadingSpinner } from '../common/LoadingSpinner';

export const CaseForm: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateCasePayload>({
    title: '',
    category: 'Commercial Dispute',
    description: '',
    relief_sought: '',
    initial_allegations: '',
    court_name: 'High Court of Delhi - Commercial Division',
    jurisdiction: 'Original Commercial Jurisdiction',
    defendant_name: '',
    defendant_email: '',
    defendant_phone: '',
    defendant_address: '',
    lawyer_email: '',
    lawyer_bar_id: '',
  });

  const categories = [
    'Commercial Dispute',
    'Civil Property',
    'Criminal Revision',
    'Constitutional / Writ',
    'Intellectual Property',
    'Arbitration & Conciliation',
    'Company & Insolvency (NCLT)',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.defendant_name || !formData.defendant_email) {
      setError('Please fill in all mandatory case fields and respondent details.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const newCase = await caseService.createCase(formData);
      navigate(`/cases/${newCase.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to submit case filing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-8">
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-lg flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Basic Case Particulars */}
      <div>
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Scale className="w-5 h-5 text-sky-600" />
          <h2 className="font-bold text-base text-slate-900">Case Docket Particulars</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Case Title / Cause Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Acme Corporation v. Global Logistics Pvt Ltd"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dispute Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Court Jurisdiction
            </label>
            <input
              type="text"
              value={formData.court_name}
              onChange={(e) => setFormData({ ...formData, court_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Factual Narrative / Background Description
            </label>
            <textarea
              rows={3}
              placeholder="Summary of transactional relationship, contract execution, and breach..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Defendant / Respondent Information */}
      <div>
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <UserPlus className="w-5 h-5 text-teal-600" />
          <h2 className="font-bold text-base text-slate-900">Defendant / Respondent Contact Particulars</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Defendant Full Name / Entity <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Nexus Solutions Pvt Ltd"
              value={formData.defendant_name}
              onChange={(e) => setFormData({ ...formData, defendant_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Defendant Email Address (For Electronic Notice) <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              required
              placeholder="e.g. meera@nexussolutions.in"
              value={formData.defendant_email}
              onChange={(e) => setFormData({ ...formData, defendant_email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Defendant Phone Number
            </label>
            <input
              type="text"
              placeholder="+91 98300 77889"
              value={formData.defendant_phone}
              onChange={(e) => setFormData({ ...formData, defendant_phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Registered Office / Service Address
            </label>
            <input
              type="text"
              placeholder="Unit 704, Cyber City Tower B, Gurugram"
              value={formData.defendant_address}
              onChange={(e) => setFormData({ ...formData, defendant_address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Plaintiff Counsel Email (Optional — Requires Court Verification)
            </label>
            <input
              type="email"
              placeholder="advocate@example.com"
              value={formData.lawyer_email}
              onChange={(e) => setFormData({ ...formData, lawyer_email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Counsel Bar Council ID (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. D/1482/2012"
              value={formData.lawyer_bar_id}
              onChange={(e) => setFormData({ ...formData, lawyer_bar_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Substantive Claims & Relief Sought */}
      <div>
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <FileText className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-base text-slate-900">Pleadings & Relief Claimed</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Allegations & Grounds
            </label>
            <textarea
              rows={4}
              placeholder="Defendant failed to perform deliverables stipulated in milestone 3..."
              value={formData.initial_allegations}
              onChange={(e) => setFormData({ ...formData, initial_allegations: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Relief Sought / Prayer
            </label>
            <textarea
              rows={4}
              placeholder="1. Recovery of outstanding sum of ₹24,50,000/-&#10;2. Permanent injunction...&#10;3. Costs of the suit."
              value={formData.relief_sought}
              onChange={(e) => setFormData({ ...formData, relief_sought: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Submitting Actions */}
      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="text-xs text-slate-500">
          Upon filing, an authentic <strong>NF-2026-XXXX</strong> Case ID will be issued and notice dispatched.
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition shadow-sm disabled:opacity-50"
        >
          {loading ? (
            <LoadingSpinner size="sm" message="Lodging Case..." />
          ) : (
            <>
              <Send className="w-4 h-4" /> Register & File Case
            </>
          )}
        </button>
      </div>
    </form>
  );
};
