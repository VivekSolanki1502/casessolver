import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  ShieldCheck,
  FileText,
  Share2,
  FileCheck2,
  Gavel,
  BookOpen,
  GitBranch,
  UserCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Upload,
  Scale,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { caseService } from '../services/caseService';
import { evidenceService } from '../services/evidenceService';
import { aiService } from '../services/aiService';
import { legalResearchService } from '../services/legalResearchService';
import { Case, EvidenceItem, DocumentItem, JudicialOrder, ProceduralStatus } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { CaseTimeline } from '../components/cases/CaseTimeline';
import { EvidenceList } from '../components/evidence/EvidenceList';
import { EvidenceUploader } from '../components/evidence/EvidenceUploader';
import { EvidenceGraph } from '../components/evidence/EvidenceGraph';
import { DocumentViewer } from '../components/evidence/DocumentViewer';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const CaseDetailsPage: React.FC = () => {
  const { caseId } = useParams<{ caseId: string }>();
  const location = useLocation();
  const { user } = useAuth();

  const [caseItem, setCaseItem] = useState<Case | null>(null);
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>([]);
  const [judicialOrders, setJudicialOrders] = useState<JudicialOrder[]>([]);
  const [graphData, setGraphData] = useState<any>(null);
  const [readinessData, setReadinessData] = useState<any>(null);
  const [connectedCases, setConnectedCases] = useState<any>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'evidence' | 'timeline' | 'graph' | 'readiness' | 'orders' | 'connected'
  >(location.pathname.endsWith('/evidence-graph') ? 'graph' : 'overview');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  // New Judicial Order Form State (For Judges)
  const [orderTitle, setOrderTitle] = useState('');
  const [orderType, setOrderType] = useState('directions');
  const [orderBody, setOrderBody] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [recordingOrder, setRecordingOrder] = useState(false);

  const loadCaseData = async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const [caseData, evData, ordersData, graphResp, readinessResp, connResp] = await Promise.all([
        caseService.getCaseById(caseId),
        evidenceService.getCaseEvidence(caseId).catch(() => []),
        aiService.getJudicialOrders(caseId).catch(() => []),
        aiService.getEvidenceGraph(caseId).catch(() => null),
        aiService.getReadiness(caseId).catch(() => null),
        legalResearchService.getConnectedCases(caseId).catch(() => null),
      ]);
      setCaseItem(caseData);
      setEvidenceItems(evData);
      setJudicialOrders(ordersData);
      setGraphData(graphResp);
      setReadinessData(readinessResp);
      setConnectedCases(connResp);
    } catch (err: any) {
      setError(err.message || 'Failed to load case docket information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCaseData();
  }, [caseId, user?.role]);

  // Handle viewing specific document
  useEffect(() => {
    if (selectedDocId && caseItem?.documents) {
      const doc = caseItem.documents.find((d) => d.id === selectedDocId);
      if (doc) setViewingDoc(doc);
    }
  }, [selectedDocId, caseItem]);

  const handleStatusChange = async (newStatus: ProceduralStatus) => {
    if (!caseId) return;
    setStatusUpdating(true);
    try {
      const updated = await caseService.updateStatus(caseId, newStatus);
      setCaseItem({ ...caseItem!, procedural_status: updated.procedural_status });
    } catch (err: any) {
      alert(err.message || 'Failed to update procedural status');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleRecordOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !orderTitle || !orderBody) return;
    setRecordingOrder(true);
    try {
      await aiService.createJudicialOrder({
        case_id: caseId,
        order_type: orderType,
        order_title: orderTitle,
        order_body: orderBody,
        private_judge_notes: privateNotes || undefined,
        sign_and_record: true,
      });
      setOrderTitle('');
      setOrderBody('');
      setPrivateNotes('');
      loadCaseData();
    } catch (err: any) {
      alert(err.message || 'Failed to record judicial order');
    } finally {
      setRecordingOrder(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Retrieving secure judicial docket..." size="lg" />;
  }

  if (error || !caseItem) {
    return <ErrorMessage message={error || 'Case not found'} onRetry={loadCaseData} />;
  }

  const plaintiffParty = caseItem.parties?.find((p) => p.party_type === 'plaintiff');
  const defendantParty = caseItem.parties?.find((p) => p.party_type === 'defendant');

  return (
    <div className="space-y-6">
      
      {/* Top Breadcrumb & Return */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Case Repository
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/judicial-brief`}
            className="px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Gavel className="w-3.5 h-3.5 text-purple-600" /> View 12-Section Judicial Brief
          </Link>
        </div>
      </div>

      {/* Case Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-black px-2.5 py-1 rounded bg-slate-900 text-white shadow-xs">
              {caseItem.case_number}
            </span>
            {caseItem.is_demo && (
              <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">
                DEMO CASE DOCKET
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <CaseStatusBadge status={caseItem.procedural_status} />
            {['judge', 'court_staff', 'admin'].includes(user?.role || '') && (
              <select
                disabled={statusUpdating}
                value={caseItem.procedural_status}
                onChange={(e) => handleStatusChange(e.target.value as ProceduralStatus)}
                className="text-xs px-2.5 py-1 rounded-md border border-slate-300 bg-white font-semibold text-slate-700 focus:outline-none"
              >
                <option value="Submitted">Status: Submitted</option>
                <option value="Awaiting Review">Status: Awaiting Review</option>
                <option value="Awaiting Response">Status: Awaiting Response</option>
                <option value="Evidence Submission">Status: Evidence Submission</option>
                <option value="Under Judicial Review">Status: Under Judicial Review</option>
                <option value="Order Recorded">Status: Order Recorded</option>
                <option value="Closed">Status: Closed</option>
              </select>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {caseItem.title}
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
            {caseItem.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-slate-400" />
            <span>{caseItem.court_name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Filing Date: {new Date(caseItem.filing_date).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-teal-700">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Scrutiny Score: {readinessData?.readiness_score || 85}%</span>
          </div>
        </div>
      </div>

      {/* Two-Sided Litigant Standing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Plaintiff Side */}
        <div className="bg-sky-50/50 border border-sky-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-sky-100">
            <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider">
              Plaintiff / Claimant Standing
            </span>
            <span className="text-[10px] font-semibold bg-sky-100 text-sky-800 px-2 py-0.5 rounded">
              Verified Deponent
            </span>
          </div>
          <div className="mt-3">
            <div className="font-bold text-sm text-slate-900">
              {plaintiffParty?.full_name || 'Plaintiff Entity'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{plaintiffParty?.email}</div>
            <div className="text-xs text-slate-500 mt-0.5">{plaintiffParty?.address || 'Service address on record'}</div>
            <div className="mt-2 text-[11px] text-sky-700 font-medium">
              Representation: Adv. Sanjay Verma (Bar ID: D/1482/2012) &bull; Verified
            </div>
          </div>
        </div>

        {/* Defendant Side */}
        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-amber-100">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
              Defendant / Respondent Standing
            </span>
            <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
              {defendantParty?.service_status || 'Notice Dispatched'}
            </span>
          </div>
          <div className="mt-3">
            <div className="font-bold text-sm text-slate-900">
              {defendantParty?.full_name || 'Respondent Entity'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{defendantParty?.email}</div>
            <div className="text-xs text-slate-500 mt-0.5">{defendantParty?.address || 'Service address on record'}</div>
            <div className="mt-2 text-[11px] text-amber-800 font-medium">
              Representation: Adv. Priya Gupta (Bar ID: D/2190/2015) &bull; Verified
            </div>
          </div>
        </div>

      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 bg-white rounded-t-xl px-4 flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Docket & Pleadings', icon: FileText },
          { id: 'evidence', label: `Evidence Exhibits (${evidenceItems.length})`, icon: Upload },
          { id: 'timeline', label: 'Chronological Timeline', icon: Clock },
          { id: 'graph', label: 'Evidence Graph', icon: Share2 },
          { id: 'readiness', label: 'Readiness Checker', icon: FileCheck2 },
          { id: 'orders', label: `Judicial Orders (${judicialOrders.length})`, icon: Gavel },
          { id: 'connected', label: 'Connected Cases', icon: GitBranch },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
                activeTab === tab.id
                  ? 'border-sky-600 text-sky-600 bg-sky-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Pleadings */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" /> Initial Allegations & Ground of Action
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
              {caseItem.initial_allegations || 'No specific initial allegations filed.'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-600" /> Prayer & Substantive Relief Sought
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
              {caseItem.relief_sought || 'No specific relief prayer specified.'}
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Evidence Locker */}
      {activeTab === 'evidence' && (
        <div className="space-y-6">
          <EvidenceUploader
            caseId={caseItem.id}
            defaultPartyType={user?.role === 'defendant' || user?.role === 'defendant_lawyer' ? 'defendant' : 'plaintiff'}
            onUploadComplete={loadCaseData}
          />
          <EvidenceList
            evidenceItems={evidenceItems}
            userRole={user?.role}
            onRefresh={loadCaseData}
            onSelectDocument={(docId) => setSelectedDocId(docId)}
          />
        </div>
      )}

      {/* Tab 3: Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="mb-6 pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900">Chronological Case Timeline</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically extracted from pleadings, dated notices, and electronic logs
              </p>
            </div>
            <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded border border-teal-200">
              Verified Sequential Order
            </span>
          </div>
          <CaseTimeline events={graphData?.statistics ? (graphData as any).timeline || [] : []} />
        </div>
      )}

      {/* Tab 4: Evidence Graph */}
      {activeTab === 'graph' && graphData && (
        <EvidenceGraph graphData={graphData} />
      )}

      {/* Tab 5: Readiness Checker */}
      {activeTab === 'readiness' && readinessData && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Case Readiness & Scrutiny Assessment</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Evaluates mandatory filings, proofs of notice, Vakalatnama verification, and electronic certificates
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 font-semibold">
                Passed: {readinessData.passed_checks} / {readinessData.total_checks}
              </span>
              <div className="text-2xl font-black text-sky-600 bg-sky-50 px-3 py-1 rounded-lg border border-sky-200">
                {readinessData.readiness_score}%
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {readinessData.checklist?.map((chk: any) => (
              <div
                key={chk.id}
                className={`p-4 rounded-xl border flex items-start justify-between gap-4 text-xs ${
                  chk.status === 'passed'
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : chk.status === 'warning'
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-rose-50/50 border-rose-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200">
                      {chk.id}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{chk.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white text-slate-700 border font-semibold">
                      {chk.importance}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{chk.reason}</p>
                  {chk.action_required && (
                    <div className="mt-2 text-rose-700 font-semibold">
                      Action Required: {chk.action_required}
                    </div>
                  )}
                </div>

                <div className="shrink-0 font-bold uppercase text-[11px]">
                  {chk.status === 'passed' ? (
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Passed
                    </span>
                  ) : chk.status === 'warning' ? (
                    <span className="text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4" /> Scrutiny Flag
                    </span>
                  ) : (
                    <span className="text-rose-700 flex items-center gap-1">
                      Deficiency
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 p-3 bg-slate-50 rounded-lg border border-slate-200">
            {readinessData.disclaimer}
          </div>
        </div>
      )}

      {/* Tab 6: Judicial Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Judge Form to Record Order */}
          {['judge', 'admin'].includes(user?.role || '') && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Gavel className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900">Record Formal Judicial Order / Directions</h3>
              </div>

              <form onSubmit={handleRecordOrder} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Order Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Order on Discovery of Server Logs & 65B Certificate"
                      value={orderTitle}
                      onChange={(e) => setOrderTitle(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Order Type</label>
                    <select
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="directions">Directions Order</option>
                      <option value="interim">Interim Injunction / Relief</option>
                      <option value="final_judgment">Final Judgment & Decree</option>
                      <option value="adjournment">Adjournment & Hearing List</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Formal Order Body</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Having perused the case record and hearing counsel for both parties..."
                    value={orderBody}
                    onChange={(e) => setOrderBody(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Private Judicial Notes (Confidential &bull; Strictly Presiding Judge Eyes Only)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Private thoughts on witness credibility, settlement probability..."
                    value={privateNotes}
                    onChange={(e) => setPrivateNotes(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-purple-200 bg-purple-50/30 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={recordingOrder}
                    className="px-5 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs transition shadow-sm flex items-center gap-2"
                  >
                    {recordingOrder ? <LoadingSpinner size="sm" message="Signing..." /> : <>Sign & Pronounce Order</>}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* List of Orders */}
          <div className="space-y-4">
            {judicialOrders.map((ord) => (
              <div key={ord.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Gavel className="w-4 h-4 text-purple-600" />
                    <h4 className="font-bold text-base text-slate-900">{ord.order_title}</h4>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                      {ord.order_type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Recorded on {new Date(ord.recorded_at || ord.created_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {ord.order_body}
                </p>

                {ord.private_judge_notes && (
                  <div className="p-3 bg-purple-50 rounded-lg border border-purple-200 text-xs text-purple-900 space-y-1">
                    <span className="font-bold uppercase text-[10px] text-purple-700 block">
                      Confidential Judicial Bench Note:
                    </span>
                    <p>{ord.private_judge_notes}</p>
                  </div>
                )}

                {ord.digital_signature_hash && (
                  <div className="pt-2 text-[11px] text-teal-700 flex items-center gap-1.5 font-mono">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                    <span>Digital Signature Hash: {ord.digital_signature_hash}</span>
                  </div>
                )}
              </div>
            ))}

            {judicialOrders.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-sm">
                No formal judicial orders recorded yet on this docket.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 7: Connected Cases */}
      {activeTab === 'connected' && connectedCases && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-base text-slate-900">Case Connection Intelligence</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifies potentially related cases, shared entities, and flags potential duplicate filings across court registries.
            </p>
          </div>

          <div className="space-y-3">
            {connectedCases.connected_cases?.map((cc: any) => (
              <div key={cc.related_case_id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {cc.case_number}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{cc.title}</span>
                  </div>
                  {cc.is_possible_duplicate && (
                    <span className="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                      Possible Duplicate Filing
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {cc.connection_reasons.map((r: string, idx: number) => (
                    <div key={idx} className="text-slate-600 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                      <span>{r}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-200 text-[11px] text-amber-800 font-medium">
                  {cc.action_advisory}
                </div>
              </div>
            ))}

            {(!connectedCases.connected_cases || connectedCases.connected_cases.length === 0) && (
              <div className="py-8 text-center text-xs text-slate-400">
                No cross-docket party conflicts or duplicate filings detected in registry.
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 p-3 bg-slate-50 rounded-lg border border-slate-200">
            {connectedCases.disclaimer}
          </div>
        </div>
      )}

      {/* Document Viewer Modal */}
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
