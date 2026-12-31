import React, { useState, useEffect } from 'react';
import {
  Gavel,
  ShieldCheck,
  RefreshCw,
  FileText,
  AlertTriangle,
  Scale,
  Calendar,
  BookOpen,
  HelpCircle,
  AlertOctagon,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import { caseService } from '../services/caseService';
import { aiService } from '../services/aiService';
import { Case, JudicialBrief } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { CaseTimeline } from '../components/cases/CaseTimeline';
import { useAuth } from '../context/AuthContext';

export const JudicialBriefPage: React.FC = () => {
  const { user } = useAuth();
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [brief, setBrief] = useState<JudicialBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewChecks, setReviewChecks] = useState({
    reviewed_case: false,
    reviewed_evidence: false,
    reviewed_both_arguments: false,
    reviewed_legal_sources: false,
  });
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

  const fetchBrief = async (caseId: string) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await aiService.getJudicialBrief(caseId);
      setBrief(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load judicial brief.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCaseId) {
      fetchBrief(selectedCaseId);
    }
  }, [selectedCaseId]);

  const handleRegenerate = async () => {
    if (!selectedCaseId) return;
    setRegenerating(true);
    try {
      await aiService.regenerateBrief(selectedCaseId);
      await fetchBrief(selectedCaseId);
    } catch (err: any) {
      alert(err.message || 'Failed to re-synthesize advisory brief.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleReview = async (decision: 'accept' | 'modify' | 'reject') => {
    if (!selectedCaseId) return;
    setReviewing(true);
    setReviewError(null);
    try {
      await aiService.reviewBrief(selectedCaseId, {
        decision,
        notes: reviewNotes.trim() || undefined,
        ...reviewChecks,
      });
      await fetchBrief(selectedCaseId);
      setReviewNotes('');
      setReviewChecks({
        reviewed_case: false,
        reviewed_evidence: false,
        reviewed_both_arguments: false,
        reviewed_legal_sources: false,
      });
    } catch (err: any) {
      setReviewError(err.message || 'Failed to record judicial review.');
    } finally {
      setReviewing(false);
    }
  };

  const allReviewChecksComplete = Object.values(reviewChecks).every(Boolean);

  return (
    <div className="nf-brief-page space-y-5">
      
      {/* Header */}
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="nf-kicker inline-flex items-center gap-2"><Gavel className="h-4 w-4" /> Judicial decision support · Advisory only</p>
          <h1 className="nf-page-title mt-2">Judicial brief workspace</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#637178]">
            Review a structured advisory draft against the case record, both parties’ arguments, evidence, and listed legal sources. It is not a proposed judgment.
          </p>
        </div>

        {/* Case selector dropdown and regenerate button */}
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row md:max-w-[520px]">
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            aria-label="Select a case for the advisory brief"
            className="min-h-11 min-w-0 flex-1 rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.case_number} · {c.title}
              </option>
            ))}
          </select>

          <button
            onClick={handleRegenerate}
            disabled={regenerating || loading}
            className="nf-button-secondary min-h-11 shrink-0 px-3 text-sm disabled:cursor-wait disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Updating…' : 'Regenerate brief'}
          </button>
        </div>
      </header>

      {error && <ErrorMessage message={error} onRetry={() => fetchBrief(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Synthesizing balanced judicial brief..." size="lg" />
      ) : brief ? (
        <div className="space-y-0">

          {/* Core Principle Alert */}
          <div className="mb-5 flex items-start gap-3 border-l-2 border-[#c28a3a] bg-[#f7f0e5] p-4 text-sm leading-6 text-[#76552b]">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Judicial Principle Disclaimer:</strong> This brief is a structured advisory document generated to assist the presiding Judge. The platform does not determine liability, guilt, innocence, or judicial outcomes. All findings are subject to judicial verification, evidentiary rules, and oral cross-examination.
            </div>
          </div>

          <details className="mb-2 border-b border-[#dedfd9] pb-4">
            <summary className="cursor-pointer text-sm font-semibold text-[#1d5c55]">Brief contents · 12 sections</summary>
            <nav aria-label="Brief sections" className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['brief-summary', 'Neutral case summary'],
                ['brief-issues', 'Issues for determination'],
                ['brief-plaintiff', 'Plaintiff claims'],
                ['brief-defendant', 'Defendant arguments'],
                ['brief-evidence', 'Evidence matrix'],
                ['brief-timeline', 'Chronological timeline'],
                ['brief-missing', 'Missing information'],
                ['brief-authorities', 'Legal references'],
                ['brief-counterarguments', 'Counterarguments'],
                ['brief-procedure', 'Procedural issues'],
                ['brief-questions', 'Questions for clarification'],
                ['brief-limitations', 'Limitations and caveats'],
              ].map(([id, label]) => <a key={id} href={`#${id}`} className="text-xs text-[#52656c] hover:text-[#1d5c55] hover:underline">{label}</a>)}
            </nav>
          </details>

          {/* Section 1: Neutral Case Summary */}
          <section id="brief-summary" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">1</span>
              Neutral Case Summary
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {brief.neutral_summary}
            </p>
          </section>

          {/* Section 2: Parties & Issues Requiring Determination */}
          <section id="brief-issues" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">2</span>
              Parties & Issues Requiring Determination
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {brief.determination_issues?.map((iss, i) => (
                <div key={i} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <span className="font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                    {iss.issue_id}
                  </span>
                  <h4 className="font-bold text-slate-900 mt-1">{iss.title}</h4>
                  <p className="text-slate-600 leading-normal">{iss.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Sections 3 & 4: Submissions Comparison Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Section 3: Plaintiff's Claims */}
            <section id="brief-plaintiff" className="nf-brief-section space-y-3">
              <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2 text-sky-900">
                <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center text-xs font-bold">3</span>
                Plaintiff Claims & Corroborating Material
              </h2>
              <div className="space-y-3">
                {brief.plaintiff_claims?.map((clm, i) => (
                  <div key={i} className="p-3.5 rounded-lg bg-sky-50/50 border border-sky-100 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{clm.claim}</p>
                    <div className="text-[11px] text-sky-800 pt-1">
                      <strong>Exhibits:</strong> {clm.supporting_evidence}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      <strong>Legal Ground:</strong> {clm.legal_ground}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 4: Defendant's Claims */}
            <section id="brief-defendant" className="nf-brief-section space-y-3">
              <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2 text-amber-900">
                <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold">4</span>
                Defendant Defense & Counterarguments
              </h2>
              <div className="space-y-3">
                {brief.defendant_claims?.map((clm, i) => (
                  <div key={i} className="p-3.5 rounded-lg bg-amber-50/50 border border-amber-100 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{clm.claim}</p>
                    <div className="text-[11px] text-amber-800 pt-1">
                      <strong>Exhibits:</strong> {clm.supporting_evidence}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      <strong>Legal Ground:</strong> {clm.legal_ground}
                    </div>
                  </div>
                ))}
              </div>
            </section>

          </div>

          {/* Section 5: Evidence Matrix */}
          <section id="brief-evidence" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">5</span>
              Evidence Weight & Corroboration Matrix
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {brief.evidence_matrix?.map((item, i) => (
                <div key={i} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex-1">
                    <span className="font-bold text-slate-900">{item.item}</span>
                    <span className="text-slate-400 ml-2">({item.source})</span>
                    <p className="text-slate-600 text-[11px] mt-0.5">{item.notes}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${item.supports_plaintiff ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-400'}`}>
                      Pl. Support {item.supports_plaintiff ? '✓' : '—'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${item.supports_defendant ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-400'}`}>
                      Def. Support {item.supports_defendant ? '✓' : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 6: Chronological Timeline */}
          <section id="brief-timeline" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">6</span>
              Chronological Sequence of Events
            </h2>
            <CaseTimeline events={brief.timeline_events || []} />
          </section>

          {/* Section 7: Missing Information & Unresolved Questions */}
          <section id="brief-missing" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2 text-rose-900">
              <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-xs font-bold">7</span>
              Missing Information & Unresolved Factual Questions
            </h2>
            <div className="space-y-2">
              {brief.missing_facts?.map((fact, i) => (
                <div key={i} className="p-3 bg-rose-50/60 border border-rose-100 rounded-lg text-xs text-rose-900 flex items-start gap-2">
                  <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{fact}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 8: Local legal references with explicit verification status */}
          <section id="brief-authorities" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">8</span>
              Legal References & Verification Status
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {brief.citations?.map((cit, i) => (
                <div key={i} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-slate-700">{cit.citation}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase ${cit.is_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                      {cit.verification_status || 'Unverified'}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 mt-1">{cit.title}</h4>
                  <p className="text-slate-600 text-[11px]">{cit.principle}</p>
                  <p className="text-slate-500 text-[10px]">{cit.authority} · {cit.court}</p>
                  {cit.source_url ? (
                    <a href={cit.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 pt-1 font-semibold text-purple-700 hover:underline">
                      Open linked source <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <p className="pt-1 text-rose-700">No source link is available; verify independently before relying on this reference.</p>
                  )}
                </div>
              ))}
              {!brief.citations?.length && (
                <p className="text-xs text-slate-500">No citations were generated from the available record and local reference index.</p>
              )}
            </div>
            <p className="text-[11px] text-amber-800">Local index matches are not live-verified legal authorities. Confirm each linked primary source and current law independently.</p>
          </section>

          {/* Section 9: Counterarguments & Alternative Interpretations */}
          <section id="brief-counterarguments" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">9</span>
              Plausible Counterarguments & Alternative Interpretations
            </h2>
            <div className="space-y-2">
              {brief.counterarguments?.map((ca, i) => (
                <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <strong className="text-slate-900 block font-semibold">{ca.perspective}:</strong>
                  <p className="text-slate-600 mt-0.5">{ca.argument}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 10: Procedural Issues Requiring Review */}
          <section id="brief-procedure" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">10</span>
              Procedural Issues Requiring Registry / Judicial Review
            </h2>
            <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
              {brief.procedural_issues?.map((pi, i) => (
                <li key={i}>{pi}</li>
              ))}
            </ul>
          </section>

          {/* Section 11: Questions Requiring Judicial Clarification */}
          <section id="brief-questions" className="nf-brief-section space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2 text-purple-900">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">11</span>
              Suggested Questions for Oral Clarification from Bench
            </h2>
            <div className="space-y-2">
              {brief.judge_questions?.map((q, i) => (
                <div key={i} className="p-3 bg-purple-50/50 border border-purple-100 rounded-lg text-xs text-purple-950 flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 12: Limitations & Confidence Caveats */}
          <section id="brief-limitations" className="nf-brief-section nf-brief-caveats space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-2">
              <h2 className="font-bold text-sm text-teal-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-teal-900 text-teal-400 flex items-center justify-center text-xs font-bold">12</span>
                Limitations & Evidentiary Confidence Caveats
              </h2>
              <span className="max-w-full whitespace-normal break-words text-xs font-bold bg-teal-950 text-teal-400 px-2.5 py-1 rounded border border-teal-800">
                {brief.confidence_caveats?.overall_confidence || 'Not assessed'}
              </span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              {brief.confidence_caveats?.caveats?.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
            {brief.confidence_caveats?.source_changes?.map((change) => (
              <div key={`${change.source_type}-${change.source_id}`} className="rounded-lg border border-amber-700 bg-amber-950/60 p-3 text-xs text-amber-100">
                New {change.source_type} record requires reassessment of: {change.potentially_affected_sections.join(', ')}.
              </div>
            ))}
            {brief.confidence_caveats?.reassessment_history?.map((change) => (
              <div key={`reassessed-${change.source_type}-${change.source_id}`} className="rounded-lg border border-teal-700 bg-teal-950/60 p-3 text-xs text-teal-100">
                {change.source_type} record reassessed: {change.potentially_affected_sections.join(', ')}.
              </div>
            ))}
            {brief.confidence_caveats?.agent_workflow && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-teal-300">
                  Seven-agent workflow: {brief.confidence_caveats.agent_workflow.status}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {brief.confidence_caveats.agent_workflow.agents.map((agent) => (
                    <div key={agent.name} className="rounded-lg border border-slate-700 bg-slate-800/70 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">{agent.name}</span>
                        <span className="shrink-0 rounded bg-slate-700 px-2 py-0.5 text-[10px] uppercase text-teal-200">{agent.status}</span>
                      </div>
                      {agent.error && <p className="mt-1 text-amber-200">{agent.error}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {user?.role === 'judge' && (
            <section className="nf-brief-review">
              <h2 className="font-bold text-sm text-slate-900">Independent judicial review</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Review the case record, both parties' arguments, evidence, and listed legal sources. This review is recorded separately from the advisory brief; a final judgment must be authored independently by the assigned judge.
              </p>
              {brief.judicial_review && (
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  Latest review: <strong className="uppercase">{brief.judicial_review.decision}</strong> on {new Date(brief.judicial_review.created_at).toLocaleString()}.
                  {brief.judicial_review.notes && <span className="mt-1 block">{brief.judicial_review.notes}</span>}
                </p>
              )}
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {([
                  ['reviewed_case', 'I examined the case record and issues.'],
                  ['reviewed_evidence', 'I examined the evidence and its current status.'],
                  ['reviewed_both_arguments', 'I considered both parties’ arguments.'],
                  ['reviewed_legal_sources', 'I reviewed the cited legal sources and their verification status.'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={reviewChecks[key]}
                      onChange={(event) => setReviewChecks((current) => ({ ...current, [key]: event.target.checked }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <label className="mt-3 block text-xs font-semibold text-slate-700">
                Review notes {reviewNotes.trim() ? '(saved with the review)' : '(required when modifying or rejecting)'}
                <textarea
                  value={reviewNotes}
                  onChange={(event) => setReviewNotes(event.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-normal"
                  placeholder="Record reasons or amendments; do not treat the AI brief as a proposed judgment."
                />
              </label>
              {reviewError && <ErrorMessage message={reviewError} />}
              <div className="mt-3 flex flex-wrap gap-2">
                {(['accept', 'modify', 'reject'] as const).map((decision) => (
                  <button
                    key={decision}
                    type="button"
                    disabled={reviewing || !allReviewChecksComplete || (decision !== 'accept' && !reviewNotes.trim())}
                    onClick={() => handleReview(decision)}
                    className="rounded-lg bg-purple-700 px-4 py-2 text-xs font-bold capitalize text-white hover:bg-purple-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {reviewing ? 'Recording…' : `${decision} advisory brief`}
                  </button>
                ))}
              </div>
            </section>
          )}

        </div>
      ) : null}

    </div>
  );
};
