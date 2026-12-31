import React, { useState, useEffect } from 'react';
import { FolderOpen, Upload, Filter, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { caseService } from '../services/caseService';
import { evidenceService } from '../services/evidenceService';
import { Case, EvidenceItem, DocumentItem } from '../types';
import { EvidenceUploader } from '../components/evidence/EvidenceUploader';
import { EvidenceList } from '../components/evidence/EvidenceList';
import { DocumentViewer } from '../components/evidence/DocumentViewer';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const EvidencePage: React.FC = () => {
  const { user } = useAuth();
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const cList = await caseService.getCases();
        setCases(cList);
        if (cList.length > 0) {
          setSelectedCaseId(cList[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch cases.');
      }
    };
    fetchCases();
  }, []);

  const fetchEvidence = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const items = await evidenceService.getCaseEvidence(caseId);
      setEvidenceItems(items);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch evidence.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) {
      fetchEvidence(selectedCaseId);
    }
  }, [selectedCaseId]);

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold mb-2 border border-teal-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cryptographic Chain of Custody</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Evidence Vault & Exhibit Locker
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Two-sided evidence submission repository with mandatory SHA-256 integrity checksums, optical text extraction, and exhibit classification.
          </p>
        </div>

        {/* Case Selector Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.case_number} &bull; {c.title.slice(0, 35)}...
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchEvidence(selectedCaseId)} />}

      {/* Uploader Section */}
      {selectedCaseId && (
        <EvidenceUploader
          caseId={selectedCaseId}
          defaultPartyType={user?.role === 'defendant' || user?.role === 'defendant_lawyer' ? 'defendant' : 'plaintiff'}
          onUploadComplete={() => fetchEvidence(selectedCaseId)}
        />
      )}

      {/* Evidence List */}
      {loading ? (
        <LoadingSpinner message="Loading submitted exhibits..." size="md" />
      ) : (
        <EvidenceList
          evidenceItems={evidenceItems}
          userRole={user?.role}
          onRefresh={() => fetchEvidence(selectedCaseId)}
          onSelectDocument={(docId) => setSelectedDocId(docId)}
        />
      )}

      <DocumentViewer
        document={viewingDoc}
        onClose={() => {
          setViewingDoc(null);
          setSelectedDocId(null);
        }}
      />

    </div>
  );
};
