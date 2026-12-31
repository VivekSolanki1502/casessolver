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
          const flagship = cList.find((c) => c.case_number === 'NF-2026-0814');
          setSelectedCaseId(flagship ? flagship.id : cList[0].id);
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold mb-2 border border-sky-200">
            <Share2 className="w-3.5 h-3.5" />
            <span>Cross-Verified Claim &amp; Exhibit Topology</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Evidence Relationship Graph
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Explore how claims, documentary exhibits, witnesses, and contradictions interconnect. AI-inferred links remain advisory suggestions pending judicial review.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 min-w-0 sm:max-w-[260px]"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.case_number} &bull; {c.title.slice(0, 35)}
              </option>
            ))}
          </select>

          {selectedCase && (
            <Link
              to={`/cases/${selectedCase.id}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition whitespace-nowrap shrink-0"
            >
              <span>Open Docket</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Network className="w-4 h-4 text-sky-600" />
                <span>Total Entities</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {graphData.statistics.total_nodes}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Share2 className="w-4 h-4 text-slate-600" />
                <span>Total Links</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {graphData.statistics.total_links}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Supporting Links</span>
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {graphData.statistics.supporting_links}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Contradictions Flagged</span>
              </div>
              <div className="text-2xl font-black text-rose-700 mt-1">
                {graphData.statistics.contradictions_flagged}
              </div>
            </div>
          </div>

          <EvidenceGraph key={graphData.case_id} graphData={graphData} />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No cases available to visualize.
        </div>
      )}
    </div>
  );
};
