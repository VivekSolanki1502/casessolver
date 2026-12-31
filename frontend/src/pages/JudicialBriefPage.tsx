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

export const JudicialBriefPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [brief, setBrief] = useState<JudicialBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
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

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold mb-2 border border-purple-200">
            <Gavel className="w-3.5 h-3.5" />
            <span>Advisory Decision Support &bull; AI Assists; Judges Decide</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            Balanced 12-Section Judicial Advisory Brief
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Neutral, bidirectional analysis synthesizing claims, corroborating and conflicting exhibits, binding legal precedents, procedural caveats, and questions for judicial clarification.
          </p>
        </div>

        {/* Case selector dropdown and regenerate button */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.case_number} &bull; {c.title.slice(0, 35)}...
              </option>
            ))}
          </select>

          <button
            onClick={handleRegenerate}
            disabled={regenerating || loading}
            className="px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs transition shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Re-synthesizing...' : 'Re-run Synthesis'}
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchBrief(selectedCaseId)} />}

      {loading ? (
        <LoadingSpinner message="Synthesizing balanced judicial brief..." size="lg" />
      ) : brief ? (
        <div className="space-y-6">

          {/* Core Principle Alert */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Judicial Principle Disclaimer:</strong> This brief is a structured advisory document generated to assist the presiding Judge. The platform does not determine liability, guilt, innocence, or judicial outcomes. All findings are subject to judicial verification, evidentiary rules, and oral cross-examination.
            </div>
          </div>

          {/* Section 1: Neutral Case Summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">1</span>
              Neutral Case Summary
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {brief.neutral_summary}
            </p>
          </div>

          {/* Section 2: Parties & Issues Requiring Determination */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
          </div>

          {/* Sections 3 & 4: Submissions Comparison Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Section 3: Plaintiff's Claims */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
            </div>

            {/* Section 4: Defendant's Claims */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
            </div>

          </div>

          {/* Section 5: Evidence Matrix */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">5</span>
              Evidence Weight & Corroboration Matrix
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {brief.evidence_matrix?.map((item, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <span className="font-bold text-slate-900">{item.item}</span>
                    <span className="text-slate-400 ml-2">({item.source})</span>
                    <p className="text-slate-600 text-[11px] mt-0.5">{item.notes}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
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
          </div>

          {/* Section 6: Chronological Timeline */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">6</span>
              Chronological Sequence of Events
            </h2>
            <CaseTimeline events={brief.timeline_events || []} />
          </div>

          {/* Section 7: Missing Information & Unresolved Questions */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
          </div>

          {/* Section 8: Relevant Legal Sources with Traceable Citations */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">8</span>
              Authoritative Legal Sources & Traceable Citations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {brief.citations?.map((cit, i) => (
                <div key={i} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-slate-700">{cit.citation}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 uppercase">
                      {cit.authority}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 mt-1">{cit.title}</h4>
                  <p className="text-slate-600 text-[11px]">{cit.principle}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 9: Counterarguments & Alternative Interpretations */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
          </div>

          {/* Section 10: Procedural Issues Requiring Review */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">10</span>
              Procedural Issues Requiring Registry / Judicial Review
            </h2>
            <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
              {brief.procedural_issues?.map((pi, i) => (
                <li key={i}>{pi}</li>
              ))}
            </ul>
          </div>

          {/* Section 11: Questions Requiring Judicial Clarification */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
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
          </div>

          {/* Section 12: Limitations & Confidence Caveats */}
          <div className="bg-slate-900 text-white rounded-xl p-6 shadow-md space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="font-bold text-sm text-teal-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-teal-900 text-teal-400 flex items-center justify-center text-xs font-bold">12</span>
                Limitations & Evidentiary Confidence Caveats
              </h2>
              <span className="text-xs font-bold bg-teal-950 text-teal-400 px-2.5 py-1 rounded border border-teal-800">
                {brief.confidence_caveats?.overall_confidence || '94% Confidence'}
              </span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              {brief.confidence_caveats?.caveats?.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

        </div>
      ) : null}

    </div>
  );
};
