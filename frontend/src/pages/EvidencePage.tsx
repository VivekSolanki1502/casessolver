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
        } else setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch cases.');
        setLoading(false);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch evidence.');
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
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Case evidence</p>
          <h1 className="nf-page-title mt-2">Evidence records</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Review and submit case materials with file-integrity checks and document processing where available. A checksum alone does not establish authenticity, admissibility, or chain of custody.
          </p>
        </div>

        <label className="min-w-0 md:w-[360px]">
          <span className="mb-1 block text-xs font-semibold text-[#637178]">Select a case</span>
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm"
          >
            {cases.map((c) => <option key={c.id} value={c.id}>{c.case_number} · {c.title}</option>)}
          </select>
        </label>
      </header>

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
