import React, { useState, useEffect } from 'react';
import { BookOpen, Search, ShieldCheck, CheckCircle2, AlertTriangle, ExternalLink, Globe } from 'lucide-react';
import { legalResearchService, LegalSourceVerification } from '../services/legalResearchService';
import { useLanguage } from '../context/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const LegalResearchPage: React.FC = () => {
  const { language } = useLanguage();
  const [query, setQuery] = useState('');
  const [verificationResult, setVerificationResult] = useState<LegalSourceVerification | null>(null);
  const [searching, setSearching] = useState(false);
  const [glossaryData, setGlossaryData] = useState<any>(null);

  const authoritativeSources = [
    {
      title: 'Patil Automation Pvt. Ltd. v. Rakheja Engineers Pvt. Ltd.',
      citation: '(2022) 10 SCC 1',
      court: 'Supreme Court of India',
      authority_type: 'binding',
      relevant_passage: 'Section 12A pre-institution mediation under Commercial Courts Act is mandatory. Suits filed without urgent interim relief application are liable to rejection.',
      source_url: 'https://main.sci.gov.in/supremecourt/2021/30424/30424_2021_3_1501_37561_Judgement_17-Aug-2022.pdf',
    },
    {
      title: 'Arjun Panditrao Khotkar v. Kailash Kushanrao Gorantyal',
      citation: '(2020) 7 SCC 1',
      court: 'Supreme Court of India',
      authority_type: 'binding',
      relevant_passage: 'Certificate under Section 65B(4) is a condition precedent to admissibility of electronic records in evidence.',
      source_url: 'https://main.sci.gov.in/supremecourt/2019/33580/33580_2019_1_1501_22784_Judgement_14-Jul-2020.pdf',
    },
    {
      title: 'Indian Contract Act, 1872 - Section 73',
      citation: 'Act No. 9 of 1872',
      court: 'Parliament of India (Statute)',
      authority_type: 'binding',
      relevant_passage: 'Compensation for loss or damage caused by breach of contract arising naturally in the usual course of things.',
      source_url: 'https://www.indiacode.nic.in/handle/123456789/2187',
    },
    {
      title: 'Commercial Courts Act, 2015 - Section 12A',
      citation: 'Act No. 4 of 2016',
      court: 'Parliament of India (Statute)',
      authority_type: 'binding',
      relevant_passage: 'Pre-Institution Mediation and Settlement procedure in commercial disputes.',
      source_url: 'https://www.indiacode.nic.in/handle/123456789/2156',
    },
  ];

  useEffect(() => {
    const fetchGlossary = async () => {
      try {
        const data = await legalResearchService.getGlossary(language);
        setGlossaryData(data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchGlossary();
  }, [language]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setSearching(true);
    try {
      const res = await legalResearchService.verifyCitation(query);
      setVerificationResult(res);
    } catch (e) {
      console.error(e);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold mb-2 border border-purple-200">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Legal Source Verification Guard</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900">
          Statutory Research & Citation Checker
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl">
          Verifies legal citations against authentic Supreme Court and India Code repositories. Flags fabricated or outdated case names and distinguishes binding authority from persuasive commentary.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 flex gap-2 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Enter citation or statute (e.g. '(2022) 10 SCC 1' or 'Section 12A')"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs transition shadow-sm shrink-0"
          >
            {searching ? <LoadingSpinner size="sm" message="" /> : 'Verify Citation'}
          </button>
        </form>
      </div>

      {/* Verification Query Result */}
      {verificationResult && (
        <div className={`p-6 rounded-xl border shadow-sm ${verificationResult.is_verified ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
          <div className="flex items-center justify-between pb-3 border-b border-current/20">
            <div className="flex items-center gap-2">
              {verificationResult.is_verified ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              )}
              <h3 className="font-bold text-base text-slate-900">
                {verificationResult.match_type}
              </h3>
            </div>
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${verificationResult.is_verified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-200 text-rose-800'}`}>
              {verificationResult.source.authority_type}
            </span>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <h4 className="font-bold text-slate-900 text-sm">{verificationResult.source.title}</h4>
            {verificationResult.source.relevant_passage && (
              <blockquote className="p-3 bg-white/80 rounded-lg border border-slate-200 italic text-slate-700">
                &ldquo;{verificationResult.source.relevant_passage}&rdquo;
              </blockquote>
            )}
            {verificationResult.warning && (
              <p className="text-rose-700 font-semibold">{verificationResult.warning}</p>
            )}
          </div>
        </div>
      )}

      {/* Authoritative Indian Precedents Registry */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-purple-600" /> Pre-Verified Binding Authorities on Record
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {authoritativeSources.map((s, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {s.citation}
                </span>
                <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded uppercase">
                  {s.authority_type}
                </span>
              </div>
              <h4 className="font-bold text-slate-900">{s.title}</h4>
              <p className="text-slate-600 leading-relaxed">{s.relevant_passage}</p>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400">
                <span>{s.court}</span>
                <a
                  href={s.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-purple-600 hover:text-purple-800 font-semibold flex items-center gap-1"
                >
                  Official Judgment PDF <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tri-Lingual Legal Concept Glossary */}
      {glossaryData && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-teal-600" /> Multilingual Legal Concept Explainer ({glossaryData.language.toUpperCase()})
            </h3>
            <span className="text-[10px] text-slate-400 font-medium">NALSA & eCourts Integrated</span>
          </div>

          <div className="space-y-3">
            {Object.entries(glossaryData.glossary || {}).map(([key, val]: any) => (
              <div key={key} className="p-3 bg-teal-50/40 border border-teal-100 rounded-lg text-xs text-slate-800">
                {val}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400">
            {glossaryData.disclaimer}
          </div>
        </div>
      )}

    </div>
  );
};
