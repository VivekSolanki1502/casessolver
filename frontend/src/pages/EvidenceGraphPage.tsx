import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Share2, AlertTriangle, CheckCircle2, ArrowUpRight, Network } from 'lucide-react';
import { caseService } from '../services/caseService';
import { aiService } from '../services/aiService';
import { Case, EvidenceGraphData } from '../types';
import { EvidenceGraph } from '../components/evidence/EvidenceGraph';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const EvidenceGraphPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [graphData, setGraphData] = useState<EvidenceGraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const cList = await caseService.getCases();
        setCases(cList);
        if (cList.length > 0) {
          setSelectedCaseId(cList[0].id);
        } else {
          setLoading(false);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch cases.');
        setLoading(false);
      }
    };
    fetchCases();
  }, []);

  const fetchGraph = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await aiService.getEvidenceGraph(caseId);
      setGraphData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load evidence relationship graph.');
      setGraphData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) {
      fetchGraph(selectedCaseId);
    }
  }, [selectedCaseId]);

  const selectedCase = cases.find((c) => c.id === selectedCaseId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><Share2 className="h-4 w-4" /> Case intelligence</p>
          <h1 className="nf-page-title mt-2">Evidence relationship graph</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Trace connections between case records, evidence, legal sources, orders, and advisory findings. AI findings are unverified; new material may flag them for reassessment.
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-2 sm:flex-row md:max-w-[520px]">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Choose a case</span>
            <select
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm"
            >
              {cases.map((c) => <option key={c.id} value={c.id}>{c.case_number} · {c.title}</option>)}
            </select>
          </label>

          {selectedCase && (
            <Link to={`/cases/${selectedCase.id}`} className="nf-button-secondary min-h-11 shrink-0 px-3 text-sm">
              Open case <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchGraph(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Mapping claims, exhibits, and witness links..." size="lg" />
      ) : graphData ? (
        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="flex flex-wrap gap-x-8 gap-y-3 border-y border-[#dedfd9] bg-[#fffefa] px-4 py-3 text-sm text-[#637178]">
            <span className="inline-flex items-center gap-2"><Network className="h-4 w-4 text-[#28766d]" /><strong className="text-[#19343d]">{graphData.statistics.total_nodes}</strong> entities</span>
            <span className="inline-flex items-center gap-2"><Share2 className="h-4 w-4 text-[#637178]" /><strong className="text-[#19343d]">{graphData.statistics.total_links}</strong> relationships</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#4d7259]" /><strong className="text-[#19343d]">{graphData.statistics.supporting_links}</strong> supporting links</span>
            <span className="inline-flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[#a14e49]" /><strong className="text-[#19343d]">{graphData.statistics.contradictions_flagged}</strong> potential contradictions</span>
          </div>

          <EvidenceGraph key={graphData.case_id} graphData={graphData} />
        </div>
      ) : (
        <div className="border-y border-[#dedfd9] bg-[#fffefa] p-10 text-center text-sm text-[#637178]">
          No case records are available to visualize.
        </div>
      )}
    </div>
  );
};
